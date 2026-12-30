'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, ignoreHTTPSErrors: true });
  // Cap the whole browser suite; specific data cases may opt into longer
  // per-call timeouts, but a missing local selector must never hang the job.
  context.setDefaultTimeout(10000);
  context.setDefaultNavigationTimeout(15000);
  const page = await context.newPage();
  // Observe MutationObserver delivery only around the legacy route handoff.
  // A callback that keeps mutating an observed subtree can starve every other
  // browser task; the diagnostic guard disconnects only after repeated loops.
  await page.addInitScript(() => {
    const NativeMutationObserver = window.MutationObserver;
    let nextObserverId = 0;
    window.__pennyMutationObservers = [];
    window.__pennyMutationLoopDetected = null;
    window.MutationObserver = class PennyObservedMutationObserver extends NativeMutationObserver {
      constructor(callback) {
        const id = ++nextObserverId;
        const origin = new Error().stack?.split('\\n').slice(2, 5).join(' | ') || 'unknown';
        let deliveries = 0;
        super((records, observer) => {
          if (window.__pennyTraceMutations) {
            deliveries += 1;
            const summary = {
              id, deliveries, origin, records:records.length,
              targets:records.slice(0, 3).map(record => ({
                type:record.type,
                target:record.target?.id || record.target?.className || record.target?.nodeName,
                added:record.addedNodes?.length || 0,
                removed:record.removedNodes?.length || 0
              }))
            };
            if (deliveries <= 8 || deliveries % 5 === 0) {
              console.log('[PENNY_MO_TRACE] ' + JSON.stringify(summary));
            }
            if (deliveries >= 25) {
              window.__pennyMutationLoopDetected = summary;
              observer.disconnect();
              console.error('[PENNY_MO_LOOP_GUARD] disconnected observer ' + JSON.stringify(summary));
              return;
            }
          }
          return callback(records, observer);
        });
        window.__pennyMutationObservers.push({ id, origin });
      }
    };
  });
  const pageErrors = [];
  const consoleMessages = [];
  const navigationTraceMessages = [];
  const withTimeout = (operation, label, timeoutMs = 10000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + " exceeded " + timeoutMs + "ms")), timeoutMs);
    Promise.resolve(operation).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
  const browserStep = async (label, operation, timeoutMs = 12000) => {
    console.log('[PWA smoke] ' + label + ': start');
    try {
      const result = await withTimeout(operation, label, timeoutMs);
      console.log('[PWA smoke] ' + label + ': complete');
      return result;
    } catch (error) {
      let snapshot = null;
      try {
        snapshot = await withTimeout(page.evaluate(() => ({
          page:window.state?.page || null,
          scienceActive:window.PennyScienceHub?.isActive?.() ?? null,
          mathButton:!!document.querySelector('#view [data-skp-subject="math"]'),
          mathDetail:!!document.querySelector('#view .skp-subject-detail[data-skp-subject-id="math"]'),
          functionButton:!!document.querySelector('#view .skp-subject-detail [data-skp-topic="functions"]'),
          functionLab:!!document.querySelector('.skp-modal [data-penny-function-lab]'),
          modalCount:document.querySelectorAll('.skp-modal-backdrop').length,
          mutationLoop:window.__pennyMutationLoopDetected || null,
          observerCount:window.__pennyMutationObservers?.length || 0,
          navigationButtons:[...document.querySelectorAll('#tabbar button[data-tab]')].map(button => ({
            tab:button.dataset.tab,
            hidden:button.hidden,
            display:getComputedStyle(button).display,
            rect:{width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height},
            parentClass:button.parentElement?.className || ''
          })),
          practicePage:{
            stem:document.querySelector('#view .stem')?.textContent || '',
            options:document.querySelectorAll('#view .option').length,
            mainActions:document.querySelectorAll('#view .w5-practice-actions .btn-main').length,
            reviewGroups:document.querySelectorAll('#view .group-head').length
          }
        })), label + ' diagnostic snapshot', 3000);
      } catch (diagnosticError) {
        snapshot = { diagnosticError:String(diagnosticError) };
      }
      throw new Error(label + ' failed: ' + String(error) +
        '; browserSnapshot=' + JSON.stringify(snapshot) +
        '; pageErrors=' + pageErrors.join(' | ') +
        '; console=' + consoleMessages.join(' | ') +
        '; traces=' + navigationTraceMessages.join(' | '));
    }
  };
  const closeTopicModalAndRestoreSubject = async () => {
    const expectedSubjectId = await page.evaluate(() => {
      const current = document.querySelector('#view .skp-subject-detail');
      window.__pennyScienceModalReturnDebug = null;
      return current?.dataset.skpSubjectId || null;
    });
    await page.locator('.skp-modal [data-skp-close]').first().click();
    await page.waitForFunction(expected => {
      const debug = window.__pennyScienceModalReturnDebug;
      if (document.querySelector('.skp-modal-backdrop') || !debug ||
          debug.subjectContextRestored !== true ||
          debug.restoreMode !== 'reconstructed-from-current-route') return false;
      if (!expected) return true;
      const detail = document.querySelector('.skp-subject-detail[data-skp-subject-id="' + expected + '"]');
      return !!detail && debug.subjectId === expected;
    }, expectedSubjectId, { timeout:5000 });
  };

  // Scroll the nearest real scroll container by its numeric offset. Native
  // scrollIntoView / Locator.scrollIntoViewIfNeeded can wait forever for
  // animation-heavy course cards to become "stable" even when they are visible.
  const scrollLocatorIntoView = async (locator, label, alignment = "center") => withTimeout(
    locator.evaluate((node, align) => {
      if (!node || !node.isConnected) throw new Error("Scroll target is detached");
      const before = node.getBoundingClientRect();
      let owner = null;
      for (let parent = node.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (parent.scrollHeight > parent.clientHeight + 2 &&
            /(auto|scroll|overlay|hidden)/.test(style.overflowY)) {
          owner = parent;
          break;
        }
      }
      const desiredTop = align === "start"
        ? 0
        : Math.max(0, ((owner ? owner.clientHeight : innerHeight) - before.height) / 2);
      if (owner) {
        const ownerRect = owner.getBoundingClientRect();
        owner.scrollTop += before.top - ownerRect.top - desiredTop;
      } else {
        const root = document.scrollingElement || document.documentElement;
        root.scrollTop += before.top - desiredTop;
      }
      const after = node.getBoundingClientRect();
      return {
        owner:owner ? (owner.id || String(owner.className || owner.tagName)) : "document",
        top:after.top,
        bottom:after.bottom,
        height:after.height,
        viewportHeight:innerHeight,
        visible:after.bottom > 0 && after.top < innerHeight
      };
    }, alignment),
    label,
    5000
  );
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    const text = message.text();
    if (text.includes('[PENNY_ROUTE_TRACE]') || text.includes('[PENNY_CHEM_TRACE]') ||
        text.includes('[PENNY_BIO_TRACE]') || text.includes('[PENNY_MO_TRACE]') ||
        text.includes('[PENNY_MO_LOOP_GUARD]')) navigationTraceMessages.push(text);
    if (message.type() === 'warning' || message.type() === 'error') consoleMessages.push(text);
  });

  try {
    const initialResponse = await page.goto('http://127.0.0.1:4173/', {
      // Do not wait for networkidle: public data/media requests and browser
      // keep-alive connections are unrelated to local app-shell readiness.
      waitUntil: 'commit',
      timeout: 30000
    });
    try {
      await page.waitForFunction(() =>
        window.PennyKineticsLab?.version === '1.0.0' &&
        window.PennyScienceHub &&
        typeof window.PennyScienceHub.activate === 'function',
      undefined, { timeout: 30000 });
    } catch (readinessError) {
      throw new Error('PWA smoke app did not reach its core-ready state after the initial document response: ' +
        JSON.stringify({
          status: initialResponse?.status() || null,
          pageErrors,
          consoleMessages,
          readinessError: readinessError.message
        }));
    }
    const kineticsModel = await page.evaluate(() => {
      const lab = window.PennyKineticsLab;
      if (!lab) return { available: false };
      return {
        available: true,
        zeroOrder: lab.concentration(0, 1, 0.2, 2),
        firstOrder: lab.concentration(1, 1, 0.2, 2),
        secondOrder: lab.concentration(2, 1, 0.2, 2),
        halfLives: [lab.halfLife(0, 1, 0.2), lab.halfLife(1, 1, 0.2), lab.halfLife(2, 1, 0.2)],
        hasRender: lab.render().includes('data-penny-kinetics')
      };
    });
    if (!kineticsModel.available || Math.abs(kineticsModel.zeroOrder - 0.6) > 1e-9 ||
        Math.abs(kineticsModel.firstOrder - Math.exp(-0.4)) > 1e-9 ||
        Math.abs(kineticsModel.secondOrder - (1 / 1.4)) > 1e-9 ||
        Math.abs(kineticsModel.halfLives[1] - Math.log(2) / 0.2) > 1e-9 ||
        !kineticsModel.hasRender) {
      throw new Error('Reaction kinetics models or curriculum renderer failed: ' + JSON.stringify(kineticsModel));
    }
    const workerResponse = await page.request.get('http://127.0.0.1:4173/service-worker.js');
    const workerSource = await workerResponse.text();
    if (!workerResponse.ok() || !/const CACHE_NAME = 'penny-study-shell-v\d+'/.test(workerSource) ||
        !workerSource.includes("observatory-learning-console-v2.css?v=20261022-command-center-v6") ||
        !workerSource.includes("astronomy-classroom-v3.css?v=20261022-classroom-v5-workspace-v1") ||
        !workerSource.includes("astronomy-classroom-v3.js?v=20261221-strict-child-v1") ||
        !workerSource.includes("topic-mastery-map-v1.css?v=20261023-topic-map-v1") ||
        !workerSource.includes("nasa-exoplanet-explorer-v1.css?v=20261022-nasa-tap-v1") ||
        !workerSource.includes("nasa-exoplanet-explorer-v1.js?v=20261022-nasa-tap-v1") ||
        !workerSource.includes("science-zip-archive-v1.js?v=20261215-zip-archive-v1") ||
        !workerSource.includes("science-motion-lab-v1.js?v=20261216-motion-lab-v1") ||
        !workerSource.includes("science-motion-lab-v1.css?v=20261216-motion-lab-v1") ||
        !workerSource.includes("science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1") ||
        !workerSource.includes("science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1") ||
        !workerSource.includes("science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1") ||
        !workerSource.includes("science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1") ||
        !workerSource.includes("science-lesson-progress-v1.js?v=20261230-progress-revision-v2") ||
        !workerSource.includes("reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1") ||
        !workerSource.includes("unified-science-workspace-v1.js?v=20261221-strict-child-v1") ||
        !workerSource.includes("unified-science-workspace-v1.css?v=20261217-unified-shell-v1") ||
        !workerSource.includes("science-workbench-layout-v3.css?v=20261217-workbench-v3") ||
        !workerSource.includes("science-workbench-layout-v3.js?v=20261217-workbench-v3") ||
        !workerSource.includes("science-human-audio-v1.js?v=20261217-human-audio-v1") ||
        !workerSource.includes("science-human-audio-v1.css?v=20261217-human-audio-v1") ||
        !workerSource.includes("science-light-tech-v1.css?v=20261218-light-tech-v1") ||
        !workerSource.includes("science-function-lab-v1.css?v=20261218-function-lab-v1") ||
        !workerSource.includes("science-function-lab-v1.js?v=20261218-function-lab-v1") ||
        !workerSource.includes("science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1") ||
        !workerSource.includes("science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1") ||
        !workerSource.includes("science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1") ||
        !workerSource.includes("science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1") ||
        !workerSource.includes("science-kinetics-lab-v1.css?v=20261218-kinetics-lab-v1") ||
        !workerSource.includes("science-kinetics-lab-v1.js?v=20261218-kinetics-lab-v1") ||
        !workerSource.includes("science-news-brief-v1.js?v=20261217-news-brief-v1") ||
        !workerSource.includes("science-news-brief-v1.css?v=20261217-news-brief-v1") ||
        !workerSource.includes("science-solar-system-3d-v1.js?v=20261217-solar-system-3d-v1") ||
        !workerSource.includes("science-solar-system-3d-v1.css?v=20261217-solar-system-3d-v1") ||
        workerSource.includes("product-system-v9.css")) {
      const requiredWorkerAssets = [
        "observatory-learning-console-v2.css?v=20261022-command-center-v6",
        "astronomy-classroom-v3.css?v=20261022-classroom-v5-workspace-v1",
        "astronomy-classroom-v3.js?v=20261221-strict-child-v1",
        "topic-mastery-map-v1.css?v=20261023-topic-map-v1",
        "nasa-exoplanet-explorer-v1.css?v=20261022-nasa-tap-v1",
        "nasa-exoplanet-explorer-v1.js?v=20261022-nasa-tap-v1",
        "science-zip-archive-v1.js?v=20261215-zip-archive-v1",
        "science-motion-lab-v1.js?v=20261216-motion-lab-v1",
        "science-motion-lab-v1.css?v=20261216-motion-lab-v1",
        "science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1",
        "science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1",
        "science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1",
        "science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1",
        "science-lesson-progress-v1.js?v=20261230-progress-revision-v2",
        "reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1",
        "unified-science-workspace-v1.js?v=20261221-strict-child-v1",
        "unified-science-workspace-v1.css?v=20261217-unified-shell-v1",
        "science-workbench-layout-v3.css?v=20261217-workbench-v3",
        "science-workbench-layout-v3.js?v=20261217-workbench-v3",
        "science-human-audio-v1.js?v=20261217-human-audio-v1",
        "science-human-audio-v1.css?v=20261217-human-audio-v1",
        "science-light-tech-v1.css?v=20261218-light-tech-v1",
        "science-function-lab-v1.css?v=20261218-function-lab-v1",
        "science-function-lab-v1.js?v=20261218-function-lab-v1",
        "science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1",
        "science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1",
        "science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1",
        "science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1",
        "science-kinetics-lab-v1.css?v=20261218-kinetics-lab-v1",
        "science-kinetics-lab-v1.js?v=20261218-kinetics-lab-v1",
        "science-news-brief-v1.js?v=20261217-news-brief-v1",
        "science-news-brief-v1.css?v=20261217-news-brief-v1",
        "science-solar-system-3d-v1.js?v=20261217-solar-system-3d-v1",
        "science-solar-system-3d-v1.css?v=20261217-solar-system-3d-v1"
      ];
      const diagnostic = {
        httpStatus: workerResponse.status(),
        cacheName: workerSource.match(/const CACHE_NAME = '([^']+)'/)?.[1] || null,
        missingAssets: requiredWorkerAssets.filter(asset => !workerSource.includes(asset)),
        forbiddenLegacyAssetPresent: workerSource.includes("product-system-v9.css"),
        bodyPreview: workerSource.slice(0, 160)
      };
      throw new Error('PWA shell does not version and precache the new astronomy classroom interface: ' + JSON.stringify(diagnostic));
    }

    const lightThemeStylesheet = page.locator('link[rel="stylesheet"][href*="science-light-tech-v1.css"]');
    if (await lightThemeStylesheet.count() !== 1) throw new Error('Light scientific theme is not linked');
    const lightThemeResponse = await page.request.get(await lightThemeStylesheet.evaluate(node => node.href));
    const lightThemeText = await lightThemeResponse.text();
    const lightThemeApplied = await page.evaluate(() => ({
      body: getComputedStyle(document.body).backgroundColor,
      nav: getComputedStyle(document.querySelector('.navbar')).backgroundColor,
      rail: getComputedStyle(document.querySelector('#tabbar')).backgroundColor
    }));
    if (!lightThemeResponse.ok() || !lightThemeText.includes('--penny-bg') ||
        !lightThemeText.includes('f8fbfe') || lightThemeApplied.nav.includes('rgb(10, 20, 48)')) {
      throw new Error('Light tech theme was not loaded/applied: ' + JSON.stringify(lightThemeApplied));
    }

    const referenceStylesheet = page.locator('link[rel="stylesheet"][href*="reference-platform-v4.css"]');
    if (await referenceStylesheet.count() !== 1) throw new Error('Observatory learning console stylesheet is not linked');
    const referenceCssResponse = await page.request.get(await referenceStylesheet.evaluate(node => node.href));
    const referenceCssText = await referenceCssResponse.text();
    const observatoryLayout = await page.locator('.app').evaluate(node => ({
      display: getComputedStyle(node).display,
      columns: getComputedStyle(node).gridTemplateColumns
    }));
    if (!referenceCssResponse.ok() || !referenceCssText.includes('grid-template-columns:238px minmax(0,1fr)') ||
        observatoryLayout.display !== 'grid' || !observatoryLayout.columns.startsWith('248px')) {
      throw new Error('Reference observatory layout was not loaded/applied: ' + JSON.stringify(observatoryLayout));
    }
    await withTimeout(page.setViewportSize({ width: 1920, height: 1080 }), 'viewport resize #1');
    const wideStudy = await page.evaluate(() => {
      const app = document.querySelector('.app');
      const navbar = document.querySelector('.navbar');
      const tabs = document.querySelector('#tabbar');
      const view = document.querySelector('#view');
      const rect = node => {
        const box = node.getBoundingClientRect();
        return { left: box.left, right: box.right, width: box.width, top: box.top, bottom: box.bottom };
      };
      return {
        viewport: innerWidth,
        app: rect(app), navbar: rect(navbar), tabs: rect(tabs), view: rect(view),
        columns: getComputedStyle(app).gridTemplateColumns
      };
    });
    const desktopShellSkin = await page.evaluate(() => ({
      viewBackground: getComputedStyle(document.querySelector('#view')).backgroundImage,
      navBackground: getComputedStyle(document.querySelector('#tabbar')).backgroundImage,
      brandBackground: getComputedStyle(document.querySelector('.navbar')).backgroundColor
    }));
    if (!desktopShellSkin.viewBackground.includes('rgb(251, 253, 255)') ||
        desktopShellSkin.viewBackground.includes('rgb(8, 19, 35)') ||
        !desktopShellSkin.navBackground.includes('rgb(251, 253, 255)') ||
        desktopShellSkin.brandBackground.includes('rgb(7, 21, 37)')) {
      throw new Error('Desktop workbench shell is still using dark legacy surfaces: ' + JSON.stringify(desktopShellSkin));
    }
    if (wideStudy.app.width < wideStudy.viewport * 0.94 ||
        Math.abs(wideStudy.tabs.left - wideStudy.app.left) > 2 ||
        wideStudy.tabs.width < 240 ||
        wideStudy.tabs.right > wideStudy.view.left + 2 ||
        wideStudy.tabs.left < wideStudy.app.left - 1) {
      throw new Error('Study navigation is not in its dedicated left grid column or overlaps the learning view: ' + JSON.stringify(wideStudy));
    }

    const firstWorkspace = await page.evaluate(() => ({
      scienceActive: window.PennyScienceHub && window.PennyScienceHub.isActive(),
      primaryDestinations: document.querySelectorAll(
        '#tabbar > button, #tabbar > .unified-astronomy-group > .unified-astronomy-heading > button'
      ).length,
      astronomySubroutes: document.querySelectorAll('#tabbar [data-unified-astronomy-route]').length,
      scienceWorlds: document.querySelectorAll('#skp-visual-atlas .studio-visual-card').length,
      workbenchActive: document.body.classList.contains('science-workbench-active'),
      desktopShellColumns: getComputedStyle(document.querySelector('.app')).gridTemplateColumns,
      hero: !!document.querySelector('#view .science-studio-v1 > .skp-hero'),
      dailyPlan: !!document.querySelector('#view .science-studio-v1 #skp-daily-plan'),
      subjectCards: document.querySelectorAll('#skp-subjects .studio-subject-card').length,
      subjectColumns: getComputedStyle(document.querySelector('#skp-subjects .skp-subject-grid')).gridTemplateColumns,
      visualColumns: getComputedStyle(document.querySelector('#skp-visual-atlas .studio-visual-grid')).gridTemplateColumns
    }));
    if (!firstWorkspace.scienceActive || firstWorkspace.primaryDestinations !== 3 ||
        firstWorkspace.astronomySubroutes !== 6 || firstWorkspace.scienceWorlds !== 8 ||
        !firstWorkspace.workbenchActive || !firstWorkspace.hero || !firstWorkspace.dailyPlan ||
        firstWorkspace.subjectCards !== 8 || firstWorkspace.desktopShellColumns.split(' ').length < 2 ||
        firstWorkspace.subjectColumns.split(' ').length !== 4 || firstWorkspace.visualColumns.split(' ').length !== 4) {
      throw new Error('Unified science landing/navigation is incomplete: ' + JSON.stringify(firstWorkspace));
    }
    fs.mkdirSync('artifacts', { recursive: true });
    await withTimeout(page.screenshot({ path: 'artifacts/penny-unified-science-desktop.png', fullPage: true }), 'screenshot #1', 15000);

    console.log('[PWA smoke] stage 1/8: mathematics lesson and browser-native parameter lab');
    // Trace observer delivery during the first lesson interaction too. The
    // previous 25-minute cancellation produced only this stage banner, so
    // every transition now has a Node-side timeout and a browser snapshot.
    await browserStep('enable math-stage MutationObserver trace',
      page.evaluate(() => { window.__pennyTraceMutations = true; }));
    // Exercise the mathematics/functions lesson's browser-native parameter lab.
    await browserStep('math subject click',
      page.locator('#view [data-skp-subject="math"]').click());
    await browserStep('math subject detail mount',
      page.waitForSelector('#view .skp-subject-detail[data-skp-subject-id="math"]'));
    await browserStep('functions course click',
      page.locator('#view .skp-subject-detail .skp-topic-grid [data-skp-topic="functions"]').click());
    await browserStep('functions lesson lab mount',
      page.waitForSelector('.skp-modal [data-penny-function-lab]'));
    const functionLab = page.locator('.skp-modal [data-penny-function-lab]');
    await browserStep('set linear coefficient a',
      functionLab.locator('[data-function-a]').evaluate(node => {
        node.value = '2';
        node.dispatchEvent(new Event('input', { bubbles: true }));
      }));
    await browserStep('set linear coefficient b',
      functionLab.locator('[data-function-b]').evaluate(node => {
        node.value = '1';
        node.dispatchEvent(new Event('input', { bubbles: true }));
      }));
    const linearState = await functionLab.evaluate(node => ({
      equation: node.querySelector('[data-function-equation]')?.textContent || '',
      sampleAtTwo: node.querySelector('[data-function-sample="2"]')?.textContent || '',
      slope: node.querySelector('[data-function-slope]')?.textContent || '',
      path: node.querySelector('[data-function-curve]')?.getAttribute('d') || ''
    }));
    if (linearState.equation !== 'y = 2.0x + 1.0' || linearState.sampleAtTwo !== '5.0' ||
        linearState.slope !== '2.0' || !linearState.path) {
      throw new Error('Linear function lab did not recompute equation, table and graph: ' + JSON.stringify(linearState));
    }
    await browserStep('switch function model to quadratic', functionLab.locator('[data-function-model]').selectOption('quadratic'));
    const quadraticState = await functionLab.evaluate(node => ({
      equation: node.querySelector('[data-function-equation]')?.textContent || '',
      sampleAtTwo: node.querySelector('[data-function-sample="2"]')?.textContent || '',
      slope: node.querySelector('[data-function-slope]')?.textContent || '',
      path: node.querySelector('[data-function-curve]')?.getAttribute('d') || ''
    }));
    if (quadraticState.equation !== 'y = 2.0x² + 1.0' || quadraticState.sampleAtTwo !== '9.0' ||
        quadraticState.slope !== '0.0' || quadraticState.path === linearState.path) {
      throw new Error('Quadratic function lab did not update its curve and derived values: ' + JSON.stringify(quadraticState));
    }
    await browserStep('resize math function lab to mobile', withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #2'));
    const functionMobile = await functionLab.evaluate(node => ({
      width: node.getBoundingClientRect().width,
      clientWidth: node.clientWidth,
      scrollWidth: node.scrollWidth,
      graphWidth: node.querySelector('.penny-function-lab__graph')?.getBoundingClientRect().width || 0
    }));
    if (!functionMobile.width || functionMobile.scrollWidth > functionMobile.clientWidth + 2 ||
        functionMobile.graphWidth > functionMobile.width + 1) {
      throw new Error('Mathematics function lab overflows the mobile viewport: ' + JSON.stringify(functionMobile));
    }
    await browserStep('close math lesson and restore subject', closeTopicModalAndRestoreSubject());
    await browserStep('confirm math subject context restored', page.waitForFunction(() => {
      const state = window.__pennyScienceModalReturnDebug;
      return !!(state && state.restoreMode === 'reconstructed-from-current-route' &&
        state.subjectContextRestored && state.closeControlPresent && state.topicControlPresent);
    }, null, { timeout:5000 }));
    await page.waitForSelector('#view .skp-subject-detail[data-skp-subject-id="math"] [data-skp-close-subject]', {
      state:'visible',
      timeout:5000
    });
    const modalReturnContext = await page.evaluate(() => window.__pennyScienceModalReturnDebug || null);
    if (!modalReturnContext || !modalReturnContext.scienceActive || !modalReturnContext.subjectContextRestored ||
        modalReturnContext.subjectId !== 'math' || !modalReturnContext.closeControlPresent ||
        !modalReturnContext.topicControlPresent) {
      throw new Error('Closing the lesson modal must rebuild the live subject context and its controls: ' + JSON.stringify(modalReturnContext));
    }
    const subjectReturnState = await page.evaluate(() => {
      const detail = document.querySelector('#view .skp-subject-detail[data-skp-subject-id="math"]');
      return {
        debug:window.__pennyScienceModalReturnDebug || null,
        detailConnected:!!(detail && detail.isConnected),
        closeControl:!!(detail && detail.querySelector('[data-skp-close-subject]')),
        topicControl:!!(detail && detail.querySelector('[data-skp-topic="functions"]')),
        detailParent:detail && detail.parentElement && detail.parentElement.className || null
      };
    });
    console.log('[PENNY_MODAL_RETURN]', JSON.stringify(subjectReturnState));
    const mathMutationLoop = await page.evaluate(() => window.__pennyMutationLoopDetected || null);
    if (mathMutationLoop) throw new Error('Math lesson triggered a MutationObserver loop: ' + JSON.stringify(mathMutationLoop));
    await browserStep('disable math-stage MutationObserver trace',
      page.evaluate(() => { window.__pennyTraceMutations = false; }));
    const closeSubject = page.locator('#view .skp-subject-detail [data-skp-close-subject]');
    const urlBeforeSubjectClose = page.url();
    // This is a state-transition assertion, not a hit-target geometry test.
    // Dispatch the native DOM click after confirming the restored control is
    // connected; pointer actionability can stall on this animation-heavy view.
    console.log('[PWA smoke] stage 1a: dispatch restored subject-close action');
    await closeSubject.evaluate(node => {
      if (!node || !node.isConnected) throw new Error('Restored subject-close control is detached.');
      node.click();
    });
    console.log('[PWA smoke] stage 1b: subject-close handler returned');
    const subjectCloseDebug = await page.evaluate(() => ({
      close:window.__pennyScienceSubjectCloseDebug || null,
      detailCount:document.querySelectorAll('#view .skp-subject-detail').length,
      activeDetailConnected:!!document.querySelector('#view .skp-subject-detail')
    }));
    console.log('[PENNY_SUBJECT_CLOSE]', JSON.stringify(subjectCloseDebug));
    if (!subjectCloseDebug.close || subjectCloseDebug.close.stage !== 'handler-removed' ||
        subjectCloseDebug.close.countAfter !== 0 || subjectCloseDebug.detailCount !== 0) {
      throw new Error('Subject close pointer action did not remove the active detail: ' + JSON.stringify(subjectCloseDebug));
    }
    if (page.url() !== urlBeforeSubjectClose) throw new Error('Closing a science subject unexpectedly changed the page URL.');
    console.log('[PWA smoke] stage 1c: begin mobile viewport resize');
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'mobile viewport resize');
    console.log('[PWA smoke] stage 1d: mobile viewport resize complete');
    console.log('[PWA smoke] stage 1e: begin mobile shell geometry inspection');
    const scienceMobileShell = await withTimeout(page.evaluate(() => ({
      viewport: innerWidth,
      primaryDestinations: document.querySelectorAll(
        '#tabbar > button, #tabbar > .unified-astronomy-group > .unified-astronomy-heading > button'
      ).length,
      scienceActive: window.PennyScienceHub && window.PennyScienceHub.isActive(),
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 2,
      sectionNavVisible: !!document.querySelector('.science-studio-v1 .studio-local-nav') &&
        getComputedStyle(document.querySelector('.science-studio-v1 .studio-local-nav')).display !== 'none',
      learningOrder: (() => {
        const top = selector => document.querySelector(selector)?.getBoundingClientRect().top ?? Infinity;
        return top('.science-studio-v1 > .skp-hero') < top('#skp-daily-plan') &&
          top('#skp-daily-plan') < top('.science-studio-v1 .studio-local-nav') &&
          top('.science-studio-v1 .studio-local-nav') < top('#skp-subjects') &&
          top('#skp-subjects') < top('#skp-visual-atlas');
      })(),
      graph: (() => {
        const graph = document.querySelector('#skp-knowledge-graph');
        const svg = graph?.querySelector('.skn-network-svg');
        const rect = svg?.getBoundingClientRect();
        return {
          viewBox: svg?.getAttribute('viewBox') || '',
          width: rect?.width || 0,
          height: rect?.height || 0,
          columns: graph ? getComputedStyle(graph.querySelector('.skn-workspace')).gridTemplateColumns.split(' ').length : 0,
          nodes: graph?.querySelectorAll('[data-skn-node]').length || 0,
          overflow: !!(rect && rect.right > innerWidth + 2)
        };
      })()
    })), 'mobile shell geometry inspection');
    console.log('[PWA smoke] stage 1f: mobile shell geometry inspection complete ' + JSON.stringify(scienceMobileShell));
    if (scienceMobileShell.primaryDestinations !== 3 || !scienceMobileShell.scienceActive ||
        scienceMobileShell.horizontalOverflow || !scienceMobileShell.sectionNavVisible || !scienceMobileShell.learningOrder ||
        scienceMobileShell.graph.viewBox !== '0 0 360 984' || scienceMobileShell.graph.width > 390 ||
        scienceMobileShell.graph.columns !== 1 || scienceMobileShell.graph.nodes !== 24 || scienceMobileShell.graph.overflow) {
      throw new Error('Unified science mobile shell is clipped or has incorrect primary navigation: ' +
        JSON.stringify(scienceMobileShell));
    }
    // Mobile navigation and overflow are asserted through DOM geometry above; avoid a costly screenshot of the graph-heavy workspace.

    // Verify the project-based-learning handoff in a real course modal:
    // a project action must focus the existing learner artifact form without
    // generating or submitting any learner content.
    console.log('[PWA smoke] stage 1g: restore desktop viewport for project handoff');
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'desktop viewport restore');
    console.log('[PWA smoke] stage 1h: open engineering subject');
    await withTimeout(
      page.locator('#view [data-skp-subject="engineering"]').click(),
      'engineering subject open'
    );
    console.log('[PWA smoke] stage 1i: engineering subject open complete');
    await page.waitForSelector('#view .skp-subject-detail[data-skp-subject-id="engineering"]');
    const engineeringCourseInventory = await page.locator(
      '#view .skp-subject-detail[data-skp-subject-id="engineering"]'
    ).evaluate(detail => Array.from(detail.querySelectorAll('[data-skp-topic]')).map(button => ({
      topic:button.dataset.skpTopic,
      courseUnit:button.closest('[data-course-unit]')?.dataset.courseUnit || null,
      label:(button.textContent || '').trim()
    })));
    console.log('[PWA smoke] engineering course node inventory ' + JSON.stringify(engineeringCourseInventory));
    // Use the stable domain identifiers instead of styling classes that may
    // change as the course-card presentation evolves.
    const fuelCellCourseButton = page.locator(
      '#view .skp-subject-detail[data-skp-subject-id="engineering"] [data-course-unit="fuelcell"] [data-skp-topic="fuelcell"]'
    ).first();
    const fuelCellCourseCount = await fuelCellCourseButton.count();
    if (fuelCellCourseCount !== 1) {
      throw new Error('Expected one fuel-cell course action in the engineering board; found ' +
        fuelCellCourseCount + '. Available course nodes: ' + JSON.stringify(engineeringCourseInventory));
    }
    // Use the common direct-offset helper instead of native scrollIntoView.
    const fuelCellScrollState = await scrollLocatorIntoView(
      fuelCellCourseButton,
      'scroll fuel-cell course action into view'
    );
    console.log('[PWA smoke] fuel-cell direct scroll state ' + JSON.stringify(fuelCellScrollState));
    if (!fuelCellScrollState.visible) {
      throw new Error('Fuel-cell course action remained outside the viewport after direct scroll: ' +
        JSON.stringify(fuelCellScrollState));
    }
    const fuelCellCourseBox = await withTimeout(fuelCellCourseButton.boundingBox(), 'measure fuel-cell course action');
    if (!fuelCellCourseBox) {
      const courseVisibility = await page.locator('#view .skp-subject-detail').evaluate(detail =>
        Array.from(detail.querySelectorAll('[data-skp-topic]')).map(button => ({
          topic: button.dataset.skpTopic,
          parent: button.closest('.skp-topic-card')?.dataset.courseUnit || 'subject-command',
          display: getComputedStyle(button).display,
          visibility: getComputedStyle(button).visibility,
          opacity: getComputedStyle(button).opacity,
          rect: (() => { const r = button.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; })()
        }))
      );
      throw new Error('Fuel-cell course action is not visible: ' + JSON.stringify(courseVisibility));
    }
    await page.mouse.click(
      fuelCellCourseBox.x + fuelCellCourseBox.width / 2,
      fuelCellCourseBox.y + fuelCellCourseBox.height / 2
    );
    await page.waitForSelector('.skp-modal [data-skp-project-panel="pem-fuel-cell-diagnostics"]');
    const projectArtifactAction = page.locator('.skp-modal [data-skp-project-artifact="pem-fuel-cell-diagnostics"]');
    await scrollLocatorIntoView(projectArtifactAction, 'scroll fuel-cell project artifact into view');
    const projectArtifactBox = await projectArtifactAction.boundingBox();
    if (!projectArtifactBox) throw new Error('Fuel-cell project artifact handoff is not visible.');
    await page.mouse.click(
      projectArtifactBox.x + projectArtifactBox.width / 2,
      projectArtifactBox.y + projectArtifactBox.height / 2
    );
    await page.waitForFunction(() => {
      const form = document.querySelector('.skp-modal form[data-skp-artifact-topic="fuelcell"]');
      return !!form && document.activeElement?.name === 'workSummary';
    }, null, { timeout: 5000 });
    const projectArtifactHandoff = await page.evaluate(() => ({
      formCount: document.querySelectorAll('.skp-modal form[data-skp-artifact-topic="fuelcell"]').length,
      activeField: document.activeElement?.name || '',
      status: document.querySelector('.skp-modal [data-skp-project-panel="pem-fuel-cell-diagnostics"] [data-skp-project-status]')?.textContent || ''
    }));
    if (projectArtifactHandoff.formCount !== 1 || projectArtifactHandoff.activeField !== 'workSummary' ||
        !projectArtifactHandoff.status.includes('已定位到课程成果表单')) {
      throw new Error('Project-to-portfolio handoff failed: ' + JSON.stringify(projectArtifactHandoff));
    }
    await closeTopicModalAndRestoreSubject();
    const closeEngineering = page.locator('#view .skp-subject-detail [data-skp-close-subject]');
    await scrollLocatorIntoView(closeEngineering, 'scroll engineering subject close control into view');
    const closeEngineeringBox = await closeEngineering.boundingBox();
    if (!closeEngineeringBox) throw new Error('Engineering subject close control is not visible after project handoff.');
    await page.mouse.click(
      closeEngineeringBox.x + closeEngineeringBox.width / 2,
      closeEngineeringBox.y + closeEngineeringBox.height / 2
    );
    await page.waitForFunction(() => !document.querySelector('#view .skp-subject-detail'), null, { timeout: 5000 });
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #3');
    await page.evaluate(() => {
      window.__pennyTraceMutations = true;
      window.__pennyNavigationHandoffDebug = null;
      window.__pennyNavigationProbe = { clicks: [], goCalls: [], stages: [] };
      const trace = (stage, details = {}) => {
        const row = { stage, page:window.state?.page || null,
          scienceActive:window.PennyScienceHub?.isActive?.() ?? null, ...details };
        window.__pennyNavigationProbe.stages.push(row);
        console.log('[PENNY_ROUTE_TRACE] ' + JSON.stringify(row));
      };
      document.addEventListener('click', event => {
        const button = event.target.closest('#tabbar [data-tab="home"]');
        if (button) {
          const row = {
            target:button.tagName, connected:button.isConnected, disabled:button.disabled,
            hidden:button.hidden, classes:button.className,
            page:window.state?.page || null,
            scienceActive:window.PennyScienceHub?.isActive?.() ?? null
          };
          window.__pennyNavigationProbe.clicks.push(row);
          trace('capture-home-click', row);
        }
      }, true);
      const originalGo = window.go;
      window.go = function (...args) {
        window.__pennyNavigationProbe.goCalls.push({
          args, pageBefore:window.state?.page || null,
          scienceActive:window.PennyScienceHub?.isActive?.() ?? null
        });
        trace('window-go-enter', { args });
        const result = originalGo.apply(this, args);
        trace('window-go-return', { args, result });
        return result;
      };
      const wrap = (owner, key, label) => {
        if (!owner || typeof owner[key] !== 'function') return;
        const original = owner[key];
        owner[key] = function (...args) {
          trace(label + ':enter');
          const result = original.apply(this, args);
          trace(label + ':return');
          return result;
        };
      };
      wrap(window.PennyScienceHub, 'deactivate', 'science-deactivate');
      wrap(window, 'renderAstronomyClassroom', 'astronomy-render');
      wrap(window, 'render', 'legacy-render');
      wrap(window.SimEngine, 'stopAll', 'sim-stop-all');
    });
    console.log('[PWA smoke] stage 1j: request legacy astronomy home route');
    // This navigation target sits inside an animation-heavy grouped rail. A
    // Playwright pointer click can spend its entire actionability window waiting
    // for a moving box even though the native button and delegated click handler
    // are connected. Dispatch the real DOM click after checking connection; this
    // still exercises the production event path and avoids testing CSS animation.
    const homeClickDispatch = await withTimeout(
      page.locator('#tabbar [data-tab="home"]').evaluate(node => {
        if (!node || !node.isConnected || node.disabled) {
          throw new Error('Legacy astronomy home button is not connected/enabled');
        }
        node.click();
        return { connected:node.isConnected, disabled:node.disabled };
      }),
      'legacy astronomy home DOM click dispatch',
      5000
    );
    console.log('[PWA smoke] stage 1j1: home DOM click dispatched ' + JSON.stringify(homeClickDispatch));
    // The handoff is intentionally delayed by 600ms. Read the state after
    // that window instead of waiting only for the success marker; on failure,
    // the click/go/state snapshot distinguishes a missing event from a stalled
    // route transition and is emitted before the test exits.
    await page.waitForTimeout(900);
    let homeHandoff;
    try {
      homeHandoff = await withTimeout(
        page.evaluate(() => ({
          handoff: window.__pennyNavigationHandoffDebug || null,
          probe: window.__pennyNavigationProbe || null,
          mutationLoop: window.__pennyMutationLoopDetected || null,
          statePage: window.state?.page || null,
          scienceActive: window.PennyScienceHub?.isActive?.() ?? null,
          pageRoot: document.querySelector('#view')?.innerHTML.slice(0, 400) || '',
          viewChildren: Array.from(document.querySelector('#view')?.children || []).map(node =>
            node.className || node.tagName
          )
        })),
        'read legacy astronomy route diagnostics',
        5000
      );
    } catch (error) {
      throw new Error(error.message + '; routeTrace=' + navigationTraceMessages.join(' | ') +
        '; pageErrors=' + pageErrors.join(' | ') + '; console=' + consoleMessages.join(' | '));
    }
    console.log('[PWA smoke] stage 1k: astronomy home route diagnostics ' + JSON.stringify(homeHandoff));
    if (homeHandoff.handoff) console.log('[PWA smoke] stage 1j2: route handoff marker observed');
    if (!homeHandoff.handoff?.astronomyClassroomMounted || homeHandoff.scienceActive !== false ||
        homeHandoff.probe?.clicks?.length !== 1 ||
        homeHandoff.probe?.goCalls?.some(call => call.args[0] !== 'home') ||
        homeHandoff.mutationLoop) {
      throw new Error('Astronomy home handoff or navigation observer stability failed: ' +
        JSON.stringify(homeHandoff));
    }
    // The diagnostic guard is needed only for this route handoff. Leaving it
    // armed would eventually disconnect healthy long-lived observers later in
    // this same browser session.
    await page.evaluate(() => { window.__pennyTraceMutations = false; });
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'mobile astronomy navigation viewport');
    await page.waitForFunction(() => {
      const nav = document.querySelector('#view .unified-context-nav');
      const rect = nav?.getBoundingClientRect();
      return !!nav && getComputedStyle(nav).display !== 'none' && rect && rect.height > 0 && rect.width > 0;
    }, null, { timeout: 5000 });
    await page.locator('#view .unified-context-nav [data-unified-route="news"]').click();

    await page.waitForSelector('.science-news-page .science-news-player');
    const newsBriefSummary = await page.evaluate(() => ({
      title: document.querySelector('.science-news-header h2')?.textContent,
      stories: document.querySelectorAll('.science-news-card').length,
      players: document.querySelectorAll('[data-news-digest-player]').length,
      sourceLinks: document.querySelectorAll('.science-news-card a[href^="https://"]').length,
      voice: window.PennyScienceNewsBrief && window.PennyScienceNewsBrief.narrator.name,
      readerPanel: !!document.querySelector('#readerPanel'),
      recorder: !!document.querySelector('[data-human-audio-start]')
    }));
    if (newsBriefSummary.players !== 1 || newsBriefSummary.stories !== 3 ||
        newsBriefSummary.sourceLinks !== 3 || newsBriefSummary.readerPanel || newsBriefSummary.recorder ||
        newsBriefSummary.voice !== 'Jianguo - Smooth & Measured') {
      throw new Error('News must use a single fixed narrator and source-linked articles without a recording gate: ' +
        JSON.stringify(newsBriefSummary));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'restore desktop astronomy viewport');
    await page.locator('#tabbar [data-tab="home"]').click();
    await page.waitForSelector('.solar3d-launch-card');
    await page.waitForFunction(() => {
      const button = document.querySelector('.solar3d-launch-card [data-solar3d-open]');
      return button && button.dataset.solar3dBound === 'true';
    }, null, { timeout: 5000 });
    await page.locator('.solar3d-launch-card [data-solar3d-open]').click();
    const solarLaunchState = await page.evaluate(() => {
      const button = document.querySelector('.solar3d-launch-card [data-solar3d-open]');
      const overlays = Array.from(document.querySelectorAll('[data-solar3d-overlay]'));
      return {
        api: typeof window.PennySolarSystem3D?.open,
        bound: button?.dataset.solar3dBound || null,
        overlayCount: overlays.length,
        overlays: overlays.map(node => ({
          hidden: node.hidden,
          parent: node.parentElement && node.parentElement.tagName,
          parentIsBody: node.parentElement === document.body,
          status: node.querySelector('[data-solar3d-status]')?.textContent
        }))
      };
    });
    if (solarLaunchState.api !== 'function' || !solarLaunchState.bound ||
        !solarLaunchState.overlays.some(row => !row.hidden && row.parentIsBody)) {
      throw new Error('Solar system launch action did not open its body-level modal: ' +
        JSON.stringify(solarLaunchState));
    }
    await page.waitForFunction(() => {
      const status = Array.from(document.querySelectorAll('[data-solar3d-status]'))
        .find(node => !node.closest('[hidden]'))?.innerText || '';
      return status.includes('3D 场景已就绪') ||
        status.includes('2D 轨道兼容模式') ||
        status.includes('3D 与 2D 画布均不可用') ||
        status.includes('实验启动失败');
    }, null, { timeout: 20000 });
    const sceneStatus = await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-status]').innerText();
    if (sceneStatus.includes('3D 与 2D 画布均不可用') || sceneStatus.includes('实验启动失败')) {
      throw new Error('Solar system renderer initialization failed: ' + sceneStatus);
    }
    const solarLab = await page.evaluate(() => {
      const modal=document.querySelector('[data-solar3d-overlay]:not([hidden])');
      return {
        modalCount: document.querySelectorAll('[data-solar3d-overlay]:not([hidden])').length,
        planets: modal ? modal.querySelectorAll('[data-solar3d-planet]').length : 0,
        selected: modal?.querySelector('[data-solar3d-selected-name]')?.textContent,
        canvas: !!modal?.querySelector('.solar3d-stage canvas'),
        model: window.PennySolarSystem3D && window.PennySolarSystem3D.planets.length
      };
    });
    if (solarLab.modalCount !== 1 || solarLab.planets !== 8 || solarLab.model !== 8 || !solarLab.canvas ||
        !solarLab.selected.includes('地球')) {
      throw new Error('Solar system experiment did not mount its eight-planet model: ' + JSON.stringify(solarLab));
    }
    const solarPortal = await page.locator('[data-solar3d-overlay]:not([hidden])').evaluate(node => ({
      parentIsBody: node.parentElement === document.body,
      visible: !node.hidden && node.getBoundingClientRect().width > 0,
      clipped: !!node.closest('.solar3d-launch-card')
    }));
    if (!solarPortal.parentIsBody || !solarPortal.visible || solarPortal.clipped) {
      throw new Error('Solar system dialog is clipped by the launch card: ' + JSON.stringify(solarPortal));
    }
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-close]').click();
    await withTimeout(page.setViewportSize({ width: 1920, height: 1080 }), 'viewport resize #4');

    const desktopShell = await page.evaluate(() => {
      const rect = selector => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, width: box.width, height: box.height };
      };
      return {
        viewport: innerWidth,
        app: rect('.app'), navbar: rect('.navbar'), tabs: rect('#tabbar'),
        scrollWidth: document.documentElement.scrollWidth,
        hero: rect('#view .classroom-hero'), workflow: rect('#view .classroom-module-section'), view: rect('#view'),
        primary: rect('#view .classroom-primary'), inspector: rect('#view .classroom-inspector'),
        inspectorCards: document.querySelectorAll('#view .classroom-inspector-card').length,
        inspectorActions: document.querySelectorAll('#view .classroom-inspector-action').length,
        areas: getComputedStyle(document.querySelector('.app')).gridTemplateAreas
      };
    });
    if (!desktopShell.app || desktopShell.app.width < desktopShell.viewport * .94 ||
        !desktopShell.areas.includes('"tabs view"') ||
        Math.abs(desktopShell.tabs.left - desktopShell.app.left) > 2 ||
        desktopShell.tabs.width < 220 ||
        desktopShell.tabs.right > desktopShell.view.left + 2 ||
        !desktopShell.inspector || desktopShell.inspector.width < 270 ||
        desktopShell.primary.right > desktopShell.inspector.left + 2 ||
        desktopShell.inspectorActions !== 4 || desktopShell.inspectorCards !== 4 ||
        desktopShell.hero.left < desktopShell.tabs.right - 1 ||
        desktopShell.workflow.left < desktopShell.tabs.right - 1) {
      throw new Error('Observatory desktop shell grid places navigation over learning content: ' + JSON.stringify(desktopShell));
    }
    if (Math.abs(desktopShell.tabs.top - desktopShell.app.top) > 2 || desktopShell.tabs.height < 900 ||
        desktopShell.view.width < desktopShell.viewport * .72 ||
        desktopShell.scrollWidth > desktopShell.viewport + 2) {
      throw new Error('Observatory left rail or learning canvas is constrained by a mobile/centered navigation rule: ' +
        JSON.stringify(desktopShell));
    }
    const duplicateProductChrome = await page.evaluate(() => ({
      visibleStudyIntro: [...document.querySelectorAll('.study-intro')].some(node =>
        node.getClientRects().length && getComputedStyle(node).display !== 'none'),
      visibleGenericWorkflow: [...document.querySelectorAll('.product-workflow')].some(node =>
        node.getClientRects().length && getComputedStyle(node).display !== 'none')
    }));
    if (duplicateProductChrome.visibleStudyIntro || duplicateProductChrome.visibleGenericWorkflow) {
      throw new Error('The classroom must not show the legacy duplicate hero/workflow chrome: ' +
        JSON.stringify(duplicateProductChrome));
    }

    await page.waitForSelector('.astronomy-classroom');
    const referenceClassroomCount = await page.locator('.astronomy-classroom').count();
    if (referenceClassroomCount !== 1 || !(await page.locator('.classroom-module-grid').count()) ||
        !(await page.locator('.classroom-inspector').count())) {
      throw new Error('Astronomy reference classroom and study inspector are not mounted as the home workspace');
    }

    const inspectorContent = await page.locator('.classroom-inspector').innerText();
    if (!inspectorContent.includes('当前学习上下文') ||
        !inspectorContent.includes('题库质量闸门') ||
        !inspectorContent.includes('数据来源边界')) {
      throw new Error('Astronomy study inspector is missing its local learning/evidence context');
    }

    const nasaPanel = page.locator('#nasaExoplanetExplorer');
    await nasaPanel.waitFor({ state: 'visible' });
    if (!(await nasaPanel.locator('a[data-nasa-exoplanet-json]').getAttribute('href')).includes('/TAP/sync?') ||
        !(await nasaPanel.locator('a[data-nasa-exoplanet-csv]').getAttribute('href')).includes('format=csv')) {
      throw new Error('NASA exoplanet workspace must expose official TAP JSON and CSV source links');
    }
    let nasaRequestUrl = '';
    await page.route('https://exoplanetarchive.ipac.caltech.edu/TAP/sync**', async route => {
      nasaRequestUrl = route.request().url();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { pl_name:'TOI-700 d', hostname:'TOI-700', discoverymethod:'Transit', disc_year:2023,
            pl_rade:1.073, pl_bmasse:null, pl_orbper:37.42, sy_dist:31.1 },
          { pl_name:'HD 209458 b', hostname:'HD 209458', discoverymethod:'Transit', disc_year:1999,
            pl_rade:15.5, pl_bmasse:220.0, pl_orbper:3.5247, sy_dist:47.0 }
        ])
      });
    });
    await nasaPanel.locator('[data-nasa-exoplanet-load]').click();
    await page.waitForFunction(() => document.querySelector('[data-nasa-exoplanet-state]')?.textContent.includes('读取成功'));
    const nasaTable = await nasaPanel.locator('tbody').innerText();
    if (!nasaRequestUrl.includes('format=json') ||
        !nasaRequestUrl.includes('pscomppars') ||
        !nasaTable.includes('TOI-700 d') ||
        !nasaTable.includes('HD 209458 b') ||
        !nasaTable.includes('未发布')) {
      throw new Error('NASA TAP result mapping, source query or null-value handling failed: ' +
        JSON.stringify({ nasaRequestUrl, nasaTable }));
    }
    await page.unroute('https://exoplanetarchive.ipac.caltech.edu/TAP/sync**');
    await page.route('https://exoplanetarchive.ipac.caltech.edu/TAP/sync**', async route => {
      await route.fulfill({ status:503, contentType:'text/plain', body:'temporary upstream outage' });
    });
    await nasaPanel.locator('[data-nasa-exoplanet-load]').click();
    await page.waitForSelector('#nasaExoplanetExplorer .nasa-exoplanet-explorer__empty--warning');
    const nasaFailure = await nasaPanel.locator('[data-nasa-exoplanet-state]').innerText();
    if (!nasaFailure.includes('实时读取未成功') ||
        !(await nasaPanel.locator('.nasa-exoplanet-explorer__empty--warning a').count())) {
      throw new Error('NASA outage must be disclosed with a usable official data download link');
    }
    await page.unroute('https://exoplanetarchive.ipac.caltech.edu/TAP/sync**');

    const skipLink = page.locator('a.skip-link[href="#view"]');
    if (await skipLink.count() !== 1) throw new Error('Keyboard skip-navigation link is missing');
    // Reload into a fresh document so the keyboard test starts before any
    // interactive control receives focus; this proves the real first tab stop.
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForSelector('a.skip-link[href="#view"]');
    await page.keyboard.press('Tab');
    const firstKeyboardTarget = await page.evaluate(() => document.activeElement?.classList.contains('skip-link'));
    if (!firstKeyboardTarget) throw new Error('Skip navigation is not the first keyboard focus target');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.getAttribute('id') === 'view');
    await page.waitForFunction(() => window.PennyUnifiedWorkspace && window.PennyScienceHub && window.PennyScienceHub.isActive());
    await page.locator('#tabbar [data-tab="home"]').click();
    await page.waitForSelector('.astronomy-classroom');
    await page.waitForFunction(() => document.querySelector('#tabbar [data-tab="learn"]'));
    const initialStudyRoute = await page.evaluate(() => ({
      page: state.page,
      current: document.querySelector('#tabbar button.active')?.getAttribute('aria-current')
    }));
    const invalidStudyRoute = await page.evaluate(() => window.go('__invalid_study_page__'));
    const afterInvalidStudyRoute = await page.evaluate(() => ({
      page: state.page,
      current: document.querySelector('#tabbar button.active')?.getAttribute('aria-current')
    }));
    if (initialStudyRoute.page !== 'home' || initialStudyRoute.current !== 'page' ||
        invalidStudyRoute !== false || JSON.stringify(initialStudyRoute) !== JSON.stringify(afterInvalidStudyRoute)) {
      throw new Error('Astronomy navigation must expose the current tab and reject unknown routes safely: ' +
        JSON.stringify({initialStudyRoute,invalidStudyRoute,afterInvalidStudyRoute}));
    }
    const studyHome = await page.evaluate(() => {
      const heading = document.querySelector('#view .w9-home-heading');
      const command = document.querySelector('#view .w9-study-command');
      const tabs = document.querySelector('#tabbar');
      const view = document.querySelector('#view');
      const tab = tabs?.getBoundingClientRect();
      const main = view?.getBoundingClientRect();
      return {
        heading: !!heading, command: !!command,
        tabbarOutsideLearningView: !!tab && !!main && tab.right <= main.left + 2,
        activeTab: document.querySelector('#tabbar button.active')?.dataset.tab || ''
      };
    });
    if (!studyHome.heading || !studyHome.command || !studyHome.tabbarOutsideLearningView || studyHome.activeTab !== 'home') {
      throw new Error('Study homepage is not a dedicated observatory command center: ' + JSON.stringify(studyHome));
    }

    console.log('[PWA smoke] stage 2/8: mechanics course interactions');
    // Exercise the actual mechanics course UI rather than testing the calculation module alone.
    const scienceTab = page.locator('#tabbar [data-tab="science"]');
    if (await scienceTab.count() !== 1) throw new Error('Penny Science Lab navigation entry is missing');
    await scienceTab.evaluate(node => node.click());
    await page.waitForSelector('#view .science-knowledge-platform');
    await page.waitForFunction(() => {
      const root = document.querySelector('#view');
      return !!(root && (root.querySelector('[data-skp-subject="physics"]') ||
        root.querySelector('[data-skp-subject-error]')));
    }, { timeout: 15000 });
    const scienceHomeState = await page.evaluate(() => ({
      active: window.PennyScienceHub && window.PennyScienceHub.isActive(),
      activeTab: document.querySelector('#tabbar button.active')?.dataset.tab || null,
      currentTab: document.querySelector('#tabbar button[aria-current="page"]')?.dataset.tab || null,
      subjectIds: [...document.querySelectorAll('#view [data-skp-subject]')].map(node => node.dataset.skpSubject),
      subjectErrors: [...document.querySelectorAll('#view [data-skp-subject-error]')].map(node => ({
        message: node.dataset.skpSubjectError, text: node.textContent
      })),
      viewText: document.querySelector('#view')?.innerText.slice(0, 1200) || ''
    }));
    if (!scienceHomeState.subjectIds.includes('physics')) {
      throw new Error('Science home failed to expose its physics subject: ' + JSON.stringify({
        ...scienceHomeState, pageErrors, consoleMessages: consoleMessages.slice(-20)
      }));
    }
    await page.waitForSelector('#skp-knowledge-graph .skn-network-svg');
    const networkStartState = await page.evaluate(() => ({
      nodes: document.querySelectorAll('#skp-knowledge-graph [data-skn-node]').length,
      edges: document.querySelectorAll('#skp-knowledge-graph [data-skn-edge]').length,
      groups: document.querySelectorAll('#skp-knowledge-graph [data-skn-group]').length,
      selected: document.querySelector('#skp-knowledge-graph .skn-inspector h4')?.textContent || '',
      filters: document.querySelectorAll('#skp-knowledge-graph [data-skn-filter]').length
    }));
    if (networkStartState.nodes !== 24 || networkStartState.edges !== 25 ||
        networkStartState.groups !== 8 || networkStartState.selected !== '力学与运动' ||
        networkStartState.filters !== 4) {
      throw new Error('Interactive knowledge network did not mount all 24 topics and 25 typed relations: ' + JSON.stringify(networkStartState));
    }
    await page.locator('#skp-knowledge-graph [data-skn-node="exoplanets"]').click();
    const selectedNetworkNode = await page.locator('#skp-knowledge-graph [data-skn-inspector]').evaluate(node => ({
      title: node.querySelector('h4')?.textContent || '',
      subject: node.querySelector('.skn-selected-subject')?.textContent || '',
      courseAction: !!node.querySelector('[data-skp-topic="exoplanets"]'),
      relatedCount: node.querySelectorAll('[data-skn-select]').length
    }));
    if (selectedNetworkNode.title !== '系外行星探测与证据' ||
        !selectedNetworkNode.subject.includes('天文学与空间科学') ||
        !selectedNetworkNode.courseAction || selectedNetworkNode.relatedCount < 1) {
      throw new Error('Selecting a graph node did not reveal its course, evidence path and neighboring concepts: ' + JSON.stringify(selectedNetworkNode));
    }
    await page.locator('#skp-knowledge-graph [data-skn-filter="application"]').click();
    if (await page.locator('#skp-knowledge-graph [data-skn-filter="application"]').getAttribute('aria-pressed') !== 'true' ||
        await page.locator('#skp-knowledge-graph [data-skn-edge-type="application"]').count() !== 4) {
      throw new Error('Knowledge relation filter did not isolate the four registered engineering/application links');
    }
    await page.locator('#skp-knowledge-graph [data-skn-filter="all"]').click();
    const networkSearch = page.locator('#skp-knowledge-graph [data-skn-search]');
    await networkSearch.fill('fuelcell');
    const searchState = await page.locator('#skp-knowledge-graph').evaluate(node => ({
      status: node.querySelector('[data-skn-status]')?.textContent || '',
      fuelVisible: !node.querySelector('[data-skn-node="fuelcell"]')?.classList.contains('is-muted'),
      otherDimmed: node.querySelector('[data-skn-node="mechanics"]')?.classList.contains('is-muted')
    }));
    if (!searchState.status.includes('1 个匹配节点') || !searchState.fuelVisible || !searchState.otherDimmed) {
      throw new Error('Knowledge node search did not focus the matching topic: ' + JSON.stringify(searchState));
    }
    await networkSearch.fill('');
    await page.locator('#skp-knowledge-graph [data-skn-node="ml"]').click();
    await page.locator('#skp-knowledge-graph [data-skn-build-path="ml"]').click();
    const highlightedPath = await page.locator('#skp-knowledge-graph').evaluate(node => ({
      selected: node.querySelector('.skn-inspector h4')?.textContent || '',
      nodes: node.querySelectorAll('.skn-node.is-path').length,
      edges: node.querySelectorAll('.skn-edge-line.is-path').length
    }));
    if (highlightedPath.selected !== '机器学习基础' || highlightedPath.nodes !== 3 || highlightedPath.edges !== 2) {
      throw new Error('The graph did not highlight the prerequisite chain into machine learning: ' + JSON.stringify(highlightedPath));
    }
    await page.locator('#skp-path-target').selectOption('calculus');
    await page.locator('#skp-knowledge-graph [data-skp-build-path]').click();
    const legacyPathHighlight = await page.locator('#skp-knowledge-graph').evaluate(node => ({
      target: node.querySelector('#skp-path-target')?.value || '',
      nodes: node.querySelectorAll('.skn-node.is-path').length,
      chips: node.querySelectorAll('#skp-path-output .skn-path-chips li').length
    }));
    if (legacyPathHighlight.target !== 'calculus' || legacyPathHighlight.nodes !== 2 || legacyPathHighlight.chips !== 2) {
      throw new Error('The original prerequisite path builder is not synchronized with the visual network: ' + JSON.stringify(legacyPathHighlight));
    }
    const featuredLiveModel = page.locator('.studio-hero-exhibit [data-dynamic-topic="mechanics"]');
    if (await featuredLiveModel.count() !== 1) throw new Error('Homepage hero must expose the featured live mechanics model');
    await featuredLiveModel.locator('[data-dv-field="speed"]').evaluate(node => {
      node.value = '30';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const featuredModelState = await featuredLiveModel.evaluate(node => ({
      speed: node.querySelector('[data-dv-value="speed"]')?.textContent || '',
      range: node.querySelector('[data-dv-readouts] .dv-metric strong')?.textContent || '',
      svg: !!node.querySelector('.dv-svg'),
      playing: node.dataset.playing
    }));
    if (!featuredModelState.speed.includes('30') || !featuredModelState.svg || featuredModelState.playing !== 'true') {
      throw new Error('Homepage featured model did not respond to its live parameter: ' + JSON.stringify(featuredModelState));
    }
    const physicsButton = page.locator('#view [data-skp-subject="physics"]');
    await physicsButton.waitFor({ state: 'visible' });
    const physicsButtonVisible = await physicsButton.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    });
    if (!physicsButtonVisible) throw new Error('Physics subject button is not visibly interactive');
    const physicsBinding = await physicsButton.evaluate(node => ({
      handler: typeof node.onclick,
      bound: node.dataset.skpSubjectHandler || null,
      subject: node.dataset.skpSubject
    }));
    const clickResult = await physicsButton.evaluate(node => {
      node.click();
      return {
        connectedAfterClick: node.isConnected,
        clickMarker: node.dataset.skpSubjectClick || null,
        handlerType: typeof node.onclick,
        bound: node.dataset.skpSubjectHandler || null,
        disabled: node.disabled,
        subject: node.dataset.skpSubject
      };
    });
    await page.waitForTimeout(150);
    const courseEntryState = await page.evaluate(() => ({
      active: window.PennyScienceHub && window.PennyScienceHub.isActive(),
      activeTab: document.querySelector('#tabbar button.active')?.dataset.tab || null,
      detailSubject: document.querySelector('#view .skp-subject-detail')?.dataset.skpSubjectId || null,
      topicButtons: [...document.querySelectorAll('.skp-subject-detail [data-skp-topic]')].map(node => node.dataset.skpTopic),
      subjectClick: document.querySelector('#view [data-skp-subject="physics"]')?.dataset.skpSubjectClick || null,
      subjectHandler: document.querySelector('#view [data-skp-subject="physics"]')?.dataset.skpSubjectHandler || null,
      subjectError: document.querySelector('#view [data-skp-subject-error]')?.dataset.skpSubjectError || null,
      subjectNotice: document.querySelector('#view [data-skp-subject-error]')?.textContent || null,
      subjectDebug: window.__pennyScienceSubjectDebug || null,
      physicsButton: document.querySelector('#view [data-skp-subject="physics"]')?.outerHTML || null
    }));
    if (courseEntryState.subjectError || !courseEntryState.topicButtons.includes('mechanics')) {
      throw new Error('Physics course cards did not render: ' + JSON.stringify({
        ...courseEntryState,
        physicsBinding,
        clickResult,
        pageErrors,
        consoleMessages: consoleMessages.slice(-12)
      }));
    }
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').evaluate(node => node.click());
    await page.waitForSelector('.skp-modal [data-motion-lab]');
    const liveCourseLab = page.locator('.skp-modal [data-dynamic-topic="mechanics"]');
    if (await liveCourseLab.count() !== 1) throw new Error('Each science course must mount its topic-specific live visualization');
    await liveCourseLab.locator('[data-dv-field="speed"]').evaluate(node => {
      node.value = '30';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const liveCourseState = await liveCourseLab.evaluate(node => ({
      speed: node.querySelector('[data-dv-value="speed"]')?.textContent || '',
      insight: node.querySelector('[data-dv-insight]')?.textContent || '',
      metrics: [...node.querySelectorAll('[data-dv-readouts] .dv-metric strong')].map(item => item.textContent),
      path: node.querySelector('.dv-scene .dv-curve')?.getAttribute('d') || '',
      button: node.querySelector('[data-dv-play]')?.getAttribute('aria-pressed') || null
    }));
    if (!liveCourseState.speed.includes('30') || !liveCourseState.insight.includes('30 m/s') ||
        !liveCourseState.metrics[0]?.includes('91') || !liveCourseState.path || liveCourseState.button !== 'true') {
      throw new Error('Live mechanics model did not update curve, metrics and causal feedback: ' + JSON.stringify(liveCourseState));
    }
    await liveCourseLab.locator('[data-dv-play]').click();
    if (await liveCourseLab.getAttribute('data-playing') !== 'false') {
      throw new Error('Learner must be able to pause the live science animation');
    }
    await liveCourseLab.locator('[data-dv-play]').click();
    if (await liveCourseLab.getAttribute('data-playing') !== 'true') {
      throw new Error('Learner must be able to resume the live science animation');
    }
    const courseReaderLayout = await page.locator('.skp-modal').evaluate(node => {
      const paragraph = node.querySelector('.skp-lesson-section p');
      const toc = node.querySelector('.skp-lesson-toc');
      const main = node.querySelector('.skp-lesson-main');
      return {
        width: node.getBoundingClientRect().width,
        bodyFont: paragraph ? parseFloat(getComputedStyle(paragraph).fontSize) : 0,
        chapterLinks: toc?.querySelectorAll('[data-skp-lesson-jump]').length || 0,
        visualRouteLinks: node.querySelectorAll('.skp-course-sequence [data-skp-lesson-jump]').length,
        tocVisible: !!toc && getComputedStyle(toc).display !== 'none',
        mainVisible: !!main && main.getBoundingClientRect().width > 300
      };
    });
    if (courseReaderLayout.width < 1100 || courseReaderLayout.bodyFont < 15 ||
        courseReaderLayout.chapterLinks !== 3 || courseReaderLayout.visualRouteLinks !== 3 || !courseReaderLayout.tocVisible ||
        !courseReaderLayout.mainVisible) {
      throw new Error('Course reader workspace is not readable or navigable on desktop: ' + JSON.stringify(courseReaderLayout));
    }
    await page.locator('.skp-modal .skp-lesson-toc [data-skp-lesson-jump="1"]').click();
    const chapterJump = await page.locator('.skp-modal [data-skp-lesson-section="1"]').evaluate(node => {
      const section = node.getBoundingClientRect();
      const modal = node.closest('.skp-modal').getBoundingClientRect();
      return section.top >= modal.top - 4 && section.top < modal.bottom;
    });
    if (!chapterJump) throw new Error('Course chapter navigation did not scroll the selected lesson section into the reading window');
    const visualStepper = page.locator('.skp-modal .skp-visual-lesson__stepper');
    if (await visualStepper.count() !== 1 ||
        await visualStepper.locator('[data-skp-visual-step]').count() !== 3) {
      throw new Error('Mechanics course must expose its three-step guided visual explainer');
    }
    await visualStepper.locator('[data-skp-visual-step="1"]').click();
    const visualStepState = await page.locator('.skp-modal .skp-visual-lesson').evaluate(node => ({
      stage: node.dataset.visualStage,
      note: node.querySelector('[data-skp-visual-step-note]')?.textContent || '',
      focused: node.querySelectorAll('svg .is-visual-focus').length,
      pressed: node.querySelector('[data-skp-visual-step="1"]')?.getAttribute('aria-pressed')
    }));
    if (visualStepState.stage !== '1' || !visualStepState.note.includes('初速度分解') ||
        visualStepState.focused < 2 || visualStepState.pressed !== 'true') {
      throw new Error('Guided visual stage did not update its SVG highlights, explanation and accessible state: ' + JSON.stringify(visualStepState));
    }
    await visualStepper.locator('[data-skp-visual-step="0"]').click();
    const lessonReadingDetails = page.locator('.skp-modal .skp-lesson-reading');
    const allCourseDetails = '.skp-modal .skp-topic-brief[open], .skp-modal .skp-lesson-reading[open], .skp-modal .skp-lesson-example[open], .skp-modal .skp-lesson-activity[open], .skp-modal .skp-lesson-summary[open]';
    if (await lessonReadingDetails.count() !== 3 ||
        await page.locator(allCourseDetails).count() !== 0) {
      throw new Error('Visual-first course should keep long-form explanation collapsed until the learner opens it');
    }
    await lessonReadingDetails.first().locator('summary').click();
    if (!(await lessonReadingDetails.first().evaluate(node => node.open))) {
      throw new Error('A learner must be able to expand an individual section explanation');
    }
    const textToggle = page.locator('.skp-modal [data-skp-lesson-text-toggle]');
    await textToggle.click();
    const expandedTextCount = await page.locator(allCourseDetails).count();
    if (expandedTextCount < 7 || (await textToggle.innerText()) !== '收起全部文字') {
      throw new Error('Expand-all control did not reveal all course explanations, example and practice content');
    }
    await textToggle.click();
    if (await page.locator(allCourseDetails).count() !== 0 ||
        (await textToggle.innerText()) !== '展开全部文字') {
      throw new Error('Collapse-all control did not restore the visual-first reading layout');
    }
    const motionHeading = await page.locator('.skp-motion-head h5').innerText();
    if (!motionHeading.includes('运动学数据实验台')) throw new Error('Mechanics course did not mount the interactive motion lab');
    const projectileLab = page.locator('.skp-modal [data-concept-topic="mechanics"]');
    if (await projectileLab.count() !== 1) throw new Error('Mechanics course did not mount the parameter-driven projectile lab');
    await projectileLab.locator('[data-concept-field="angleDeg"]').evaluate(node => {
      node.value = '60';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const projectileInteraction = await projectileLab.evaluate(node => ({
      angle: node.querySelector('[data-concept-value="angleDeg"]')?.textContent || '',
      range: node.querySelector('.skp-concept-lab-metrics article:nth-child(2) strong')?.textContent || '',
      chart: !!node.querySelector('svg[aria-labelledby="skp-mechanics-title skp-mechanics-desc"]'),
      explanation: node.querySelector('[data-concept-output]')?.innerText || ''
    }));
    if (projectileInteraction.angle !== '60' || projectileInteraction.range !== '35.35' ||
        !projectileInteraction.chart || !projectileInteraction.explanation.includes('vₓ')) {
      throw new Error('Projectile experiment did not update its value, graph and explanation after input: ' + JSON.stringify(projectileInteraction));
    }
    await page.locator('[data-motion-action="sample"]').click();
    const syntheticDisclosure = await page.locator('[data-motion-status]').innerText();
    if (!syntheticDisclosure.includes('合成演示数据（非真实实验测量）')) {
      throw new Error('Demonstration motion data must be explicitly labelled synthetic');
    }
    await page.locator('[data-motion-action="calculate"]').click();
    await page.waitForSelector('.skp-motion-result .skp-motion-chart');
    if (!(await page.locator('.skp-motion-result-grid tbody tr').count())) {
      throw new Error('Motion analysis did not render interval velocity/acceleration tables');
    }
    await page.locator('[data-motion-import]').setInputFiles({
      name: 'constant-acceleration.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(['time_s,position_m','0,0','1,1.5','2,6','3,13.5'].join(String.fromCharCode(10)))
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-motion-status]')?.textContent.includes('已从本机 CSV 导入 4 个测量点'));
    await page.locator('[data-motion-action="calculate"]').click();
    const motionRegression = await page.evaluate(() => ({
      acceleration: document.querySelector('.skp-motion-metrics article strong')?.textContent || '',
      rSquared: document.querySelectorAll('.skp-motion-metrics article strong')[3]?.textContent || '',
      pointCount: document.querySelectorAll('[data-motion-rows] tr').length,
      residualRows: document.querySelectorAll('.skp-motion-residuals tbody tr').length
    }));
    if (motionRegression.acceleration !== '3' || motionRegression.rSquared !== '1' ||
        motionRegression.pointCount !== 4 || motionRegression.residualRows !== 4) {
      throw new Error('Motion lab did not recover the known acceleration/fit from imported CSV: ' + JSON.stringify(motionRegression));
    }
    const [motionDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-motion-action="export"]').click()
    ]);
    if (motionDownload.suggestedFilename() !== 'penny-motion-lab-results.csv' || await motionDownload.failure()) {
      throw new Error('Motion lab CSV export did not produce a usable download');
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #5');
    const motionMobile = await page.locator('.skp-motion-lab').evaluate(node => ({
      width: node.getBoundingClientRect().width,
      clientWidth: node.clientWidth,
      scrollWidth: node.scrollWidth,
      chartWidth: node.querySelector('.skp-motion-chart')?.getBoundingClientRect().width || 0
    }));
    if (!motionMobile.width || motionMobile.scrollWidth > motionMobile.clientWidth + 2 ||
        motionMobile.chartWidth > motionMobile.width + 1) {
      throw new Error('Motion lab is horizontally clipped on mobile: ' + JSON.stringify(motionMobile));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #6');
    // Persist chapter-level progress, resume the next unfinished section and reflect it on the course card.
    const chapterChecks = page.locator('.skp-modal [data-skp-lesson-section-toggle]');
    if (await chapterChecks.count() !== 3) throw new Error('Mechanics course must expose three independently trackable lesson sections');
    await chapterChecks.nth(0).check();
    await page.waitForFunction(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-lesson-progress-v1') || '{}');
      return !!(state.mechanics && Array.isArray(state.mechanics.completedSections) && state.mechanics.completedSections.includes(0));
    });
    if ((await page.locator('[data-skp-lesson-progress-text]').innerText()) !== '1 / 3 节') {
      throw new Error('Chapter progress did not update immediately after marking a section complete');
    }
    const completedTocState = await page.locator('.skp-lesson-toc [data-skp-lesson-jump="0"]').evaluate(node =>
      !!node.closest('li')?.classList.contains('is-complete'));
    if (!completedTocState) {
      throw new Error('Chapter navigation did not reflect the newly completed lesson section');
    }
    const nextSectionButton = page.locator('[data-skp-lesson-next]');
    if (!(await nextSectionButton.innerText()).includes('继续第 2 节')) {
      throw new Error('Resume action did not select the first unfinished section');
    }
    await nextSectionButton.click();
    const nextSectionFocused = await page.evaluate(() => {
      const active = document.activeElement;
      return !!(active && active.matches('[data-skp-lesson-section-toggle]') && active.value === '1');
    });
    if (!nextSectionFocused) throw new Error('Resume action did not focus the next unfinished section');
    await closeTopicModalAndRestoreSubject();
    if (await page.locator('.skp-subject-detail').count() === 0) {
      await page.locator('#view [data-skp-subject="physics"]').click({ force: true });
      await page.waitForSelector('#view .skp-subject-detail');
    }
    const courseProgress = page.locator('.skp-subject-detail [data-course-unit="mechanics"] [data-skp-course-progress]');
    if (!(await courseProgress.innerText()).includes('1 / 3 节已学习')) {
      throw new Error('Course card did not restore the saved chapter progress after re-entering the subject');
    }
    const detailDesktopLayout = await page.locator('.skp-subject-detail').evaluate(node => {
      const detail = node.getBoundingClientRect();
      const view = document.querySelector('#view').getBoundingClientRect();
      const subjects = document.querySelector('#skp-subjects').getBoundingClientRect();
      const visualAtlas = document.querySelector('#skp-visual-atlas').getBoundingClientRect();
      const grid = node.querySelector('.skp-topic-grid');
      return {
        width: detail.width,
        viewWidth: view.width,
        subjectBottom: subjects.bottom,
        detailTop: detail.top,
        detailBottom: detail.bottom,
        visualAtlasTop: visualAtlas.top,
        gridColumns: getComputedStyle(grid).gridTemplateColumns.split(' ').length
      };
    });
    if (detailDesktopLayout.width < detailDesktopLayout.viewWidth * 0.9 ||
        detailDesktopLayout.gridColumns !== 2 ||
        detailDesktopLayout.detailTop < detailDesktopLayout.subjectBottom - 2 ||
        detailDesktopLayout.visualAtlasTop < detailDesktopLayout.detailBottom - 2) {
      throw new Error('Selected subject inspector is not a full-width section between the subject atlas and visual lessons: ' + JSON.stringify(detailDesktopLayout));
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #7');
    const detailMobileLayout = await page.locator('.skp-subject-detail').evaluate(node => {
      const detail = node.getBoundingClientRect();
      const grid = node.querySelector('.skp-topic-grid');
      const button = node.querySelector('[data-skp-topic="mechanics"]');
      const buttonRect = button.getBoundingClientRect();
      return {
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        detailWidth: detail.width,
        gridColumns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        buttonWidth: buttonRect.width,
        buttonHeight: buttonRect.height
      };
    });
    if (detailMobileLayout.documentWidth > detailMobileLayout.viewport + 2 ||
        detailMobileLayout.gridColumns !== 1 ||
        detailMobileLayout.detailWidth > detailMobileLayout.viewport ||
        detailMobileLayout.buttonWidth < 132 ||
        detailMobileLayout.buttonHeight > 64) {
      throw new Error('Mobile subject inspector is clipped or its course action is compressed: ' + JSON.stringify(detailMobileLayout));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #8');
    const mechanicsEntry = page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]');
    await scrollLocatorIntoView(mechanicsEntry, 'scroll mechanics course entry into view');
    const mechanicsEntryHitTest = await mechanicsEntry.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        targetTopic: node.dataset.skpTopic,
        text: node.textContent.trim(),
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        visible: getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden',
        hitTag: hit?.tagName || null,
        hitTopic: hit?.closest('[data-skp-topic]')?.dataset.skpTopic || null,
        hitText: hit?.textContent?.trim().slice(0, 80) || null,
        hitIsTarget: hit === node || node.contains(hit)
      };
    });
    if (mechanicsEntryHitTest.targetTopic !== 'mechanics' || !mechanicsEntryHitTest.visible || !mechanicsEntryHitTest.hitIsTarget || mechanicsEntryHitTest.rect.width < 132 || mechanicsEntryHitTest.rect.height > 64) {
      throw new Error('Mechanics course entry is obscured or not positioned for an actual click: ' + JSON.stringify(mechanicsEntryHitTest));
    }
    await mechanicsEntry.click();
    await page.waitForSelector('.skp-modal [data-skp-lesson-section-toggle]');
    const reopenedProgressState = await page.evaluate(() => {
      const modal = document.querySelector('.skp-modal');
      const first = modal?.querySelector('[data-skp-lesson-section-toggle]');
      const raw = localStorage.getItem('penny-science-lesson-progress-v1');
      let parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (error) { parsed = { parseError: error.message }; }
      return {
        modalTopic: modal?.querySelector('.skp-full-lesson[data-skp-lesson]')?.dataset.skpLesson || null,
        lessonTitle: modal?.querySelector('.skp-full-lesson h4')?.textContent || null,
        modalProgressText: modal?.querySelector('[data-skp-lesson-progress-text]')?.textContent || null,
        tocCompleted: modal?.querySelector('.skp-lesson-toc [data-skp-lesson-jump="0"]')?.className || null,
        firstValue: first?.value ?? null,
        firstChecked: first?.checked ?? null,
        firstCheckedAttribute: first?.hasAttribute('checked') ?? null,
        allInputs: [...(modal?.querySelectorAll('[data-skp-lesson-section-toggle]') || [])]
          .map(input => ({ value: input.value, checked: input.checked, checkedAttribute: input.hasAttribute('checked') })),
        stored: parsed,
        api: window.PennyScienceLessonProgress?.get('mechanics', 3) || null
      };
    });
    if (reopenedProgressState.modalTopic !== 'mechanics' || !reopenedProgressState.firstChecked) {
      throw new Error('Lesson did not restore the completed section when reopened: ' + JSON.stringify(reopenedProgressState));
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #9');
    const dynamicMobile = await liveCourseLab.evaluate(node => {
      const workspace = node.querySelector('.dv-workspace').getBoundingClientRect();
      const scene = node.querySelector('.dv-scene').getBoundingClientRect();
      const controls = node.querySelector('.dv-control-panel').getBoundingClientRect();
      return {
        viewport: innerWidth,
        docWidth: document.documentElement.scrollWidth,
        labWidth: node.getBoundingClientRect().width,
        workspaceWidth: workspace.width,
        sceneWidth: scene.width,
        controlsWidth: controls.width,
        gridColumns: getComputedStyle(node.querySelector('.dv-workspace')).gridTemplateColumns.split(' ').length,
        metricCount: node.querySelectorAll('.dv-metric').length
      };
    });
    if (dynamicMobile.docWidth > dynamicMobile.viewport + 2 || dynamicMobile.gridColumns !== 1 ||
        dynamicMobile.labWidth > dynamicMobile.viewport || dynamicMobile.metricCount !== 3 ||
        dynamicMobile.controlsWidth < 150 || dynamicMobile.sceneWidth < 200) {
      throw new Error('Live science model is clipped or unusable on mobile: ' + JSON.stringify(dynamicMobile));
    }
    const progressMobile = await page.locator('.skp-modal .skp-lesson-progress').evaluate(node => ({
      width: node.getBoundingClientRect().width,
      clientWidth: node.clientWidth,
      scrollWidth: node.scrollWidth
    }));
    if (!progressMobile.width || progressMobile.scrollWidth > progressMobile.clientWidth + 2) {
      throw new Error('Lesson progress controls are horizontally clipped on mobile: ' + JSON.stringify(progressMobile));
    }
    const readerMobile = await page.locator('.skp-modal .skp-lesson-layout').evaluate(node => {
      const paragraph = node.querySelector('.skp-lesson-section p');
      const toc = node.querySelector('.skp-lesson-toc');
      return {
        width: node.getBoundingClientRect().width,
        clientWidth: node.clientWidth,
        scrollWidth: node.scrollWidth,
        bodyFont: paragraph ? parseFloat(getComputedStyle(paragraph).fontSize) : 0,
        tocWidth: toc ? toc.getBoundingClientRect().width : 0,
        tocScrollWidth: toc ? toc.scrollWidth : 0
      };
    });
    if (!readerMobile.width || readerMobile.scrollWidth > readerMobile.clientWidth + 2 ||
        readerMobile.bodyFont < 15 || readerMobile.tocWidth < 200 ||
        readerMobile.tocScrollWidth > readerMobile.tocWidth + 2) {
      throw new Error('Course reader or chapter navigation is clipped on mobile: ' + JSON.stringify(readerMobile));
    }
    const visualStepperMobile = await page.locator('.skp-modal .skp-visual-lesson__stepper').evaluate(node => ({
      width: node.clientWidth,
      scrollWidth: node.scrollWidth,
      buttons: [...node.querySelectorAll('[data-skp-visual-step]')].map(button => ({
        width: button.getBoundingClientRect().width,
        height: button.getBoundingClientRect().height,
        text: button.innerText
      }))
    }));
    if (!visualStepperMobile.width || visualStepperMobile.scrollWidth > visualStepperMobile.width + 2 ||
        visualStepperMobile.buttons.length !== 3 ||
        visualStepperMobile.buttons.some(button => button.width < 60 || button.height < 40)) {
      throw new Error('Guided visual stepper is clipped or too small on mobile: ' + JSON.stringify(visualStepperMobile));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #10');
    await closeTopicModalAndRestoreSubject();
    // Re-enter the science workspace after closing the full-screen course modal.
    await page.locator('#tabbar [data-tab="science"]').evaluate(node => node.click());
    await page.waitForSelector('#view .science-knowledge-platform');
    const closeCurrentSubjectDetail = async () => {
      const closeControl = page.locator('.skp-subject-detail [data-skp-close-subject]');
      if (await closeControl.count()) {
        await closeControl.first().evaluate(node => node.click());
      }
      await page.waitForFunction(() =>
        !document.querySelector('#view .skp-subject-detail')
      , null, { timeout:5000 });
    };
    // Topic modals restore their parent subject detail on the next animation
    // frame. Close that detail before choosing a different domain from the map.
    await closeCurrentSubjectDetail();

    console.log('[PWA smoke] stage 3/8: chemistry lesson and topic labs');
    // Exercise the actual chemistry course UI, including limiting-reagent and measured-yield analysis.
    await page.waitForFunction(() => !!document.querySelector('#view [data-skp-subject="chemistry"]'));
    await page.locator('#view [data-skp-subject="chemistry"]').click({ force: true });
    await page.waitForFunction(() => !!document.querySelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="reactions"]'));
    await page.evaluate(() => {
      const button = document.querySelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="reactions"]');
      window.__pennyChemistryTrace = [];
      const trace = (stage, details = {}) => {
        const record = { stage, at:performance.now(), ...details };
        window.__pennyChemistryTrace.push(record);
        console.log('[PENNY_CHEM_TRACE] ' + JSON.stringify(record));
      };
      if (!button) {
        trace('reaction-button-missing');
        return;
      }
      const originalClick = button.onclick;
      trace('reaction-button-ready', {
        connected:button.isConnected,
        handlerType:typeof originalClick,
        topicId:button.dataset.skpTopic
      });
      if (typeof originalClick === 'function') {
        button.onclick = function (event) {
          trace('topic-click-handler-enter');
          const result = originalClick.call(this, event);
          trace('topic-click-handler-return', { result:result ?? null });
          return result;
        };
      }
      const nativeSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = function (callback, delay, ...args) {
        if (delay === 200 && window.__pennyChemistryTrace.length > 0) {
          return nativeSetTimeout(() => {
            trace('topic-navigation-timeout-fired');
            try {
              const result = callback.apply(window, args);
              trace('topic-navigation-timeout-return', { result:result ?? null });
            } catch (error) {
              trace('topic-navigation-timeout-error', {
                name:error?.name || 'Error',
                message:error?.message || String(error),
                stack:error?.stack || ''
              });
              throw error;
            }
          }, delay);
        }
        return nativeSetTimeout(callback, delay, ...args);
      };
    });
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="reactions"]').click({ force: true });
    try {
      await page.waitForSelector('.skp-modal [data-stoich-lab]', { timeout: 10000 });
    } catch (error) {
      const chemistryState = await page.evaluate(() => ({
        trace:window.__pennyChemistryTrace || [],
        stoichModule:!!window.PennyStoichiometryLab,
        stoichVersion:window.PennyStoichiometryLab?.version || null,
        lessonModule:!!window.PennyScienceLessons,
        reactionLesson:!!window.PennyScienceLessons?.get('reactions'),
        subjectDebug:window.__pennyScienceSubjectDebug || null,
        modalCount:document.querySelectorAll('.skp-modal-backdrop').length,
        modalTitle:document.querySelector('.skp-modal #skp-modal-title')?.textContent || null,
        modalText:document.querySelector('.skp-modal')?.innerText.slice(0,1200) || null,
        labCount:document.querySelectorAll('[data-stoich-lab]').length,
        chemistryButtons:[...document.querySelectorAll('.skp-subject-detail .skp-topic-grid [data-skp-topic]')].map(node=>node.dataset.skpTopic),
        scienceRoot:!!document.querySelector('#view .science-knowledge-platform')
      }));
      throw new Error('Stoichiometry lab did not appear after chemistry topic navigation: ' +
        JSON.stringify({ chemistryState, pageErrors, consoleMessages, timeout:error.message }));
    }
    if (!(await page.locator('.skp-stoich-head h5').innerText()).includes('反应计量与限量试剂实验台')) {
      throw new Error('Chemistry reaction lesson did not mount the interactive stoichiometry lab');
    }
    await page.locator('[data-stoich-action="sample"]').click();
    if (!(await page.locator('[data-stoich-status]').innerText()).includes('合成演示数据')) {
      throw new Error('Stoichiometry sample must be labelled as synthetic demonstration data');
    }
    await page.locator('[data-stoich-action="calculate"]').click();
    await page.waitForSelector('.skp-stoich-result');
    const stoichiometryRegression = await page.evaluate(() => ({
      limiting: document.querySelector('.skp-stoich-result header h6')?.textContent || '',
      productMass: Number(document.querySelectorAll('.skp-stoich-metrics article strong')[4]?.textContent),
      excessB: Number(document.querySelector('.skp-stoich-leftovers article strong')?.textContent.replace(' mol','')),
      metrics: document.querySelectorAll('.skp-stoich-metrics article').length
    }));
    if (!stoichiometryRegression.limiting.includes('反应物 A 是限量试剂') ||
        !(stoichiometryRegression.productMass > 35.7 && stoichiometryRegression.productMass < 35.8) ||
        !(stoichiometryRegression.excessB > 0) || stoichiometryRegression.metrics !== 5) {
      throw new Error('Stoichiometry lab did not identify the limiting reactant and theoretical yield: ' + JSON.stringify(stoichiometryRegression));
    }
    await page.locator('.skp-stoich-form [name="actualProductMass"]').fill('36');
    await page.locator('[data-stoich-action="calculate"]').click();
    const measuredYield = await page.locator('.skp-stoich-warning').innerText();
    if (!measuredYield.includes('超过 100%') ||
        !(await page.locator('.skp-stoich-metrics').innerText()).includes('实际产率')) {
      throw new Error('Measured product yield and the >100% integrity warning were not shown');
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #11');
    const stoichMobile = await page.locator('.skp-stoich-lab').evaluate(node => ({
      width: node.getBoundingClientRect().width,
      clientWidth: node.clientWidth,
      scrollWidth: node.scrollWidth
    }));
    if (!stoichMobile.width || stoichMobile.scrollWidth > stoichMobile.clientWidth + 2) {
      throw new Error('Stoichiometry lab is horizontally clipped on mobile: ' + JSON.stringify(stoichMobile));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #12');
    await page.locator('[data-stoich-action="reset"]').click();
    if (await page.locator('.skp-stoich-form [name="massA"]').inputValue() !== '') {
      throw new Error('Stoichiometry lab reset did not clear user input');
    }
    await closeTopicModalAndRestoreSubject();
    // The modal's focus-return flow rebuilds the previous subject detail on the
    // next animation frame. Wait for that reconstruction before switching
    // domains; otherwise this test can race a legitimate asynchronous restore.
    await page.waitForFunction(() =>
      !document.querySelector('.skp-modal-backdrop') &&
      window.__pennyScienceModalReturnDebug?.subjectContextRestored === true &&
      window.__pennyScienceModalReturnDebug?.subjectId === 'chemistry',
      null, { timeout:5000 }
    );

    // Exercise four new topic labs inside the real lesson modal and verify their live outputs.
    const enterScienceHome = async () => {
      await page.locator('#tabbar [data-tab="science"]').evaluate(node => node.click());
      await page.waitForFunction(() =>
        !!document.querySelector('#view .science-knowledge-platform') &&
        window.PennyScienceHub?.isActive?.() === true
      );
      await closeCurrentSubjectDetail();
    };
    await enterScienceHome();
    await page.evaluate(() => {
      const button = document.querySelector('#view [data-skp-subject="biology"]');
      window.__pennyBioTrace = [];
      const trace = (stage, details = {}) => {
        const row = { stage, at:performance.now(), ...details };
        window.__pennyBioTrace.push(row);
        console.log('[PENNY_BIO_TRACE] ' + JSON.stringify(row));
      };
      if (!button) {
        trace('biology-subject-button-missing');
        return;
      }
      trace('biology-subject-button-ready', {
        connected:button.isConnected,
        subjectId:button.dataset.skpSubject,
        rect:{width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height}
      });
      document.addEventListener('click', event => {
        const target = event.target.closest('[data-skp-subject="biology"]');
        if (target) trace('biology-subject-click-captured', {
          connected:target.isConnected,
          active:window.PennyScienceHub?.isActive?.() ?? null
        });
      }, true);
      const nativeSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = function (callback, delay, ...args) {
        if (delay === 200 && window.__pennyBioTrace.length) {
          trace('biology-nav-timeout-scheduled');
          return nativeSetTimeout(() => {
            trace('biology-nav-timeout-fired');
            try {
              const result = callback.apply(window,args);
              trace('biology-nav-timeout-return',{result:result ?? null});
            } catch(error) {
              trace('biology-nav-timeout-error',{
                name:error?.name || 'Error',
                message:error?.message || String(error),
                stack:error?.stack || ''
              });
              throw error;
            }
          },delay);
        }
        return nativeSetTimeout(callback,delay,...args);
      };
    });
    await page.locator('#view [data-skp-subject="biology"]').click({ force: true });
    try {
      await page.waitForFunction(() =>
        !!document.querySelector('.skp-subject-detail[data-skp-subject-id="biology"] .skp-topic-grid [data-skp-topic="cell"]'),
        null, { timeout:5000 }
      );
    } catch(error) {
      const biologyState = await page.evaluate(() => ({
        trace:window.__pennyBioTrace || [],
        active:window.PennyScienceHub?.isActive?.() ?? null,
        subjectDebug:window.__pennyScienceSubjectDebug || null,
        modalReturnDebug:window.__pennyScienceModalReturnDebug || null,
        detailSubjects:[...document.querySelectorAll('#view .skp-subject-detail')].map(node=>({
          id:node.dataset.skpSubjectId,connected:node.isConnected,
          topics:[...node.querySelectorAll('.skp-topic-grid [data-skp-topic]')].map(button=>button.dataset.skpTopic)
        })),
        biologyButton:!!document.querySelector('#view [data-skp-subject="biology"]'),
        modalCount:document.querySelectorAll('.skp-modal-backdrop').length
      }));
      throw new Error('Biology subject did not expose its cell course after navigation: ' +
        JSON.stringify({biologyState,pageErrors,consoleMessages,timeout:error.message}));
    }
    await page.locator('.skp-subject-detail[data-skp-subject-id="biology"] .skp-topic-grid [data-skp-topic="cell"]').click({ force: true });
    const cellLab = page.locator('.skp-modal [data-concept-topic="cell"]');
    await cellLab.waitFor({ state: 'visible' });
    await cellLab.locator('[data-concept-field="mutationEnabled"]').check();
    const cellLearning = await cellLab.evaluate(node => ({
      protein: node.querySelector('.skp-concept-lab-metrics article:nth-child(2) strong')?.textContent || '',
      kind: node.querySelector('.skp-concept-lab-metrics article:nth-child(3) strong')?.textContent || '',
      sequence: node.querySelector('.skp-concept-sequence-grid')?.innerText || '',
      hasFigure: !!node.querySelector('svg[aria-labelledby="skp-cell-title skp-cell-desc"]')
    }));
    if (cellLearning.protein !== 'MVF' || cellLearning.kind !== '错义突变' ||
        !cellLearning.sequence.includes('ATGGTATTTTAA') || !cellLearning.sequence.includes('GUA') || !cellLearning.hasFigure) {
      throw new Error('Cell mutation experiment did not update its DNA/RNA/protein explanation: ' + JSON.stringify(cellLearning));
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #13');
    const cellMobile = await cellLab.evaluate(node => ({ width: node.clientWidth, scrollWidth: node.scrollWidth }));
    if (!cellMobile.width || cellMobile.scrollWidth > cellMobile.width + 2) {
      throw new Error('Cell expression lab is horizontally clipped on mobile: ' + JSON.stringify(cellMobile));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #14');
    await closeTopicModalAndRestoreSubject();
    await enterScienceHome();


    // Exercise the natural-selection model inside the real evolution lesson modal.
    await page.locator('#view [data-skp-subject="biology"]').click({ force: true });
    await page.waitForSelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="evolution"]');
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="evolution"]').click({ force: true });
    const evolutionLab=page.locator('.skp-modal [data-evolution-lab]');
    await evolutionLab.waitFor({state:'visible'});
    const defaultEvolution=await evolutionLab.evaluate(node=>({
      chart:!!node.querySelector('[data-evolution-chart] svg'),
      finalA:node.querySelector('[data-evolution-pA]')?.textContent||'',
      heterozygosity:node.querySelector('[data-evolution-heterozygosity]')?.textContent||'',
      insight:node.querySelector('[data-evolution-insight]')?.textContent||''
    }));
    if(!defaultEvolution.chart || Number(defaultEvolution.finalA)>=0.5 ||
       !defaultEvolution.insight.includes('环境变化后')) {
      throw new Error('Natural selection model did not respond to environmental change: '+JSON.stringify(defaultEvolution));
    }
    await evolutionLab.locator('[data-evolution-field="shiftGeneration"]').evaluate(node=>{
      node.value='120';node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const stableEnvironment=await evolutionLab.evaluate(node=>({
      finalA:node.querySelector('[data-evolution-pA]')?.textContent||'',
      shiftLabel:node.querySelector('.pel-shift-label')?.textContent||''
    }));
    if(Number(stableEnvironment.finalA)<0.9 || !stableEnvironment.shiftLabel.includes('尚未达到')) {
      throw new Error('Maintaining the initial environment should favor A through the final generation: '+JSON.stringify(stableEnvironment));
    }
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #15');
    const evolutionMobile=await evolutionLab.evaluate(node=>({
      width:node.clientWidth,scrollWidth:node.scrollWidth,
      columns:getComputedStyle(node.querySelector('.pel-layout')).gridTemplateColumns.split(' ').length,
      metricColumns:getComputedStyle(node.querySelector('.pel-metrics')).gridTemplateColumns.split(' ').length
    }));
    if(!evolutionMobile.width || evolutionMobile.scrollWidth>evolutionMobile.width+2 ||
       evolutionMobile.columns!==1 || evolutionMobile.metricColumns!==2) {
      throw new Error('Evolution lab mobile layout failed: '+JSON.stringify(evolutionMobile));
    }
    await evolutionLab.locator('[data-evolution-reset]').click();
    if((await evolutionLab.locator('[data-evolution-label="shiftGeneration"]').textContent()).trim()!=='35') {
      throw new Error('Evolution lab reset did not restore environmental shift generation');
    }
    await scrollLocatorIntoView(evolutionLab, 'scroll evolution selection lab to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-evolution-selection-lab-mobile.png',fullPage:false}), 'screenshot #2', 15000);
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #16');
    await closeTopicModalAndRestoreSubject();
    await enterScienceHome();

    await page.locator('#view [data-skp-subject="biology"]').click({ force: true });
    await page.waitForSelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="ecosystem"]');
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="ecosystem"]').click({ force: true });
    const ecosystemLab = page.locator('.skp-modal [data-concept-topic="ecosystem"]');
    await ecosystemLab.waitFor({ state: 'visible' });
    await ecosystemLab.locator('[data-concept-field="efficiency2"]').evaluate(node => {
      node.value = '20';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const ecosystemLearning = await ecosystemLab.evaluate(node => ({
      efficiency: node.querySelector('[data-concept-value="efficiency2"]')?.textContent || '',
      energyAtLevelTwo: node.querySelectorAll('.skp-concept-eco-value')[2]?.textContent || '',
      chart: !!node.querySelector('svg[aria-labelledby="skp-ecosystem-title skp-ecosystem-desc"]')
    }));
    if (ecosystemLearning.efficiency !== '20%' || !ecosystemLearning.energyAtLevelTwo.includes('20') ||
        !ecosystemLearning.chart) {
      throw new Error('Ecosystem energy pyramid did not recalculate its trophic level: ' + JSON.stringify(ecosystemLearning));
    }
    await closeTopicModalAndRestoreSubject();
    await enterScienceHome();

    await page.locator('#view [data-skp-subject="computer"]').click({ force: true });
    await page.waitForSelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="algorithms"]');
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="algorithms"]').click({ force: true });
    const algorithmLab = page.locator('.skp-modal [data-algorithm-workbench]');
    await algorithmLab.waitFor({ state: 'visible' });
    const defaultAlgorithm = await algorithmLab.evaluate(node => ({
      mode:node.querySelector('[data-algo-field="mode"]')?.value || '',
      target:node.querySelector('[data-algo-value="target"]')?.textContent || '',
      step:node.querySelector('[data-algo-value="step"]')?.textContent || '',
      growth:!!node.querySelector('[data-algo-growth-chart]'),
      scaleTable:!!node.querySelector('[data-algo-complexity-table]'),
      array:!!node.querySelector('[data-algo-array-visual]')
    }));
    if(defaultAlgorithm.mode!=='1'||defaultAlgorithm.target!=='17'||defaultAlgorithm.step!=='0 / 5'||
       !defaultAlgorithm.growth||!defaultAlgorithm.scaleTable||!defaultAlgorithm.array){
      throw new Error('Algorithm workbench did not initialize its binary-search and complexity views: '+JSON.stringify(defaultAlgorithm));
    }
    await algorithmLab.locator('[data-algo-jump="end"]').click();
    const completedBinary=await algorithmLab.evaluate(node=>({
      step:node.querySelector('[data-algo-value="step"]')?.textContent||'',
      comparisons:node.querySelector('[data-algo-metric="comparisons"]')?.textContent||'',
      status:node.querySelector('[data-algo-status]')?.textContent||''
    }));
    if(completedBinary.step!=='5 / 5'||completedBinary.comparisons!=='5'||!completedBinary.status.includes('找到目标')){
      throw new Error('Binary-search workbench did not complete the five-step trace: '+JSON.stringify(completedBinary));
    }
    await algorithmLab.locator('[data-algo-field="mode"]').selectOption('0');
    const linearSteps=await algorithmLab.locator('[data-algo-field="step"]').getAttribute('max');
    if(linearSteps!=='17')throw new Error('Linear-search trace should contain 17 comparisons for target 17: '+linearSteps);
    await algorithmLab.locator('[data-algo-jump="end"]').click();
    const completedLinear=await algorithmLab.evaluate(node=>({
      comparisons:node.querySelector('[data-algo-metric="comparisons"]')?.textContent||'',
      status:node.querySelector('[data-algo-status]')?.textContent||''
    }));
    if(completedLinear.comparisons!=='17'||!completedLinear.status.includes('找到目标')){
      throw new Error('Linear-search workbench did not visit the target at index 16: '+JSON.stringify(completedLinear));
    }
    await algorithmLab.locator('[data-algo-field="mode"]').selectOption('2');
    const bubbleSteps=await algorithmLab.locator('[data-algo-field="step"]').getAttribute('max');
    if(bubbleSteps!=='276')throw new Error('Bubble sort trace should perform 276 comparisons at N=24: '+bubbleSteps);
    await algorithmLab.locator('[data-algo-step="1"]').click();
    const firstBubbleStep=await algorithmLab.evaluate(node=>({
      step:node.querySelector('[data-algo-value="step"]')?.textContent||'',
      comparisons:node.querySelector('[data-algo-metric="comparisons"]')?.textContent||'',
      swaps:node.querySelector('[data-algo-metric="secondary"]')?.textContent||'',
      chart:!!node.querySelector('[data-algo-array-visual]')
    }));
    if(firstBubbleStep.step!=='1 / 276'||firstBubbleStep.comparisons!=='1'||!firstBubbleStep.chart){
      throw new Error('Bubble-sort stepper did not advance exactly one comparison: '+JSON.stringify(firstBubbleStep));
    }
    await algorithmLab.locator('[data-algo-jump="end"]').click();
    const completedBubble=await algorithmLab.evaluate(node=>({
      comparisons:node.querySelector('[data-algo-metric="comparisons"]')?.textContent||'',
      swaps:node.querySelector('[data-algo-metric="secondary"]')?.textContent||'',
      status:node.querySelector('[data-algo-status]')?.textContent||'',
      sortedBars:node.querySelectorAll('.algowb-bar--sorted').length
    }));
    if(completedBubble.comparisons!=='276'||!completedBubble.status.includes('排序完成')||completedBubble.sortedBars!==24){
      throw new Error('Bubble-sort workbench did not finish and mark all 24 values sorted: '+JSON.stringify(completedBubble));
    }
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #17');
    const mobileAlgorithm=await algorithmLab.evaluate(node=>({
      width:node.getBoundingClientRect().width,
      scrollWidth:node.scrollWidth,
      clientWidth:node.clientWidth,
      panels:getComputedStyle(node.querySelector('.algowb-live-grid')).gridTemplateColumns.split(' ').filter(Boolean).length,
      metrics:getComputedStyle(node.querySelector('.algowb-metrics')).gridTemplateColumns.split(' ').filter(Boolean).length,
      chartWidth:node.querySelector('.algowb-array-chart')?.getBoundingClientRect().width||0
    }));
    if(mobileAlgorithm.width>391||mobileAlgorithm.scrollWidth>mobileAlgorithm.clientWidth+2||
       mobileAlgorithm.panels!==1||mobileAlgorithm.metrics!==2||mobileAlgorithm.chartWidth>mobileAlgorithm.width+1){
      throw new Error('Algorithm workbench must reflow to a single-column mobile layout without overflow: '+JSON.stringify(mobileAlgorithm));
    }
    await algorithmLab.locator('[data-algo-field="size"]').evaluate(node=>{
      node.value='32';
      node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const scale32=await algorithmLab.evaluate(node=>({
      stepMax:node.querySelector('[data-algo-field="step"]')?.max||'',
      rowValue:node.querySelector('.algowb-complexity-table tbody tr.is-current td:last-child')?.textContent.trim()||''
    }));
    if(scale32.stepMax!=='496'||scale32.rowValue!=='496'){
      throw new Error('Algorithm scale comparison did not update N=32 bubble count to 496: '+JSON.stringify(scale32));
    }
    await scrollLocatorIntoView(algorithmLab, 'scroll algorithm workbench to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-algorithm-workbench-mobile.png',fullPage:false}), 'screenshot #3', 15000);
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #18');
    await closeTopicModalAndRestoreSubject();
    await enterScienceHome();

    await page.locator('#view [data-skp-subject="earth"]').click({ force: true });
    await page.waitForSelector('.skp-subject-detail .skp-topic-grid [data-skp-topic="climate"]');
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="climate"]').click({ force: true });
    const climateLab = page.locator('.skp-modal [data-concept-topic="climate"]');
    await climateLab.waitFor({ state: 'visible' });
    await climateLab.locator('[data-concept-field="radiativeForcing"]').evaluate(node => {
      node.value = '4';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const climateLearning = await climateLab.evaluate(node => ({
      forcing: node.querySelector('[data-concept-value="radiativeForcing"]')?.textContent || '',
      netFlux: node.querySelector('.skp-concept-lab-metrics article:nth-child(3) strong')?.textContent || '',
      balance: node.querySelector('.skp-concept-lab-success')?.textContent || '',
      chart: !!node.querySelector('svg[aria-labelledby="skp-climate-title skp-climate-desc"]')
    }));
    if (climateLearning.forcing !== '4' || Number(climateLearning.netFlux.replace(/,/g,'')) <= 0 ||
        !climateLearning.balance.includes('正不平衡') || !climateLearning.chart) {
      throw new Error('Climate energy-budget model did not respond to positive radiative forcing: ' + JSON.stringify(climateLearning));
    }
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #19');
    const climateMobile = await climateLab.evaluate(node => ({ width: node.clientWidth, scrollWidth: node.scrollWidth }));
    if (!climateMobile.width || climateMobile.scrollWidth > climateMobile.width + 2) {
      throw new Error('Climate energy-budget lab is horizontally clipped on mobile: ' + JSON.stringify(climateMobile));
    }
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #20');
    await closeTopicModalAndRestoreSubject();
    await enterScienceHome();

    await page.locator('#tabbar [data-tab="home"]').click();
    await page.waitForSelector('#view .w9-study-command');

    console.log('[PWA smoke] stage 4/8: study command center and local ledgers');
    await page.evaluate(() => console.log('[PWA smoke] stage 4 entry ' + JSON.stringify({
      page:window.state?.page || null,
      homeCommand:!!document.querySelector('#view .w9-study-command'),
      topicMap:!!document.querySelector('.classroom-topic-map'),
      weakButtons:document.querySelectorAll('.classroom-topic-card[data-topic-state="needs-work"] [data-classroom-topic]').length,
      reviewButtons:document.querySelectorAll('#view .w9-study-command__review button').length,
      focusButtons:document.querySelectorAll('#view .w9-study-command__topic button').length
    })));
    // Verify the study command center reads the same local question and interval-review ledgers as the rest of the app.
    const commandFixture = await page.evaluate(() => {
      const levelQuestions = window.Q.filter(question => question.level === window.state.level);
      const chosen = [];
      const seenCategories = new Set();
      for (const question of levelQuestions) {
        if (chosen.length >= 3) break;
        if (!seenCategories.has(question.category)) {
          chosen.push(question);
          seenCategories.add(question.category);
        }
      }
      if (chosen.length < 3) throw new Error('Insufficient distinct learning categories for command-center fixture');
      const now = Date.now();
      const stats = {};
      chosen.forEach((question,index) => {
        stats[question.id] = { t: 5, c: index === 0 ? 1 : 4, last: now };
      });
      const wrong = chosen.map((question,index) => ({
        id: question.id, count: 1, lastTime: now - index * 1000,
        intervalDays: 1, nextReviewAt: index < 2 ? now - 1000 : now + 86400000,
        correctStreak: 0, lastReviewAt: now - 86400000, lastOutcome: 'incorrect'
      }));
      localStorage.setItem('a_q_v6', JSON.stringify(stats));
      localStorage.setItem('a_w_v6', JSON.stringify(wrong));
      window.render();
      return {
        level: window.state.level,
        weakCategory: chosen[0].category,
        dueCount: 2
      };
    });

    await page.waitForSelector('#view .astronomy-classroom');
    await page.waitForFunction(() => {
      const summary = window.getQuestionEvidenceSummary?.();
      return summary && summary.loadState === 'ready' && !!document.querySelector('.classroom-evidence');
    }, undefined, { timeout: 10000 });
    const evidenceCoverage = await page.evaluate(() => {
      const summary = window.getQuestionEvidenceSummary();
      const panel = document.querySelector('.classroom-evidence');
      return {
        ...summary,
        visible: !!panel,
        visibleText: panel?.innerText || '',
        metrics: panel?.querySelectorAll('.classroom-evidence__metrics article').length || 0
      };
    });
    if (!evidenceCoverage.visible || evidenceCoverage.total !== 300 ||
        evidenceCoverage.verified !== 284 || evidenceCoverage.reviewNeeded !== 10 || evidenceCoverage.rejected !== 6 ||
        evidenceCoverage.withSources !== 300 || evidenceCoverage.withoutSources !== 0 ||
        evidenceCoverage.metrics !== 4 ||
        !evidenceCoverage.visibleText.includes('尚未达到正式题库验收标准')) {
      throw new Error('Question bank source-quality status is not transparently reflected in the classroom: ' +
        JSON.stringify(evidenceCoverage));
    }
    const classroom = await page.evaluate(() => {
      const root = document.querySelector('#view .astronomy-classroom');
      return {
        present: !!root,
        metrics: root?.querySelectorAll('.classroom-metric').length || 0,
        modules: root?.querySelectorAll('.classroom-module').length || 0,
        localStats: root?.querySelector('.classroom-progress-grid')?.innerText || '',
        originalLearningFlow: !!root?.querySelector('.w9-study-command'),
        originalQuestionMap: !!root?.querySelector('.map-grid')
      };
    });
    if (!classroom.present || classroom.metrics !== 4 || classroom.modules !== 6 ||
        !classroom.originalLearningFlow || !classroom.originalQuestionMap) {
      throw new Error('Astronomy classroom command center or retained learning system failed: ' + JSON.stringify(classroom));
    }
    await page.waitForSelector('#view .w9-study-command');
    const commandMetrics = await page.evaluate(() => {
      const panel = document.querySelector('#view .w9-study-command');
      const value = key => Number(panel?.querySelector('[data-learning-metric="' + key + '"]')?.dataset.value);
      return {
        due: value('due-review'),
        weak: value('weak-topics'),
        started: value('topic-coverage'),
        dueButtonDisabled: !!panel?.querySelector('.w9-study-command__review button')?.disabled,
        weakTopicCount: panel?.querySelectorAll('[data-weak-topic]').length || 0,
        level: panel?.dataset.level || ''
      };
    });
    if (commandMetrics.due !== 2 || commandMetrics.weak < 1 ||
        commandMetrics.started !== 3 || commandMetrics.dueButtonDisabled ||
        commandMetrics.weakTopicCount < 1 || commandMetrics.level !== commandFixture.level) {
      throw new Error('Study command-center metrics did not reflect isolated learning records: ' +
        JSON.stringify({ fixture: commandFixture, metrics: commandMetrics }));
    }
    const topicMapEvidence = await page.evaluate(category => {
      const map = document.querySelector('.classroom-topic-map');
      const weak = [...(map?.querySelectorAll('.classroom-topic-card') || [])].find(card =>
        card.querySelector('.classroom-topic-card__top strong')?.textContent === category);
      const unseenCount = map?.querySelectorAll('.classroom-topic-card.new').length || 0;
      return {
        present: !!map,
        cardCount: map?.querySelectorAll('.classroom-topic-card').length || 0,
        weakState: weak?.getAttribute('data-topic-state') || '',
        weakText: weak?.innerText || '',
        weakAction: !!weak?.querySelector('button[data-classroom-topic]'),
        unseenCount,
        coverageCaption: map?.querySelector('.classroom-topic-map__note')?.textContent || ''
      };
    }, commandFixture.weakCategory);
    if (!topicMapEvidence.present || topicMapEvidence.cardCount < 3 ||
        topicMapEvidence.weakState !== 'needs-work' ||
        !topicMapEvidence.weakText.includes('1 道到期错题') ||
        !topicMapEvidence.weakAction || topicMapEvidence.unseenCount < 1 ||
        !topicMapEvidence.coverageCaption.includes('覆盖率表示')) {
      throw new Error('Topic mastery map did not distinguish weak, new and review-due subjects from local records: ' +
        JSON.stringify({fixture:commandFixture,evidence:topicMapEvidence}));
    }
    fs.mkdirSync('artifacts', { recursive: true });
    await page.evaluate(() => {
      document.activeElement?.blur();
      const map = document.querySelector('.classroom-topic-map');
      if (map) {
        const root = document.scrollingElement || document.documentElement;
        root.scrollTop += map.getBoundingClientRect().top;
      }
    });
    const cleanEvidenceStyle = await page.addStyleTag({
      content: '#readerPanel{display:none!important} .toast,#toast,.skip-link:focus,#mobileNav,.bottomnav{display:none!important}'
    });
    await withTimeout(page.screenshot({ path: 'artifacts/penny-topic-mastery-desktop.png', fullPage: true }), 'screenshot #4', 15000);
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #21');
    const mobileTopicMap = await page.evaluate(() => {
      const map = document.querySelector('.classroom-topic-map')?.getBoundingClientRect();
      const view = document.querySelector('#view')?.getBoundingClientRect();
      const grid = document.querySelector('.classroom-topic-map__grid');
      return {
        viewWidth:view?.width,mapLeft:map?.left,mapRight:map?.right,mapWidth:map?.width,
        columns:grid?getComputedStyle(grid).gridTemplateColumns:''
      };
    });
    if (!mobileTopicMap.mapWidth || mobileTopicMap.mapWidth < 340 ||
        mobileTopicMap.mapLeft < 0 || mobileTopicMap.mapRight > 391 ||
        !mobileTopicMap.viewWidth || mobileTopicMap.viewWidth < 360 ||
        mobileTopicMap.columns.split(' ').filter(Boolean).length !== 1) {
      throw new Error('Mobile topic mastery map is clipped or not a single-column learning list: ' +
        JSON.stringify(mobileTopicMap));
    }
    await page.evaluate(() => {
      document.activeElement?.blur();
      const map = document.querySelector('.classroom-topic-map');
      if (map) {
        const root = document.scrollingElement || document.documentElement;
        root.scrollTop += map.getBoundingClientRect().top;
      }
    });
    await withTimeout(page.screenshot({ path: 'artifacts/penny-topic-mastery-mobile.png', fullPage: true }), 'screenshot #5', 15000);
    await cleanEvidenceStyle.evaluate(node => node.remove());
    await withTimeout(page.setViewportSize({ width: 1365, height: 900 }), 'viewport resize #22');
    await browserStep('open weak topic from mastery map', page.locator('.classroom-topic-card[data-topic-state="needs-work"] [data-classroom-topic]').click());
    await page.waitForFunction(expectedCategory => window.state.page === 'practice' &&
      window.state.practice?.label === expectedCategory, commandFixture.weakCategory);
    await page.evaluate(() => {
      window.Store.clearActivePractice();
      window.state.practice = null;
      window.state.page = 'home';
      window.render();
    });
    await page.waitForSelector('#view .w9-study-command');
    await browserStep('open due-review queue from study command center', page.locator('#view .w9-study-command__review button').click());
    await page.waitForFunction(() => window.state.page === 'practice' &&
      window.state.practice?.label === '到期错题间隔复习' &&
      window.state.practice.list.length === 2);
    await page.evaluate(() => {
      window.Store.clearActivePractice();
      window.state.practice = null;
      window.state.page = 'home';
      window.render();
    });
    await page.waitForSelector('#view .w9-study-command');
    const focusButton = page.locator('#view .w9-study-command__topic button').first();
    await browserStep('open weak topic from study command center', focusButton.click());
    await page.waitForFunction(expectedCategory => window.state.page === 'practice' &&
      window.state.practice?.label === expectedCategory, commandFixture.weakCategory);
    await page.evaluate(() => {
      window.Store.clearActivePractice();
      window.state.practice = null;
      window.state.page = 'home';
      window.render();
      localStorage.removeItem('a_q_v6');
      localStorage.removeItem('a_w_v6');
      window.render();
    });

    // Verify the actual 北斗七星 -> 北极星 dynamic diagram and its playback controls.
    // Secondary astronomy routes are intentionally folded out of the
    // primary navigation. Enter the knowledge map via the visible
    // Profile > Knowledge map shortcut used by a real learner.
    await browserStep('open profile primary navigation',
      page.locator('#tabbar [data-tab="profile"]').click());
    await page.waitForSelector('#view .profile-card');
    const knowledgeMapShortcut = page.locator('#view .card .row-item').filter({ hasText:'知识点学习' });
    await browserStep('open knowledge map from visible profile shortcut',
      knowledgeMapShortcut.click());
    await page.waitForFunction(() => window.state?.page === 'learn' &&
      document.querySelectorAll('#view .learn-card').length > 0);
    await browserStep('open constellation learning category',
      page.locator('#view .learn-card').filter({ hasText: '星座' }).click());
    await page.waitForFunction(() => window.state?.page === 'learnDetail' &&
      window.state?.learnCategory === '星座');
    // Re-fire the delayed startup fallback: it must not replace a lesson route
    // with the home classroom or detach the active simulation canvas.
    await page.evaluate(() => window.dispatchEvent(new Event('load')));
    await page.waitForTimeout(260);
    const detailAfterLateLoad = await page.evaluate(() => ({
      page: window.state?.page || '',
      category: window.state?.learnCategory || '',
      starSimulation: !!document.querySelector('.sim-box[data-simid="starMap"] canvas.sim-canvas'),
      homeCommand: !!document.querySelector('#view .classroom-hero')
    }));
    if (detailAfterLateLoad.page !== 'learnDetail' || detailAfterLateLoad.category !== '星座' ||
        !detailAfterLateLoad.starSimulation || detailAfterLateLoad.homeCommand) {
      throw new Error('Late classroom boot overwrote the active knowledge detail: ' + JSON.stringify(detailAfterLateLoad));
    }
    const starCanvas = page.locator('.sim-box[data-simid="starMap"] canvas.sim-canvas');
    await starCanvas.waitFor({ state: 'visible', timeout: 10000 });
    const starCanvasId = await starCanvas.getAttribute('id');
    await page.waitForFunction(id => {
      const canvas = document.getElementById(id);
      const instance = window.SimEngine && window.SimEngine.active[id];
      return !!canvas && canvas.width > 0 && canvas.height > 0 &&
        !!instance && instance.playing && instance.t > 0.15;
    }, starCanvasId, { timeout: 10000 });
    const starDescription = await page.locator('.sim-box[data-simid="starMap"] .dyn-caption').innerText();
    if (!starDescription.includes('北斗七星') || !starDescription.includes('北极星') ||
        await starCanvas.evaluate(el => el.getContext('2d').getImageData(0, 0, el.width, el.height).data.some((v, i) => i % 4 === 3 && v > 0)) === false) {
      throw new Error('Star-map simulator did not render its labelled constellation and star field');
    }
    const frameBefore = await starCanvas.evaluate(el => el.toDataURL());
    await page.waitForTimeout(280);
    const frameAfter = await starCanvas.evaluate(el => el.toDataURL());
    if (frameBefore === frameAfter) {
      throw new Error('Star-map animation did not change rendered frames over time');
    }
    await page.locator('.sim-box[data-simid="starMap"] .sim-play').click();
    const pausedAt = await page.evaluate(id => window.SimEngine.active[id].t, starCanvasId);
    await page.waitForTimeout(300);
    const stillPausedAt = await page.evaluate(id => window.SimEngine.active[id].t, starCanvasId);
    if (Math.abs(stillPausedAt - pausedAt) > 0.001) {
      throw new Error('Star-map playback did not pause its simulation clock');
    }
    const speedSlider = page.locator('.sim-box[data-simid="starMap"] .sim-speed');
    await speedSlider.evaluate(el => {
      el.value = '1.8';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const speedState = await page.evaluate(id => ({
      speed: window.SimEngine.active[id].speed,
      label: document.querySelector('.sim-box[data-simid="starMap"] .sim-sp-val')?.textContent
    }), starCanvasId);
    if (speedState.speed !== 1.8 || speedState.label !== '1.8x') {
      throw new Error('Star-map speed control failed to update the simulation rate and visible label');
    }
    await page.locator('.sim-box[data-simid="starMap"] .sim-reset').click();
    const resetClock = await page.evaluate(id => window.SimEngine.active[id].t, starCanvasId);
    if (resetClock !== 0) throw new Error('Star-map reset did not return the simulation clock to zero');
    await page.locator('.sim-box[data-simid="starMap"] .sim-play').click();
    await page.waitForFunction(id => window.SimEngine.active[id].t > 0.05, starCanvasId, { timeout: 3000 });
    await page.evaluate(() => {
      window.SimEngine.stopAll();
      window.state.page = 'home';
      window.render();
    });

    await page.evaluate(async () => {
      await window.questionEvidenceReady;
      const question = window.Q.find(item => item.id === 'p068');
      window.state.practice = {
        label: 'Evidence provenance browser regression',
        list: [question], index: 0, userAnswers: [null], evaluated: [false],
        correct: 0, wrong: 0, showAnswer: true, submitting: false
      };
      window.go('practice');
    });
    await page.waitForSelector('#view .w5-question-evidence');
    const evidenceDisclosure = await page.locator('#view .w5-question-evidence').innerText();
    const evidenceRecord = await page.evaluate(() => {
      const item = window.questionEvidenceById && window.questionEvidenceById.p068;
      return item ? { status: item.status, reviewNote: item.reviewNote || '' } : null;
    });
    const evidenceLinkCount = await page.locator('#view .w5-question-evidence a[href="https://science.nasa.gov/universe/stars/"]').count();
    const evidenceStateIsVisible = evidenceRecord && (
      (evidenceRecord.status === 'verified' &&
        evidenceDisclosure.includes('人工复核来源') &&
        evidenceRecord.reviewNote.length > 0 &&
        evidenceDisclosure.includes(evidenceRecord.reviewNote)) ||
      (evidenceRecord.status === 'review-needed' &&
        evidenceDisclosure.includes('待人工终审') &&
        evidenceDisclosure.includes('尚未完成人工逐题审核')) ||
      (evidenceRecord.status === 'rejected' &&
        evidenceDisclosure.includes('该题需要修订') &&
        evidenceDisclosure.includes('现有内容不建议用于正式测评'))
    );
    if (!evidenceStateIsVisible || evidenceLinkCount !== 1) {
      throw new Error('Question evidence UI does not match the manifest review state: ' +
        JSON.stringify({ evidenceRecord, evidenceDisclosure, evidenceLinkCount }));
    }
    await page.evaluate(() => { window.state.practice = null; window.state.page = 'home'; window.render(); });

    // A malformed "verified" record must fail closed instead of being shown as reviewed.
    const tamperedContext = await browser.newContext({
      viewport: { width: 1365, height: 900 }, serviceWorkers: 'block'
    });
    try {
      const tamperedPage = await tamperedContext.newPage();
      await tamperedPage.route('**/assets/data/question-evidence.json*', async route => {
        const response = await route.fetch();
        const manifest = await response.json();
        const record = manifest.questions.find(item => item.id === 'p001');
        if (!record) throw new Error('Tamper fixture question p001 is missing');
        record.reviewedFields = ['stem'];
        await route.fulfill({ response, body: JSON.stringify(manifest) });
      });
      await tamperedPage.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tamperedPage.waitForFunction(() =>
        window.PennyScienceHub && window.PennyScienceHub.isActive());
      await tamperedPage.locator('#tabbar [data-tab="home"]').click();
      await tamperedPage.waitForSelector('.astronomy-classroom');
      const tamperedSummary = await tamperedPage.evaluate(async () => {
        await window.questionEvidenceReady;
        return window.getQuestionEvidenceSummary();
      });
      await tamperedPage.evaluate(() => {
        const question = window.Q.find(item => item.id === 'p068');
        window.state.practice = {
          label: 'Tampered evidence manifest regression',
          list: [question], index: 0, userAnswers: [null], evaluated: [false],
          correct: 0, wrong: 0, showAnswer: true, submitting: false
        };
        window.go('practice');
      });
      await tamperedPage.waitForSelector('#view .w5-question-evidence');
      const tamperedDisclosure = await tamperedPage.locator('#view .w5-question-evidence').innerText();
      if (tamperedSummary.loadState !== 'unavailable' ||
          !tamperedDisclosure.includes('来源索引暂不可用') ||
          tamperedDisclosure.includes('人工复核来源')) {
        throw new Error('A malformed reviewed record was not rejected safely: ' +
          JSON.stringify({ tamperedSummary, tamperedDisclosure }));
      }
    } finally {
      await tamperedContext.close();
    }

    console.log('[PWA smoke] stage 5/8: practice, review queue and timed exam');
    // Exercise the complete practice path with a deterministic two-question fixture.
    // All records live in this isolated Playwright browser context.
    page.on('dialog', dialog => dialog.accept());
    const questionBank = await page.evaluate(async () => {
      await window.questionEvidenceReady;
      return {
        total: window.Q.length,
        elementary: window.Q.filter(question => question.level === '小学').length
      };
    });
    if (questionBank.total !== 300 || questionBank.elementary < 100) {
      throw new Error('Penny question catalogue did not expose the expected 300-question bank: ' + JSON.stringify(questionBank));
    }
    await page.evaluate(() => {
      const list = ['p001', 'p002'].map(id => window.Q.find(question => question.id === id));
      if (list.some(question => !question)) throw new Error('Practice fixture questions are missing from the bank');
      window.state.practice = {
        list, index: 0, userAnswers: [null, null], evaluated: [false, false],
        correct: 0, wrong: 0, showAnswer: false, submitting: false,
        level: '小学', label: '浏览器练习恢复验收'
      };
      if (!window.Store.saveActivePractice(window.state.practice)) {
        throw new Error('Could not persist deterministic practice fixture');
      }
      window.state.page = 'practice';
      window.render();
    });
    if (!(await page.locator('#view .stem').innerText()).includes('体积最大的行星')) {
      throw new Error('Deterministic practice fixture did not render its first question');
    }
    await browserStep('select first practice answer', page.locator('#view .option').nth(0).click()); // p001: deliberately incorrect (Earth, not Jupiter)
    await browserStep('submit first practice answer', page.locator('#view .w5-practice-actions .btn-main').click());
    await page.waitForSelector('#view .explain .head.no', { timeout: 10000 });
    await page.waitForFunction(() => {
      const wrong = JSON.parse(localStorage.getItem('a_w_v6') || '[]');
      const session = JSON.parse(localStorage.getItem('a_active_practice_v1') || 'null');
      return wrong.some(item => item.id === 'p001' && item.count === 1 &&
          item.lastOutcome === 'incorrect' && item.intervalDays === 1) &&
        session && session.wrong === 1 && session.evaluated[0] === true;
    }, undefined, { timeout: 10000 });
    const firstPracticeSnapshot = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('a_active_practice_v1') || 'null'));
    if (!firstPracticeSnapshot || firstPracticeSnapshot.questionIds.join(',') !== 'p001,p002' ||
        firstPracticeSnapshot.userAnswers[0] !== 0 || firstPracticeSnapshot.index !== 0) {
      throw new Error('Wrong practice answer and resumable session snapshot were not persisted consistently');
    }

    await browserStep('advance from first practice review', page.locator('#view .w5-practice-actions .btn-main').click());
    await page.waitForFunction(() => window.state.practice?.index === 1);
    await browserStep('return to home with interrupted practice', page.locator('#tabbar [data-tab="home"]').click());
    const resumeHomeDiagnostics = await page.evaluate(() => ({
      page: window.state && window.state.page,
      scienceActive: window.PennyScienceHub && window.PennyScienceHub.isActive(),
      savedPractice: window.Store && window.Store.getActivePractice(),
      modernResumeCardVisible: (() => {
        const node = document.querySelector('#view .classroom-resume');
        return !!node && node.getClientRects().length > 0 &&
          getComputedStyle(node).visibility === 'visible';
      })(),
      resumeCardText: document.querySelector('#view .classroom-resume')?.innerText || ''
    }));
    if (resumeHomeDiagnostics.page !== 'home' || resumeHomeDiagnostics.scienceActive ||
        !resumeHomeDiagnostics.savedPractice || !resumeHomeDiagnostics.modernResumeCardVisible ||
        !resumeHomeDiagnostics.resumeCardText.includes('继续上次练习')) {
      throw new Error('Astronomy Focus did not show the modern practice recovery card: ' +
        JSON.stringify(resumeHomeDiagnostics));
    }
    const resumeCard = await page.locator('#view .classroom-resume').innerText();
    if (!resumeCard.includes('继续上次练习') || !resumeCard.includes('浏览器练习恢复验收') ||
        !resumeCard.includes('已答 1 / 2 题')) {
      throw new Error('Astronomy Focus did not summarize the interrupted practice session: ' + resumeCard);
    }

    // A full page reload must preserve the exact question IDs, index, answer and score.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      window.PennyUnifiedWorkspace && window.PennyScienceHub && window.PennyScienceHub.isActive());
    await browserStep('return home after second practice answer', page.locator('#tabbar [data-tab="home"]').click());
    await page.waitForSelector('#view .classroom-resume', { state: 'visible', timeout: 10000 });
    await browserStep('resume interrupted practice from home card', page.locator('#view .classroom-resume button').click());
    await page.waitForFunction(() => window.state.page === 'practice' && window.state.practice?.index === 1);
    if (!(await page.locator('#view .stem').innerText()).includes('距离太阳最近的行星')) {
      throw new Error('Resumed practice did not restore the second question at its saved position');
    }
    const restoredScore = (await page.locator('#view .w5-practice-score').innerText()).replace(/\s+/g, ' ').trim();
    if (!restoredScore.includes('1 答错') || !restoredScore.includes('0 答对')) {
      throw new Error('Resumed practice did not restore its answered/wrong counters: ' + restoredScore);
    }
    await browserStep('reopen prior practice answer', page.locator('#view .w5-practice-actions .btn-ghost').first().click());
    await page.waitForSelector('#view .explain .head.no');
    if (!(await page.locator('#view').innerText()).includes('已判分 · 不重复计分')) {
      throw new Error('Previously evaluated question did not restore its locked grading state');
    }
    const savedStatsBeforeRepeat = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('a_q_v6') || '{}').p001?.t || 0);
    await page.keyboard.press('Enter'); // Enter advances after review; it must not grade the same answer twice.
    await page.waitForFunction(() => window.state.practice?.index === 1);
    const savedStatsAfterRepeat = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('a_q_v6') || '{}').p001?.t || 0);
    if (savedStatsBeforeRepeat !== 1 || savedStatsAfterRepeat !== 1) {
      throw new Error('Revisiting an already graded practice answer changed its question statistics');
    }

    // Complete question two correctly and verify the review queue and focused retry entry point.
    await browserStep('select second practice answer', page.locator('#view .option').nth(0).click()); // p002: Mercury is correct.
    await browserStep('submit second practice answer', page.locator('#view .w5-practice-actions .btn-main').click());
    await page.waitForSelector('#view .explain .head.ok', { timeout: 10000 });
    await page.waitForFunction(() => {
      const session = JSON.parse(localStorage.getItem('a_active_practice_v1') || 'null');
      return session && session.correct === 1 && session.wrong === 1 &&
        session.evaluated.every(Boolean);
    });
    await browserStep('open profile before wrong-book shortcut',
      page.locator('#tabbar [data-tab="profile"]').click());
    await page.waitForSelector('#view .profile-card');
    const wrongBookShortcut = page.locator('#view .card .row-item').filter({ hasText:'错题归纳' });
    await browserStep('open wrong book from visible profile shortcut', wrongBookShortcut.click());
    await page.waitForSelector('#view .group-head', { timeout: 10000 });
    const wrongSummary = await page.locator('#view .sub').first().innerText();
    if (!wrongSummary.includes('1 道待掌握题')) {
      throw new Error('Wrong-answer ledger did not aggregate the single incorrect fixture: ' + wrongSummary);
    }
    await browserStep('expand wrong-book review group', page.locator('#view .group-head').first().click());
    const wrongCard = (await page.locator('#view .group-body .card').first().innerText()).replace(/\s+/g, ' ').trim();
    if (!wrongCard.includes('体积最大的行星') || !wrongCard.includes('错 1 次') ||
        !wrongCard.includes('连续答对 0 / 3')) {
      throw new Error('Wrong-book review card did not preserve question identity and spaced-review state: ' + wrongCard);
    }
    await browserStep('open focused retry from wrong-book card', page.locator('#view .group-body .btn-amber').click());
    await page.waitForFunction(() => window.state.page === 'practice' &&
      window.state.practice?.list.some(question => question.id === 'p001'));
    await page.evaluate(() => {
      window.Store.clearActivePractice();
      window.Store.clearWrong();
      window.state.practice = null;
      window.state.page = 'home';
      window.render();
    });

    // Exercise timed-exam navigation, answer-card review, scoring and result rendering.
    await page.evaluate(() => {
      const list = ['p001', 'p002'].map(id => window.Q.find(question => question.id === id));
      window.state.exam = {
        list, index: 0, answers: [null, null], remain: 120, total: 120,
        showCard: false, running: false
      };
      window.state.page = 'exam';
      window.render();
    });
    await browserStep('select first timed-exam answer', page.locator('#view .option').nth(0).click());
    await browserStep('advance timed exam to question two', page.locator('#view .btn-row button').nth(1).click());
    await page.waitForFunction(() => window.state.exam?.index === 1);
    await browserStep('select second timed-exam answer', page.locator('#view .option').nth(0).click());
    await browserStep('open timed-exam answer card', page.locator('#view .topbar .card-btn').click());
    await page.waitForSelector('#view .sheet.show');
    await browserStep('return to first question from answer card', page.locator('#view .sheet-item').first().click());
    await page.waitForFunction(() => window.state.exam?.index === 0 && !window.state.exam?.showCard);
    await browserStep('submit timed exam', page.locator('#view .btn-main').click());
    await page.waitForSelector('#view .score-card', { timeout: 10000 });
    const examResult = (await page.locator('#view').innerText()).replace(/\s+/g, ' ').trim();
    if (!examResult.includes('本次得分') || !examResult.includes('满分 4 分') ||
        !examResult.includes('50%') || !examResult.includes('1 题')) {
      throw new Error('Competition exam did not produce the expected score and answer breakdown: ' + examResult);
    }
    const examStats = (await page.locator('#view .stat-row').innerText()).replace(/\s+/g, ' ').trim();
    if (!examStats.includes('1') || !examStats.includes('答对') || !examStats.includes('答错')) {
      throw new Error('Competition result summary omitted correct/incorrect counts: ' + examStats);
    }

    // Clear only synthetic fixture records; keep this browser context clean for PWA/offline tests.
    await page.evaluate(() => {
      ['a_w_v6','a_r_v6','a_d_v6','a_q_v6','a_active_practice_v1'].forEach(key => localStorage.removeItem(key));
      window.state.exam = null;
      window.state.result = null;
      window.state.practice = null;
      window.state.page = 'home';
      window.render();
    });
    // A stale tab must stop writing when another tab changes a learning ledger.
    const conflictContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
    try {
      const staleTab = await conflictContext.newPage();
      const writerTab = await conflictContext.newPage();
      await staleTab.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await writerTab.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await writerTab.evaluate(() => localStorage.setItem('a_attempts_v1', JSON.stringify([])));
      await staleTab.waitForFunction(() => window.attemptLogRecoveryRequired === true);
      const sidecarIsolation = await staleTab.evaluate(() => ({
        mainLocked: window.storageRecoveryRequired,
        sidecarLocked: window.attemptLogRecoveryRequired,
        saved: window.Store.savePrefs({ speed: 1.2, volume: 0.8, pitch: 1.1, aiModel: 'general' })
      }));
      if (sidecarIsolation.mainLocked || !sidecarIsolation.sidecarLocked || !sidecarIsolation.saved) {
        throw new Error('Cross-tab attempt-log changes must not freeze the primary learning ledger: ' + JSON.stringify(sidecarIsolation));
      }
      await writerTab.evaluate(() => localStorage.setItem('a_r_v6', JSON.stringify([{
        mode: 'practice', total: 1, correct: 1, sessionId: 'peer-tab-session', time: Date.now()
      }])));
      await staleTab.waitForFunction(() => window.storageRecoveryRequired === true);
      // The legacy primary-ledger warning belongs to the Astronomy Focus workspace.
      // The app now boots into Science Exploration, so route there before asserting
      // the legacy warning surface remains visible and its write guard is enforced.
      await staleTab.locator('#tabbar [data-tab="home"]').click();
      await staleTab.waitForSelector('#view .w9-storage-recovery', { state: 'visible', timeout: 10000 });
      const conflictState = await staleTab.evaluate(() => {
        const prefsBefore = localStorage.getItem('a_prefs_v6');
        const blocked = window.Store.savePrefs({ speed: 1.3, volume: 0.8, pitch: 1.1, aiModel: 'general' });
        return {
          locked: window.storageRecoveryRequired,
          conflict: window.storageConflictDetected,
          banner: document.querySelector('.w9-storage-recovery')?.innerText || '',
          blocked,
          prefsBefore,
          prefsAfter: localStorage.getItem('a_prefs_v6'),
          peerRecord: localStorage.getItem('a_r_v6')
        };
      });
      if (!conflictState.locked || !conflictState.conflict || !conflictState.banner.includes('其他标签页') ||
          conflictState.blocked !== false || conflictState.prefsBefore !== conflictState.prefsAfter ||
          !conflictState.peerRecord.includes('peer-tab-session')) {
        throw new Error('A stale tab must show a conflict warning and preserve the newer peer value: ' + JSON.stringify(conflictState));
      }
    } finally {
      await conflictContext.close();
    }

    await page.evaluate(() => {
      localStorage.setItem('penny-offline-acceptance', 'preserved');
    });

    const registration = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) throw new Error('Service workers are unavailable');
      if (!window.isSecureContext || !(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        throw new Error('PWA acceptance page is not a secure HTTPS context');
      }
      const registration = await navigator.serviceWorker.register('./service-worker.js');
      return {
        scope: registration.scope,
        active: registration.active && registration.active.state,
        installing: registration.installing && registration.installing.state,
        waiting: registration.waiting && registration.waiting.state
      };
    });
    await page.waitForFunction(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return !!(registration && registration.active && registration.active.state === 'activated');
    }, undefined, { timeout: 20000 });
    if (!registration.active || !registration.scope.endsWith('/')) {
      throw new Error('Service worker did not activate with an app-root scope: ' + JSON.stringify(registration) + '; console: ' + consoleMessages.join(' | '));
    }

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 15000 });
    const cacheReport = await page.evaluate(async () => {
      const keys = await caches.keys();
      const shellName = keys.find(key => key.startsWith('penny-study-shell-'));
      if (!shellName) return { keys, shellName: null, assets: [] };
      const cache = await caches.open(shellName);
      const required = [
        './index.html',
        './manifest.webmanifest',
        './assets/css/legacy-app.css',
        './assets/css/reference-interface-v1.css?v=20261022-evidence-sources-v1',
        './assets/css/nasa-exoplanet-explorer-v1.css?v=20261022-nasa-tap-v1',
        './assets/js/nasa-exoplanet-explorer-v1.js?v=20261022-nasa-tap-v1',
        './assets/js/question-bank.js',
        './assets/js/legacy-app.js?v=20261221-science-return-v1',
        './assets/js/workspace-v5.js?v=20261019-v52',
        './assets/css/science-knowledge-platform-v1.css?v=20261216-visual-first-v1',
        './assets/css/science-learning-cockpit-v3.css?v=20261218-learning-cockpit-v3',
        './assets/css/science-immersive-studio-v2.css?v=20261217-immersive-studio-v2',
        './assets/css/science-illustrated-lessons-v1.css?v=20261216-guided-visual-v1',
        './assets/js/science-lesson-progress-v1.js?v=20261230-progress-revision-v2',
        './assets/js/science-domain-v1.js?v=20261217-learning-graph-v2',
        './assets/js/science-topic-evidence-v1.js?v=20261217-curriculum-evidence-v1',
        './assets/js/science-practice-bank-v1.js?v=20261217-curriculum-practice-v1',
        './assets/js/science-lesson-content-v1.js?v=20261224-industrial-digital-twin-v2',
        './assets/js/science-visual-lessons-v1.js?v=20261217-curriculum-atlas-v1',
        './assets/js/reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1',
        './assets/js/science-learning-artifacts-v1.js?v=20261215-learning-artifacts-v1',
        './assets/js/science-evidence-files-v1.js?v=20261217-evidence-files-24-v1',
        './assets/js/science-zip-archive-v1.js?v=20261215-zip-archive-v1',
        './assets/css/science-motion-lab-v1.css?v=20261216-motion-lab-v1',
        './assets/js/science-motion-lab-v1.js?v=20261216-motion-lab-v1',
        './assets/css/science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1',
        './assets/css/science-concept-labs-v1.css?v=20261216-concept-labs-v1',
        './assets/css/science-climate-case-v1.css?v=20261216-gistemp-case-v1',
        './assets/css/science-noaa-co2-case-v1.css?v=20261216-noaa-co2-v1',
        './assets/js/science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1',
        './assets/js/science-concept-labs-v1.js?v=20261216-concept-labs-v1',
        './assets/css/science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1',
        './assets/js/science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1',
        './assets/js/science-expanded-concept-labs-v1.js?v=20261216-expanded-labs-v1',
        './assets/css/science-expanded-concept-labs-v2.css?v=20261216-exploration-stations-v3',
        './assets/css/science-exploration-quests-v1.css?v=20261217-exploration-quests-v2',
        './assets/js/science-expanded-concept-labs-v2.js?v=20261216-exploration-stations-v3',
        './assets/js/science-exploration-quests-v1.js?v=20261217-exploration-quests-v4',
        './assets/js/science-climate-case-v1.js?v=20261216-gistemp-case-v1',
        './assets/js/science-noaa-co2-case-v1.js?v=20261216-noaa-co2-v1',
        './assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1',
        './assets/css/science-research-workbench-v1.css?v=20261218-federated-research-ui-v2',
        './assets/css/science-pid-control-lab-v1.css?v=20261218-pid-control-lab-v1',
        './assets/js/science-pid-control-lab-v1.js?v=20261218-pid-control-lab-v1',
        './assets/js/science-source-atlas-v1.js?v=20261224-media-source-label-v1',
        './assets/js/science-research-federation-v1.js?v=20261218-federated-research-v1',
        './assets/js/science-knowledge-platform-v1.js?v=20261221-router-boundary-v2',
        './assets/js/science-studio-shell-v1.js?v=20261217-immersive-studio-v2',
        './assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1'
      ];
      // Keep this browser-level contract aligned with the actual HTML URL
      // tokens. A filename may remain unchanged while its query-version moves;
      // checking a stale token would report an offline failure even when the
      // current page asset is precached correctly.
      const pageReferences = Array.from(document.querySelectorAll('script[src], link[rel="stylesheet"][href]'))
        .map(node => node.getAttribute('src') || node.getAttribute('href'))
        .filter(value => typeof value === 'string' && value.startsWith('./'));
      const currentByPath = new Map(pageReferences.map(value => {
        const url = new URL(value, location.href);
        return [url.pathname, value];
      }));
      const staleReferences = required.filter(value => {
        const url = new URL(value, location.href);
        const current = currentByPath.get(url.pathname);
        return current && current !== value;
      });
      if (staleReferences.length) {
        throw new Error('Offline smoke fixture contains stale HTML asset versions: ' +
          JSON.stringify(staleReferences.map(value => ({
            expected:value,current:currentByPath.get(new URL(value, location.href).pathname)
          }))));
      }
      const assets = await Promise.all(required.map(async path => ({
        path,
        cached: !!(await cache.match(new URL(path, location.href).href))
      })));
      return { keys, shellName, assets };
    });
    if (!cacheReport.shellName || cacheReport.assets.some(asset => !asset.cached)) {
      throw new Error('Incomplete offline app shell: ' + JSON.stringify(cacheReport));
    }

    console.log('[PWA smoke] stage 6/8: subject map and course journey');
    // Exercise the actual learning journey: subject -> visual course node -> wide lesson -> chapter route.
    await page.locator('#view #skp-subjects [data-skp-subject="engineering"]').click();
    await page.waitForSelector('#view .skp-domain-board[data-skp-subject-id="engineering"]');
    const engineeringBoard = await page.evaluate(() => {
      const board = document.querySelector('#view .skp-domain-board[data-skp-subject-id="engineering"]');
      const cards = Array.from(board?.querySelectorAll('.skp-topic-card--mission') || []);
      return {
        visible: !!board && !!board.getClientRects().length,
        topicCount: cards.length,
        visualCount: cards.filter(card => card.querySelector('.studio-topic-visual .skp-visual-lesson__svg')).length,
        metricsCount: cards.filter(card => card.querySelectorAll('.skp-topic-card__metrics > div').length === 4).length,
        practiceMetrics: cards.map(card => Number(card.querySelector('.skp-topic-card__metrics > div:nth-child(3) strong')?.textContent || 0)),
        sectionMetrics: cards.map(card => Number(card.querySelector('.skp-topic-card__metrics > div:first-child strong')?.textContent || 0)),
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    if (!engineeringBoard.visible || engineeringBoard.topicCount !== 3 ||
        engineeringBoard.visualCount !== 3 || engineeringBoard.metricsCount !== 3 ||
        engineeringBoard.practiceMetrics.some(value => !Number.isFinite(value)) ||
        engineeringBoard.sectionMetrics.some(value => value < 3) ||
        engineeringBoard.horizontalOverflow) {
      throw new Error('Engineering subject runway is missing real visual lessons, curriculum metrics or responsive layout: ' +
        JSON.stringify(engineeringBoard));
    }
    await withTimeout(page.screenshot({ path: 'artifacts/penny-learning-cockpit-subject-desktop.png', fullPage: true }), 'screenshot #6', 15000);
    await page.locator('#view .skp-domain-board [data-course-unit="systems"] [data-skp-topic="systems"]').click();
    await page.waitForSelector('.skp-modal .skp-course-sequence__track');
    const systemsLessonDesktop = await page.evaluate(() => {
      const modal = document.querySelector('.skp-modal');
      const routeNodes = modal?.querySelectorAll('.skp-course-sequence__track [data-skp-lesson-jump]') || [];
      const sectionNodes = modal?.querySelectorAll('.skp-lesson-section[data-skp-lesson-section]') || [];
      const visualDeck = modal?.querySelector('.skp-course-visual-deck');
      return {
        width: modal?.getBoundingClientRect().width || 0,
        viewport: innerWidth,
        routeCount: routeNodes.length,
        sectionCount: sectionNodes.length,
        hasDiagram: !!visualDeck?.querySelector('.skp-course-visual-deck__diagram .skp-visual-lesson__svg'),
        hasLiveModel: !!visualDeck?.querySelector('.skp-course-visual-deck__model [data-dynamic-lab]'),
        modelControls: visualDeck?.querySelectorAll('.skp-course-visual-deck__model [data-dv-field]').length || 0
      };
    });
    if (systemsLessonDesktop.width < 1200 || systemsLessonDesktop.routeCount !== systemsLessonDesktop.sectionCount ||
        systemsLessonDesktop.sectionCount < 3 || !systemsLessonDesktop.hasDiagram ||
        !systemsLessonDesktop.hasLiveModel || systemsLessonDesktop.modelControls < 2) {
      throw new Error('Systems lesson did not open as the wide diagram + live-model workbench: ' +
        JSON.stringify(systemsLessonDesktop));
    }
    await page.locator('.skp-modal .skp-course-sequence [data-skp-lesson-jump="1"]').click();
    await page.waitForFunction(() => {
      const modal=document.querySelector('.skp-modal');
      const section=modal?.querySelector('[data-skp-lesson-section="1"]');
      if(!modal||!section)return false;
      const modalRect=modal.getBoundingClientRect();
      const sectionRect=section.getBoundingClientRect();
      return sectionRect.top < modalRect.bottom-8 && sectionRect.bottom > modalRect.top+8;
    }, undefined, {timeout:8000});
    const cockpitChapterJump = await page.evaluate(() => {
      const modal = document.querySelector('.skp-modal');
      const section = modal?.querySelector('[data-skp-lesson-section="1"]');
      if (!modal || !section) return { visible: false };
      const modalRect = modal.getBoundingClientRect();
      const sectionRect = section.getBoundingClientRect();
      return { visible: sectionRect.top < modalRect.bottom && sectionRect.bottom > modalRect.top };
    });
    if (!cockpitChapterJump.visible) throw new Error('Visual chapter route did not jump to its real lesson section');
    const firstSectionCheckbox = page.locator('.skp-modal [data-skp-lesson-section="0"] [data-skp-lesson-section-toggle]');
    await firstSectionCheckbox.check();
    await page.waitForFunction(() => !!document.querySelector('.skp-modal .skp-course-sequence__track li:first-child.is-complete'));
    await firstSectionCheckbox.uncheck();
    await page.waitForFunction(() => !document.querySelector('.skp-modal .skp-course-sequence__track li:first-child.is-complete'));
    await withTimeout(page.screenshot({ path: 'artifacts/penny-learning-cockpit-course-desktop.png', fullPage: true }), 'screenshot #7', 15000);
    await page.locator('.skp-modal .skp-modal-close').click();
    await page.waitForSelector('#view .skp-domain-board[data-skp-subject-id="engineering"]');
    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #23');
    const engineeringBoardMobile = await page.evaluate(() => {
      const board = document.querySelector('#view .skp-domain-board');
      const grid = board?.querySelector('.skp-topic-grid--mission');
      const cards = Array.from(grid?.querySelectorAll('.skp-topic-card--mission') || []);
      const rects = cards.map(card => card.getBoundingClientRect());
      return {
        viewport: innerWidth,
        columns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
        topicCount: cards.length,
        visualWidth: rects[0]?.width || 0,
        cardInset: rects[0]?.left || 0,
        attributionRect: (() => {
          const node=document.querySelector('#developerAttribution');
          const r=node?.getBoundingClientRect();
          return r?{top:r.top,bottom:r.bottom,left:r.left,right:r.right}:null;
        })(),
        navigationTop: board?.getBoundingClientRect().bottom || 0,
        tabbarTop: document.querySelector('#tabbar')?.getBoundingClientRect().top || innerHeight,
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    if (engineeringBoardMobile.columns !== 1 || engineeringBoardMobile.topicCount !== 3 ||
        engineeringBoardMobile.visualWidth < 330 || engineeringBoardMobile.cardInset > 32 ||
        (engineeringBoardMobile.attributionRect && engineeringBoardMobile.attributionRect.bottom > engineeringBoardMobile.tabbarTop + 1) ||
        engineeringBoardMobile.horizontalOverflow) {
      throw new Error('Mobile subject runway must be a single full-width visual learning column: ' +
        JSON.stringify(engineeringBoardMobile));
    }
    await withTimeout(page.screenshot({ path: 'artifacts/penny-learning-cockpit-subject-mobile.png', fullPage: true }), 'screenshot #8', 15000);
    await page.locator('#view .skp-domain-board [data-course-unit="systems"] [data-skp-topic="systems"]').click();
    await page.waitForSelector('.skp-modal .skp-course-sequence__track');
    const systemsLessonMobile = await page.evaluate(() => {
      const modal = document.querySelector('.skp-modal');
      const rect = modal?.getBoundingClientRect();
      return {
        width: rect?.width || 0,
        viewport: innerWidth,
        height: rect?.height || 0,
        sequenceNodes: modal?.querySelectorAll('.skp-course-sequence__track li').length || 0,
        hasDiagram: !!modal?.querySelector('.skp-course-visual-deck__diagram .skp-visual-lesson__svg'),
        hasModel: !!modal?.querySelector('.skp-course-visual-deck__model [data-dynamic-lab]'),
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    if (systemsLessonMobile.width > systemsLessonMobile.viewport + 1 ||
        systemsLessonMobile.width < systemsLessonMobile.viewport - 1 ||
        systemsLessonMobile.height < 800 || systemsLessonMobile.sequenceNodes < 3 ||
        !systemsLessonMobile.hasDiagram || !systemsLessonMobile.hasModel || systemsLessonMobile.horizontalOverflow) {
      throw new Error('Mobile lesson cockpit did not become a full-screen, single-column learning workspace: ' +
        JSON.stringify(systemsLessonMobile));
    }
    await withTimeout(page.screenshot({ path: 'artifacts/penny-learning-cockpit-course-mobile.png', fullPage: true }), 'screenshot #9', 15000);
    await page.locator('.skp-modal .skp-modal-close').click();

    console.log('[PWA smoke] stage 7/8: quantitative inquiry and interactive labs');
    // Exercise the new four-stage quantitative inquiry loop in the real course modal.
    await page.locator('#view .skp-domain-board [data-skp-close-subject]').click();
    await page.locator('#view [data-skp-subject="physics"]').click();
    await page.waitForSelector('#view .skp-domain-board[data-skp-subject-id="physics"]');
    await page.locator('#view .skp-domain-board [data-course-unit="energy"] [data-skp-topic="energy"]').click();
    await page.waitForSelector('.skp-modal [data-inquiry-lab][data-inquiry-topic="energy"]');
    const inquiryLab = page.locator('.skp-modal [data-inquiry-topic="energy"]');
    if (await inquiryLab.locator('[data-inquiry-field="heat"]').isEnabled()) {
      throw new Error('Inquiry model controls must remain locked before prediction');
    }
    await inquiryLab.locator('input[name="pi-prediction-energy"][value="increase"]').check();
    await inquiryLab.locator('[data-inquiry-predict]').click();
    await page.waitForFunction(() => {
      const lab=document.querySelector('.skp-modal [data-inquiry-topic="energy"]');
      return !!lab && lab.dataset.inquiryPredicted === 'true' &&
        !lab.querySelector('[data-inquiry-field="heat"]').disabled;
    });
    await inquiryLab.locator('[data-inquiry-field="heat"]').evaluate(node => {
      node.value='800';
      node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await inquiryLab.locator('[data-inquiry-field="work"]').evaluate(node => {
      node.value='300';
      node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const inquiryDesktop = await inquiryLab.evaluate(node => ({
      delta:node.querySelector('[data-inquiry-metric="内能变化 ΔU"]')?.textContent || '',
      formula:node.querySelector('[data-inquiry-formula]')?.textContent || '',
      graphic:!!node.querySelector('[data-inquiry-graphic] svg'),
      unlocked:!node.querySelector('[data-inquiry-field="heat"]')?.disabled,
      prediction:node.querySelector('[data-inquiry-prediction-feedback]')?.textContent || ''
    }));
    if (inquiryDesktop.delta !== '+500 kJ' || !inquiryDesktop.formula.includes('800 − 300 = 500 kJ') ||
        !inquiryDesktop.graphic || !inquiryDesktop.unlocked || !inquiryDesktop.prediction.includes('预测正确')) {
      throw new Error('Inquiry studio did not complete prediction → unlocked live calculation: '+JSON.stringify(inquiryDesktop));
    }
    await inquiryLab.locator('[data-inquiry-explanation]').fill('热量进入系统大于系统对外做功，因此两者差额使系统内能增加。');
    await inquiryLab.locator('[data-inquiry-explain-check]').click();
    const explanationStatus=await inquiryLab.locator('[data-inquiry-explain-feedback]').textContent();
    if(!explanationStatus.includes('完整性门槛'))throw new Error('Inquiry explanation checkpoint did not accept a substantive explanation');
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #24');
    const inquiryDesktopGeometry=await inquiryLab.evaluate(node=>({
      width:node.getBoundingClientRect().width,
      scrollWidth:node.scrollWidth,
      clientWidth:node.clientWidth,
      columns:getComputedStyle(node.querySelector('.pi-experiment-grid')).gridTemplateColumns.split(' ').length
    }));
    if(inquiryDesktopGeometry.width<700||inquiryDesktopGeometry.scrollWidth>inquiryDesktopGeometry.clientWidth+2||inquiryDesktopGeometry.columns!==2){
      throw new Error('Inquiry studio desktop layout did not use the paired control/visual workbench: '+JSON.stringify(inquiryDesktopGeometry));
    }
    await scrollLocatorIntoView(inquiryLab, 'scroll inquiry studio to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-inquiry-studio-energy-desktop.png',fullPage:false}), 'screenshot #10', 15000);
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #25');
    const inquiryMobile=await inquiryLab.evaluate(node=>{
      const r=node.getBoundingClientRect();
      const grid=node.querySelector('.pi-experiment-grid');
      return {
        width:r.width,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,
        columns:grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:0,
        bridgeColumns:node.querySelector('.pi-bridge ol')?getComputedStyle(node.querySelector('.pi-bridge ol')).gridTemplateColumns.split(' ').length:0
      };
    });
    if(inquiryMobile.width>391||inquiryMobile.scrollWidth>inquiryMobile.clientWidth+2||inquiryMobile.columns!==1){
      throw new Error('Inquiry studio must reflow into a single-column mobile experiment: '+JSON.stringify(inquiryMobile));
    }
    await scrollLocatorIntoView(inquiryLab, 'scroll inquiry studio to top for mobile screenshot', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-inquiry-studio-energy-mobile.png',fullPage:false}), 'screenshot #11', 15000);
    await page.locator('.skp-modal .skp-modal-close').click();


    // Exercise the statistics sampling-bias experiment in its real course modal.
    await page.locator('#view .skp-domain-board [data-skp-close-subject]').click();
    await page.locator('#view [data-skp-subject="math"]').click();
    await page.waitForSelector('#view .skp-domain-board[data-skp-subject-id="math"]');
    await page.locator('#view .skp-domain-board [data-course-unit="statistics"] [data-skp-topic="statistics"]').click();
    await page.waitForSelector('.skp-modal [data-sampling-lab]');
    const samplingLab = page.locator('.skp-modal [data-sampling-lab]');
    const defaultSampling = await samplingLab.evaluate(node => ({
      mean:node.querySelector('[data-sampling-mean]')?.textContent || '',
      bias:node.querySelector('[data-sampling-bias]')?.textContent || '',
      chart:!!node.querySelector('[data-sampling-chart] svg'),
      status:node.querySelector('[data-sampling-status]')?.textContent || ''
    }));
    if (!defaultSampling.chart || !defaultSampling.status.includes('简单随机抽样')) {
      throw new Error('Statistics sampling lab did not initialize in the actual course modal: '+JSON.stringify(defaultSampling));
    }
    await samplingLab.locator('[data-sampling-strategy="convenience"]').click();
    const convenienceSampling = await samplingLab.evaluate(node => ({
      bias:node.querySelector('[data-sampling-bias]')?.textContent || '',
      coverage:node.querySelector('[data-sampling-coverage]')?.textContent || '',
      insight:node.querySelector('[data-sampling-insight]')?.textContent || '',
      pressed:node.querySelector('[data-sampling-strategy="convenience"]')?.getAttribute('aria-pressed')
    }));
    if (Number(convenienceSampling.bias.replace('+','')) < 14.5 ||
        Number(convenienceSampling.bias.replace('+','')) > 15.5 ||
        !convenienceSampling.insight.includes('不能消除') || convenienceSampling.pressed !== 'true') {
      throw new Error('Convenience sampling failed to expose systematic selection bias: '+JSON.stringify(convenienceSampling));
    }
    await samplingLab.locator('[data-sampling-size]').evaluate(node => {
      node.value='80';
      node.dispatchEvent(new Event('input',{bubbles:true}));
      node.dispatchEvent(new Event('change',{bubbles:true}));
    });
    const adjustedSampling = await samplingLab.evaluate(node => ({
      size:node.querySelector('[data-sampling-size-label]')?.textContent || '',
      status:node.querySelector('[data-sampling-status]')?.textContent || ''
    }));
    if (adjustedSampling.size !== '80' || !adjustedSampling.status.includes('每次 n=80')) {
      throw new Error('Sampling size control did not recalculate the live experiment: '+JSON.stringify(adjustedSampling));
    }
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #26');
    const samplingMobile = await samplingLab.evaluate(node => ({
      width:node.getBoundingClientRect().width,
      scrollWidth:node.scrollWidth,
      clientWidth:node.clientWidth,
      columns:getComputedStyle(node.querySelector('.psl-metrics')).gridTemplateColumns.split(' ').length
    }));
    if (samplingMobile.width>391 || samplingMobile.scrollWidth>samplingMobile.clientWidth+2 || samplingMobile.columns!==2) {
      throw new Error('Sampling lab must reflow to a readable mobile two-column metric grid: '+JSON.stringify(samplingMobile));
    }
    await scrollLocatorIntoView(samplingLab, 'scroll statistics sampling lab to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-statistics-sampling-lab-mobile.png',fullPage:false}), 'screenshot #12', 15000);
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #27');
    await page.locator('.skp-modal .skp-modal-close').click();


    // Exercise the secant-to-tangent calculus investigation in its actual lesson modal.
    await page.locator('#view .skp-domain-board [data-course-unit="calculus"] [data-skp-topic="calculus"]').click();
    await page.waitForSelector('.skp-modal [data-calculus-lab]');
    const calculusLab = page.locator('.skp-modal [data-calculus-lab]');
    const defaultCalculus = await calculusLab.evaluate(node => ({
      secant:node.querySelector('[data-calculus-secant]')?.textContent || '',
      derivative:node.querySelector('[data-calculus-derivative]')?.textContent || '',
      error:node.querySelector('[data-calculus-error]')?.textContent || '',
      chart:!!node.querySelector('[data-calculus-chart] svg'),
      equation:node.querySelector('[data-calculus-derivative-equation]')?.textContent || ''
    }));
    if (Math.abs(Number(defaultCalculus.secant)-2)>0.002 ||
        Math.abs(Number(defaultCalculus.derivative)-1.2)>0.002 ||
        Math.abs(Number(defaultCalculus.error)-0.8)>0.002 ||
        !defaultCalculus.chart || !defaultCalculus.equation.includes('f′')) {
      throw new Error('Calculus lab default secant/tangent model mismatch: '+JSON.stringify(defaultCalculus));
    }
    await calculusLab.locator('[data-calculus-field="h"]').evaluate(node => {
      node.value='0.1';
      node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const smallStep = await calculusLab.evaluate(node => ({
      h:node.querySelector('[data-calculus-label="h"]')?.textContent || '',
      secant:node.querySelector('[data-calculus-secant]')?.textContent || '',
      derivative:node.querySelector('[data-calculus-derivative]')?.textContent || '',
      error:node.querySelector('[data-calculus-error]')?.textContent || '',
      chart:!!node.querySelector('[data-calculus-chart] svg')
    }));
    if (smallStep.h !== '0.10' || Math.abs(Number(smallStep.secant)-1.28)>0.002 ||
        Math.abs(Number(smallStep.derivative)-1.2)>0.002 || Math.abs(Number(smallStep.error)-0.08)>0.002 ||
        !smallStep.chart) {
      throw new Error('Reducing h did not move the secant toward the tangent: '+JSON.stringify(smallStep));
    }
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #28');
    const calculusMobile = await calculusLab.evaluate(node => ({
      width:node.getBoundingClientRect().width,
      scrollWidth:node.scrollWidth,
      clientWidth:node.clientWidth,
      columns:getComputedStyle(node.querySelector('.pcl-layout')).gridTemplateColumns.split(' ').length,
      metrics:getComputedStyle(node.querySelector('.pcl-metrics')).gridTemplateColumns.split(' ').length
    }));
    if(calculusMobile.width>391 || calculusMobile.scrollWidth>calculusMobile.clientWidth+2 ||
       calculusMobile.columns!==1 || calculusMobile.metrics!==2) {
      throw new Error('Calculus tangent lab mobile layout overflowed or failed to reflow: '+JSON.stringify(calculusMobile));
    }
    await calculusLab.locator('[data-calculus-reset]').click();
    const resetH = await calculusLab.locator('[data-calculus-label="h"]').textContent();
    if(resetH.trim()!=='1.00') throw new Error('Calculus lab reset did not restore the default h');
    await scrollLocatorIntoView(calculusLab, 'scroll calculus tangent lab to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-calculus-tangent-lab-mobile.png',fullPage:false}), 'screenshot #13', 15000);
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #29');
    await page.locator('.skp-modal .skp-modal-close').click();

    // Navigate through the actual subject map before opening the ML course.
    await page.locator('#view #skp-subjects [data-skp-subject="computer"]').click();
    await page.waitForSelector('#view .skp-domain-board[data-skp-subject-id="computer"]');
    const mlTopic = page.locator('#view .skp-domain-board[data-skp-subject-id="computer"] [data-skp-topic="ml"]').first();
    if (!(await mlTopic.count())) throw new Error('Machine-learning topic entry is missing from the computer-science course board');
    await mlTopic.click();
    await page.waitForSelector('.skp-modal [data-ml-decision-lab]');
    const mlLab = page.locator('.skp-modal [data-ml-decision-lab]');
    const mlDefault = await mlLab.evaluate(node => ({
      tp:Number(node.querySelector('[data-ml-tp]')?.textContent),
      fn:Number(node.querySelector('[data-ml-fn]')?.textContent),
      fp:Number(node.querySelector('[data-ml-fp]')?.textContent),
      tn:Number(node.querySelector('[data-ml-tn]')?.textContent),
      threshold:node.querySelector('[data-ml-value="threshold"]')?.textContent || '',
      chart:!!node.querySelector('[data-ml-score-chart]'),
      matrix:!!node.querySelector('.skmld-matrix')
    }));
    if (mlDefault.tp!==25 || mlDefault.fn!==5 || mlDefault.fp!==15 || mlDefault.tn!==55 ||
        mlDefault.threshold!=='0.50' || !mlDefault.chart || !mlDefault.matrix) {
      throw new Error('ML decision lab default confusion matrix mismatch: '+JSON.stringify(mlDefault));
    }
    await mlLab.locator('[data-ml-field="threshold"]').evaluate(node => {
      node.value='0.80';
      node.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const mlHighThreshold = await mlLab.evaluate(node => ({
      tp:Number(node.querySelector('[data-ml-tp]')?.textContent),
      fn:Number(node.querySelector('[data-ml-fn]')?.textContent),
      fp:Number(node.querySelector('[data-ml-fp]')?.textContent),
      recall:node.querySelector('[data-ml-metric="recall"]')?.textContent || '',
      chart:!!node.querySelector('[data-ml-score-chart]')
    }));
    if (mlHighThreshold.tp!==10 || mlHighThreshold.fn!==20 || mlHighThreshold.fp!==6 ||
        mlHighThreshold.recall!=='33.3%' || !mlHighThreshold.chart) {
      throw new Error('Raising the ML threshold did not update recall and false positives: '+JSON.stringify(mlHighThreshold));
    }
    await withTimeout(page.setViewportSize({width:390,height:844}), 'viewport resize #30');
    const mlMobile = await mlLab.evaluate(node => ({
      width:node.getBoundingClientRect().width,
      scrollWidth:node.scrollWidth,
      clientWidth:node.clientWidth,
      columns:getComputedStyle(node.querySelector('.skmld-analysis-grid')).gridTemplateColumns.split(' ').filter(Boolean).length,
      metricColumns:getComputedStyle(node.querySelector('.skmld-metrics')).gridTemplateColumns.split(' ').filter(Boolean).length
    }));
    if (mlMobile.width>391 || mlMobile.scrollWidth>mlMobile.clientWidth+2 ||
        mlMobile.columns!==1 || mlMobile.metricColumns!==2) {
      throw new Error('ML decision lab mobile view must stack analysis panels and retain a two-column metric grid: '+JSON.stringify(mlMobile));
    }
    await mlLab.locator('[data-ml-reset]').click();
    const mlReset = await mlLab.locator('[data-ml-value="threshold"]').textContent();
    if (mlReset.trim()!=='0.50') throw new Error('ML decision lab reset did not restore threshold defaults');
    await scrollLocatorIntoView(mlLab, 'scroll ML decision lab to top', 'start');
    await withTimeout(page.screenshot({path:'artifacts/penny-ml-decision-lab-mobile.png',fullPage:false}), 'screenshot #14', 15000);
    await withTimeout(page.setViewportSize({width:1365,height:900}), 'viewport resize #31');
    await page.locator('.skp-modal .skp-modal-close').click();

    console.log('[PWA smoke] stage 8/8: cache refill, offline launch and deep-link recovery');
// Evict one precached asset and force the network-to-cache path.
    // The cache entry must exist as soon as the fetch response resolves.
    const runtimeCacheRefill = await page.evaluate(async () => {
      const keys = await caches.keys();
      const shellName = keys.find(key => key.startsWith('penny-study-shell-'));
      if (!shellName) return { ok: false, cachedAfterResponse: false, status: 0 };
      const cache = await caches.open(shellName);
      const assetUrl = new URL('./assets/js/question-grading.js', location.href).href;
      await cache.delete(assetUrl);
      const response = await fetch(assetUrl);
      const cachedAfterResponse = !!(await cache.match(assetUrl));
      return { ok: response.ok, status: response.status, assetUrl, cachedAfterResponse };
    });
    if (!runtimeCacheRefill.ok || !runtimeCacheRefill.cachedAfterResponse) {
      throw new Error('Static asset response completed before its cache entry was durable: ' +
        JSON.stringify(runtimeCacheRefill));
    }

    await context.setOffline(true);
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() =>
      window.PennyUnifiedWorkspace && window.PennyScienceHub && window.PennyScienceHub.isActive());
    const offlineRoot = await page.evaluate(() => ({
      title: document.title,
      heading: document.querySelector('.science-studio-v1 .skp-hero h2')?.textContent.trim(),
      primaryDestinations: document.querySelectorAll(
        '#tabbar > button, #tabbar > .unified-astronomy-group > .unified-astronomy-heading > button'
      ).length,
      preserved: localStorage.getItem('penny-offline-acceptance')
    }));
    if (!offlineRoot.heading || offlineRoot.primaryDestinations !== 3 ||
        offlineRoot.preserved !== 'preserved') {
      throw new Error('Offline science root launch or local progress preservation failed: ' + JSON.stringify(offlineRoot));
    }
    // The offline evidence panel belongs to the Astronomy Focus route group.
    await page.locator('#tabbar [data-tab="home"]').click();
    await page.waitForSelector('#view .astronomy-classroom');
    const refilledAssetOffline = await page.evaluate(async () => {
      const response = await fetch('./assets/js/question-grading.js');
      return { ok: response.ok, status: response.status };
    });
    if (!refilledAssetOffline.ok) {
      throw new Error('The asset fetched and recached online was not available immediately offline: ' +
        JSON.stringify(refilledAssetOffline));
    }
    const offlineEvidence = await page.evaluate(async () => {
      await window.questionEvidenceReady;
      const item = window.questionEvidenceById && window.questionEvidenceById.p068;
      window.state.practice = {
        label: 'Offline evidence source regression',
        list: [window.Q.find(question => question.id === 'p068')], index: 0,
        userAnswers: [null], evaluated: [false], correct: 0, wrong: 0,
        showAnswer: true, submitting: false
      };
      window.state.page = 'practice';
      window.render();
      return {
        text: document.querySelector('#view .w5-question-evidence')?.textContent || '',
        status: item && item.status,
        reviewNote: item && item.reviewNote || '',
        loadState: window.getQuestionEvidenceSummary().loadState
      };
    });
    const offlineEvidenceMatchesState = offlineEvidence.loadState === 'ready' && (
      (offlineEvidence.status === 'verified' &&
        offlineEvidence.text.includes('人工复核来源') &&
        offlineEvidence.reviewNote.length > 0 &&
        offlineEvidence.text.includes(offlineEvidence.reviewNote)) ||
      (offlineEvidence.status === 'review-needed' &&
        offlineEvidence.text.includes('待人工终审') &&
        offlineEvidence.text.includes('尚未完成人工逐题审核')) ||
      (offlineEvidence.status === 'rejected' &&
        offlineEvidence.text.includes('该题需要修订') &&
        offlineEvidence.text.includes('现有内容不建议用于正式测评'))
    );
    if (!offlineEvidenceMatchesState) {
      throw new Error('The offline evidence panel does not match the cached manifest review state: ' +
        JSON.stringify(offlineEvidence));
    }

    const deepUrl = 'http://127.0.0.1:4173/learning/astronomy/contest?source=offline-smoke';
    await page.goto(deepUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() =>
      window.PennyUnifiedWorkspace && window.PennyScienceHub && window.PennyScienceHub.isActive());
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForFunction(() =>
      window.PennyUnifiedWorkspace && window.PennyScienceHub && window.PennyScienceHub.isActive());
    const deepRecovery = await page.evaluate(() => ({
      url: location.pathname + location.search,
      title: document.title,
      appVisible: !!document.querySelector('.science-studio-v1 .skp-hero h2'),
      astronomyFocusVisible: !!document.querySelector('#tabbar [data-tab="home"]'),
      learnTabVisible: !!document.querySelector('#tabbar [data-unified-astronomy-route="learn"]'),
      preserved: localStorage.getItem('penny-offline-acceptance')
    }));
    if (!deepRecovery.appVisible || !deepRecovery.astronomyFocusVisible ||
        !deepRecovery.learnTabVisible || deepRecovery.preserved !== 'preserved' ||
        !deepRecovery.url.includes('/learning/astronomy/contest')) {
      throw new Error('Offline deep-link recovery failed: ' + JSON.stringify(deepRecovery));
    }

    await withTimeout(page.setViewportSize({ width: 390, height: 844 }), 'viewport resize #32');
    const mobile = await page.evaluate(() => {
      const tabbar = document.querySelector('#tabbar');
      return {
        viewport: window.innerWidth,
        tabbarVisible: !!tabbar && getComputedStyle(tabbar).display !== 'none' &&
          tabbar.getBoundingClientRect().width >= 300,
        learnTab: !!document.querySelector('#tabbar [data-tab="learn"]')
      };
    });
    if (!mobile.tabbarVisible || !mobile.learnTab) {
      throw new Error('Mobile offline navigation failed: ' + JSON.stringify(mobile));
    }
    const mobileGeometry = await page.evaluate(() => {
      const tabs = document.getElementById('tabbar');
      const rect = tabs.getBoundingClientRect();
      return {
        left: rect.left, right: rect.right, width: rect.width,
        top: rect.top, bottom: rect.bottom,
        position: getComputedStyle(tabs).position,
        direction: getComputedStyle(tabs).flexDirection,
        viewport: innerWidth
      };
    });
    if (mobileGeometry.position !== 'fixed' ||
        mobileGeometry.direction !== 'row' ||
        mobileGeometry.left > 1 ||
        mobileGeometry.right < mobileGeometry.viewport - 1 ||
        mobileGeometry.bottom < 840) {
      throw new Error('Mobile study navigation is not a full-width bottom tab bar: ' + JSON.stringify(mobileGeometry));
    }
    if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | ') + '; console: ' + consoleMessages.join(' | '));
    console.log('PWA browser acceptance passed: animated star map controls, course cockpit, inquiry prediction lock/unlock, live formula/metric/SVG recalculation, desktop two-column and mobile single-column inquiry layouts, question provenance, PWA precache/offline launch and mobile navigation passed.');
  } finally {
    await context.setOffline(false);
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
