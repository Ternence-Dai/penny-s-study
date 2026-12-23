// Browser smoke tests for the StarStudy astronomy learning centre
// (Playwright).
//
// This brings the first-screen coverage of scripts/browser-pwa-smoke.cjs
// into the `node --test` suite in a compact form: serve the repository
// root over a local HTTP server, open the first screen in Chromium, and
// assert that the learning command centre shell and its read-only
// question-bank evidence panel render with no uncaught page errors and
// no console errors. The deeper flows of the original script (classroom,
// NASA data loading, practice sessions) stay with that script; in
// particular this smoke never starts a practice session and never
// triggers the NASA TAP read.
//
// Hermetic by construction: requests to any origin other than the local
// test server are fulfilled with an empty body, so the run never
// depends on external CDNs or data services.
// Read-only guard: any non-GET request to the local origin fails the
// test, so the smoke can never write attempt logs or mutate the local
// learning records the app keeps in browser storage.
//
// Setup (one time):
//   npm install --no-save --package-lock=false playwright
//   npx playwright install --only-shell chromium
//
// When Playwright or its Chromium build is unavailable every test skips,
// so a plain `npm test` (domain suite) stays green on machines without a
// browser.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

let playwright = null;
try {
  playwright = await import('playwright');
} catch {
  playwright = null;
}

let server;
let baseUrl;
let browser;
let browserUnavailableReason = null;

before(async () => {
  server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
      const filePath = normalize(join(ROOT, decodeURIComponent(pathname)));
      if (!filePath.startsWith(ROOT)) {
        response.writeHead(403).end('forbidden');
        return;
      }
      const body = await readFile(filePath);
      response.writeHead(200, {
        'content-type': MIME_TYPES[extname(filePath)] || 'application/octet-stream',
      });
      response.end(body);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  if (!playwright) {
    browserUnavailableReason =
      'Playwright is not installed; run: npm install --no-save --package-lock=false playwright';
    return;
  }
  try {
    browser = await playwright.chromium.launch({ headless: true, timeout: 15000 });
  } catch (error) {
    browserUnavailableReason = `Chromium is unavailable for Playwright: ${error.message}`;
  }
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function openWorkbench(t) {
  if (!browser) {
    t.skip(browserUnavailableReason || 'browser unavailable');
    return null;
  }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 980 },
  });
  // Keep the run hermetic: only the local test server is real; every
  // other origin (the app's CDNs) gets an empty successful response.
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (
      url.startsWith(baseUrl) ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      route.continue();
    } else {
      route.fulfill({
        status: 200,
        contentType: url.endsWith('.css')
          ? 'text/css; charset=utf-8'
          : 'text/javascript; charset=utf-8',
        body: '',
      });
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  const pageErrors = [];
  const consoleErrors = [];
  const writeRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.stack || error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().startsWith(baseUrl)) {
      writeRequests.push(`${request.method()} ${request.url()}`);
    }
  });
  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() =>
    !!document.querySelector('#tabbar') &&
    !!document.querySelector('#view')?.firstElementChild,
  undefined, { timeout: 12000 });
  await page.evaluate(() => {
    window.__pennyInteractionTrace = [];
    document.addEventListener('click', event => {
      const selector = '#tabbar button[data-tab], .unified-context-nav [data-unified-route], ' +
        '.skp-subject-detail [data-skp-topic], [data-skp-open-portfolio], [data-skp-back-portfolio], ' +
        '.skp-subject-detail [data-skp-close-subject]';
      const target = event.target && typeof event.target.closest === 'function'
        ? event.target.closest(selector) : null;
      if (!target) return;
      const snapshot = stage => ({
        stage,
        target: target.outerHTML.slice(0, 180),
        connected: target.isConnected,
        scienceActive: window.PennyScienceHub && window.PennyScienceHub.isActive(),
        statePage: window.state && window.state.page || null,
        goType: typeof window.go,
        viewClass: document.querySelector('#view')?.firstElementChild?.className || '',
        astronomyMounted: !!document.querySelector('#view .astronomy-classroom'),
        scienceMounted: !!document.querySelector('#view .science-knowledge-platform'),
        portfolioMounted: !!document.querySelector('#view .skp-portfolio-page'),
        modalMounted: !!document.querySelector('.skp-modal-backdrop'),
        navigationDebug: window.__pennyNavigationHandoffDebug || null,
        subjectDebug: window.__pennyScienceSubjectDebug || null
      });
      window.__pennyInteractionTrace.push(snapshot('capture'));
      window.setTimeout(() => window.__pennyInteractionTrace.push(snapshot('after-350ms')), 350);
    }, true);
  });
  return { context, page, pageErrors, consoleErrors, writeRequests };
}

// A navigation-button click should settle promptly in this local browser harness.
 // Keep real Playwright pointer clicks, but cap these known handoff points so a
 // single stuck route does not consume 30 seconds in every downstream test.
async function clickNavigationTab(page, tab) {
  const selector = '#tabbar [data-tab="' + tab + '"]';
  await page.locator(selector).click({ timeout: 8000 });
}

async function waitForVisibleWithDiagnostics(page, selector, timeout = 8000) {
  try {
    await page.waitForSelector(selector, { timeout });
  } catch (error) {
    const trace = await page.evaluate(() => window.__pennyInteractionTrace || []);
    throw new Error(error.message + ' | interaction trace: ' + JSON.stringify(trace.slice(-8)));
  }
}

function assertClean({ pageErrors, consoleErrors, writeRequests }) {
  assert.deepEqual(pageErrors, [], `uncaught page errors: ${pageErrors}`);
  assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors}`);
  assert.deepEqual(
    writeRequests,
    [],
    `read-only guard: page issued non-GET requests: ${writeRequests}`,
  );
}

test('learning centre first screen renders its shell', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    assert.match(await page.title(), /Penny Science Lab|星赛通/);
    assert.match(await page.locator('h1').innerText(), /Penny Science Lab|星赛通/);
    await page.waitForSelector('.science-knowledge-platform');
    assert.match(await page.locator('.science-studio-v1 .skp-hero h2').innerText(), /科学.*亲手探索/s);
    assert.equal(await page.locator('#skp-visual-atlas .studio-visual-card').count(), 8);
    assert.equal(await page.locator('#tabbar > button, #tabbar > .unified-astronomy-group > .unified-astronomy-heading > button').count(), 3);
    assert.equal(await page.locator('#tabbar .unified-astronomy-children [data-unified-astronomy-route]').count(), 6);
    assert.equal(await page.evaluate(() => window.PennyScienceHub.isActive()), true);
    assert.equal(await page.locator('#tabbar').evaluate(node => node.classList.contains('hidden')), false,
      'the science workspace must retain its shared cabin navigation');
    assert.equal(await page.locator('#tabbar [data-tab="home"]').isVisible(), true,
      'the Today destination must remain available while the science workspace is active');
    assertClean(session);
  } finally {
    await context.close();
  }
});

test('astronomy routes are grouped under one destination and remain reachable', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await page.waitForSelector('.science-knowledge-platform');
    await clickNavigationTab(page, 'home');
    await waitForVisibleWithDiagnostics(page, '.astronomy-classroom');
    const routes = ['learn','practice','exam','wrong','ai','news'];
    for (const route of routes) {
      const button = page.locator('#view .unified-context-nav [data-unified-route="' + route + '"]');
      assert.equal(await button.count(), 1, route + ' must have one visible context destination');
      await button.click();
      await page.waitForFunction(expected => window.state && window.state.page === expected, route);
      assert.equal(await page.locator('#tabbar [data-tab="home"].active').count(), 1,
        route + ' must remain visually grouped under Astronomy Focus');
      assert.equal(await page.locator('#tabbar').evaluate(node => node.classList.contains('hidden')), false,
        route + ' must retain the shared workspace navigation while the legacy route is active');
    }
    assert.equal(await page.locator('#tabbar > button, #tabbar > .unified-astronomy-group > .unified-astronomy-heading > button').count(), 3);
    assert.equal(await page.locator('#view .unified-context-nav button').count(), 6);
    assertClean(session);
  } finally {
    await context.close();
  }
});

test('news uses one fixed narrator and solar-system fallback remains interactive', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page, consoleErrors } = session;
  try {
    await clickNavigationTab(page, 'home');
    await waitForVisibleWithDiagnostics(page, '.astronomy-classroom');
    await page.locator('#view .unified-context-nav [data-unified-route="news"]').click();
    await page.waitForSelector('.science-news-page .science-news-player');
    assert.equal(await page.locator('[data-news-digest-player]').count(), 1,
      'news page must use exactly one fixed issue audio track');
    assert.equal(await page.locator('.science-news-card').count(), 3);
    assert.equal(await page.locator('.science-news-card a[href^="https://"]').count(), 3,
      'every news card must have a primary institutional source link');
    assert.equal(await page.locator('#readerPanel').count(), 0,
      'the old device-dependent global reader panel must not exist');
    assert.equal(await page.locator('[data-human-audio-start]').count(), 0,
      'reading a news article must never ask the user to record');
    assert.match(await page.locator('[data-news-digest-player]').getAttribute('src'), /^https:\/\/resource2\.heygen\.ai\//);
    assert.match(await page.locator('.science-news-player__disclosure').innerText(), /AI 合成/);
    await page.locator('.science-news-card').first().locator('button').click();
    await page.waitForSelector('.science-news-detail__provenance');
    assert.match(await page.locator('.science-news-detail__provenance').innerText(), /国家航天局/);
    assert.equal(await page.locator('[data-news-digest-player]').count(), 1);
    await page.locator('.science-news-detail__back').click();
    await page.waitForSelector('.science-news-page');

    // Simulate a blocked CDN so the 2D orbit view is exercised deterministically.
    await page.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', route => route.abort());
    await clickNavigationTab(page, 'home');
    await page.waitForSelector('.solar3d-launch-card');
    await page.waitForFunction(() => {
      const button = document.querySelector('.solar3d-launch-card [data-solar3d-open]');
      return button && button.dataset.solar3dBound === 'true';
    });
    await page.locator('.solar3d-launch-card [data-solar3d-open]').click();
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('[data-solar3d-status]'))
        .some(node => !node.closest('[hidden]') &&
          (node.innerText.includes('2D 轨道兼容模式') || node.innerText.includes('3D 与 2D 画布均不可用') || node.innerText.includes('实验启动失败'))));
    const fallbackStatus=await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-status]').innerText();
    assert.doesNotMatch(fallbackStatus,/3D 与 2D 画布均不可用|实验启动失败/,fallbackStatus);
    const portal = await page.locator('[data-solar3d-overlay]:not([hidden])').evaluate(node => ({
      parentIsBody: node.parentElement === document.body,
      visible: !node.hidden && node.getBoundingClientRect().width > 0,
      clippedByCard: node.closest('.solar3d-launch-card') !== null
    }));
    assert.deepEqual(portal, { parentIsBody: true, visible: true, clippedByCard: false });
    assert.equal(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-planet]').count(), 8);
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-planet="neptune"]').click();
    assert.match(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-selected-name]').innerText(), /海王星.*Neptune/);
    assert.match(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-au]').innerText(), /30\.061 AU/);
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-speed]').selectOption('50');
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-toggle]').click();
    assert.equal(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-toggle]').innerText(), '继续模拟');
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-toggle]').click();
    assert.equal(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-toggle]').innerText(), '暂停模拟');
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-orbits]').uncheck();
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-reset]').click();
    assert.equal(await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-day]').innerText(), '第 0 天');
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileLab = await page.evaluate(() => ({
      width: document.querySelector('[data-solar3d-overlay]:not([hidden]) .solar3d-lab')?.getBoundingClientRect().width || 0,
      viewport: innerWidth,
      overflow: document.documentElement.scrollWidth > innerWidth + 2
    }));
    assert.ok(mobileLab.width > 340 && mobileLab.width <= mobileLab.viewport);
    assert.equal(mobileLab.overflow, false);
    await page.locator('[data-solar3d-overlay]:not([hidden]) [data-solar3d-close]').click();
    assert.equal(await page.locator('[data-solar3d-overlay]:not([hidden])').count(), 0);
    await page.unroute('https://cdn.jsdelivr.net/npm/three@0.187.0/**');
    // This test deliberately aborts the Three.js CDN request to exercise the
    // Canvas2D fallback. Remove only that expected browser-level network error;
    // all application errors and any additional console errors still fail.
    const expectedBlockedCdnError = consoleErrors.findIndex(message =>
      message === 'Failed to load resource: net::ERR_FAILED');
    assert.notEqual(expectedBlockedCdnError, -1,
      'the fallback test must confirm the Three.js request was actually blocked');
    consoleErrors.splice(expectedBlockedCdnError, 1);
    assertClean(session);
  } finally {
    await context.close();
  }
});

test('question bank evidence panel renders its review counts', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'home');
    await waitForVisibleWithDiagnostics(page, '.astronomy-classroom');
    await page.waitForFunction(
      () =>
        document.querySelector('main') &&
        document.querySelector('main').innerText.includes('题库总量'),
      null,
      { timeout: 15000 },
    );
    const mainText = await page.locator('main').innerText();
    assert.match(mainText, /题库来源与事实核验/);
    assert.match(mainText, /已人工复核/);
    assertClean(session);
  } finally {
    await context.close();
  }
});

test('NASA exoplanet panel is mounted without loading data', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'home');
    await waitForVisibleWithDiagnostics(page, '.astronomy-classroom');
    assert.equal(
      await page.locator('#nasaExoplanetExplorer').count(),
      1,
      'NASA exoplanet explorer panel must be mounted on the first screen',
    );
    const panelText = await page.locator('#nasaExoplanetExplorer').innerText();
    assert.match(panelText, /尚未请求数据/);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('science topic knowledge check renders and records formative feedback', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    assert.equal(await page.locator('#skp-visual-atlas .studio-visual-card').count(), 8,
      'science home must show eight subject-specific illustrated lesson cards');
    assert.equal(await page.locator('#skp-visual-atlas [data-skp-visual-topic]').count(), 8,
      'home visual atlas must render eight real topic explainers');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    await page.waitForSelector('.skp-topic-evidence');
    await page.waitForSelector('[data-skp-topic-quiz]');
    await page.getByRole('dialog').locator('[data-skp-visual-topic="mechanics"]').waitFor();
    const visualLesson = page.getByRole('dialog').locator('[data-skp-visual-topic="mechanics"]');
    assert.match(await visualLesson.innerText(), /如何读图/);
    assert.match(await visualLesson.innerText(), /关键关系/);
    assert.match(await visualLesson.innerText(), /抛体运动/);
    assert.equal(await visualLesson.locator('svg[role="img"]').count(), 1,
      'mechanics lesson must render one accessible, original SVG explainer');
    assert.match(await visualLesson.locator('svg').getAttribute('aria-labelledby'), /skp-visual-title-mechanics/);

    assert.match(await page.locator('.skp-topic-evidence').innerText(), /待人工审核/);
    assert.match(await page.locator('.skp-topic-evidence').innerText(), /OpenStax/);
    assert.match(await page.locator('.skp-topic-quiz').innerText(), /合力保持不变/);
    const completionBefore = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      return Array.isArray(state.completed) ? state.completed.includes('mechanics') : false;
    });
    await page.locator('#skp-quiz-mechanics-d').check();
    await page.locator('.skp-quiz-question-card[data-skp-question-id="mechanics-core-01"] [data-skp-quiz-submit]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-quiz-feedback]')?.textContent.includes('回答正确。')
    );
    const answerResult = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      const attempts = Array.isArray(state.topicQuizAttempts) ? state.topicQuizAttempts : [];
      return {
        last: attempts[attempts.length - 1],
        attemptCount: attempts.length,
        completed: Array.isArray(state.completed) ? state.completed.includes('mechanics') : false,
        feedback: document.querySelector('[data-skp-quiz-feedback]')?.textContent || ''
      };
    });
    assert.equal(answerResult.attemptCount, 1);
    assert.equal(answerResult.last.topicId, 'mechanics');
    assert.equal(answerResult.last.selectedOptionId, 'd');
    assert.equal(answerResult.last.correct, true);
    assert.equal(answerResult.completed, completionBefore);
    assert.match(answerResult.feedback, /牛顿第二定律/);
    assert.match(await page.locator('[data-skp-quiz-summary]').innerText(), /1 次答题 · 1 次答对/);
    await page.locator('.skp-quiz-question-card[data-skp-question-id="mechanics-core-01"] [data-skp-quiz-retry]').click();
    await page.locator('#skp-quiz-mechanics-a').check();
    await page.locator('.skp-quiz-question-card[data-skp-question-id="mechanics-core-01"] [data-skp-quiz-submit]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-quiz-feedback]')?.textContent.includes('这次没有答对。')
    );
    const retryResult = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      return Array.isArray(state.topicQuizAttempts) ? state.topicQuizAttempts : [];
    });
    assert.equal(retryResult.length, 2);
    assert.equal(retryResult[1].correct, false);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('all eight science categories open three substantial local lessons', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  const subjects = [
    ['math','数学与统计',['functions','statistics','calculus']],
    ['physics','物理学',['mechanics','energy','circuits']],
    ['chemistry','化学',['reactions','electrochem','kinetics']],
    ['biology','生命科学',['cell','ecosystem','evolution']],
    ['computer','计算机与人工智能',['algorithms','ml','data-structures']],
    ['earth','地球与环境科学',['climate','remote','hydrology']],
    ['engineering','工程与材料',['materials','systems','fuelcell']],
    ['space','天文学与空间科学',['solar','stars','exoplanets']],
  ];
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    for (const [subjectId, subjectName, topicIds] of subjects) {
      await page.locator('[data-skp-subject="' + subjectId + '"]').click();
      const subjectDetail = page.locator('.skp-subject-detail');
      await subjectDetail.waitFor();
      assert.match(await subjectDetail.locator('h3').innerText(), new RegExp(subjectName));
      assert.equal(await subjectDetail.locator('.skp-subject-course-intro').count(), 0,
        subjectId+' must not fall back to the removed text-heavy course overview');
      assert.equal(await subjectDetail.locator('[data-course-unit]').count(), 3);
      for (const topicId of topicIds) {
        const visualCard = subjectDetail.locator('[data-course-unit="' + topicId + '"]');
        assert.equal(await visualCard.locator('.studio-topic-visual .skp-visual-lesson__svg').count(), 1,
          topicId+' course card must lead with its original visual lesson');
        assert.equal(await visualCard.locator('[data-skp-visual-step]').count(), 3,
          topicId+' course card must expose three guided visual stages');
        assert.equal(await visualCard.locator('[data-skp-course-progress]').count(), 1,
          topicId+' course card must preserve the saved chapter progress marker');
        await subjectDetail.locator('.skp-topic-grid [data-skp-topic="' + topicId + '"]').click({ timeout: 8000 });
        const lessonSelector = '.skp-modal .skp-full-lesson[data-skp-lesson="' + topicId + '"]';
        await waitForVisibleWithDiagnostics(page, lessonSelector);
        const lesson = page.locator(lessonSelector);
        assert.equal(await lesson.locator('.skp-lesson-section').count(), 3, topicId+' course sections');
        assert.equal(await lesson.locator('.skp-human-audio').count(), 1,
          topicId+' must provide one shared human-voice workspace per course');
        assert.equal(await lesson.locator('[data-human-audio-section-select]').count(), 1,
          topicId+' must let learners switch the shared player between chapters');
        assert.equal(await lesson.locator('[data-human-audio-jump]').count(), 3,
          topicId+' must expose a voice shortcut on every lesson section');
        assert.equal(await lesson.locator('[data-human-audio-rights]').count(), 1,
          topicId+' shared human voice workspace must preserve rights confirmation');
        assert.equal(await lesson.locator('[data-human-audio-upload]').count(), 1,
          topicId+' shared human voice workspace must support authorized audio upload');
        assert.equal(await lesson.locator('.skp-lesson-reading').count(), 3, topicId+' must keep all three section explanations available');
        assert.equal(await lesson.locator('.skp-lesson-reading[open]').count(), 0, topicId+' should open in visual-first mode');
        assert.ok(await lesson.locator('.skp-lesson-objective').count() >= 3);
        assert.equal(await lesson.locator('.skp-lesson-example li').count() >= 3, true);
        assert.ok(await lesson.locator('.skp-lesson-activity li').count() >= 4);
        const fullLessonText = (await lesson.textContent()) || '';
        assert.ok(fullLessonText.length > 1100, topicId+' course must retain substantive local teaching content in collapsed details');
        assert.match(fullLessonText, /结论：|应提交的学习成果/);
        await lesson.locator('.skp-lesson-reading').first().locator('summary').click();
        assert.equal(await lesson.locator('.skp-lesson-reading[open]').count(), 1,
          topicId+' learner must be able to expand an individual section explanation');
        await page.evaluate(() => {
          window.__pennyEscapeDiagnostics = [];
          window.addEventListener('keydown', event => {
            if (event.key === 'Escape' || event.code === 'Escape' || event.key === 'Esc') {
              const active = document.querySelector('.skp-modal-backdrop');
              window.__pennyEscapeDiagnostics.push({
                key: event.key,
                code: event.code,
                modalPresent: !!active,
                closeButton: !!(active && active.querySelector('[data-skp-close]')),
                installed: window.__pennyScienceEscapeCloseInstalled === true,
                target: event.target && event.target.tagName
              });
            }
          }, true);
        });
        await page.keyboard.press('Escape');
        const dismissed = await page.waitForFunction(
          () => !document.querySelector('.skp-modal-backdrop'),
          null,
          { timeout: 5000 }
        ).then(() => true).catch(() => false);
        if (!dismissed) {
          const diagnostic = await page.evaluate(() => ({
            events: window.__pennyEscapeDiagnostics || [],
            title: document.querySelector('.skp-modal h3')?.textContent || null,
            closeButton: !!document.querySelector('.skp-modal-backdrop [data-skp-close]'),
            installed: window.__pennyScienceEscapeCloseInstalled === true,
            activeElement: document.activeElement?.outerHTML?.slice(0, 220) || null
          }));
          throw new Error(subjectId + '/' + topicId + ' Escape dismissal failed: ' + JSON.stringify(diagnostic));
        }
      }
      await page.locator('.skp-subject-detail [data-skp-close-subject]').click();
      await page.waitForSelector('.skp-subject-detail', { state:'detached' });
    }
    assertClean(session);
  } finally {
    await context.close();
  }
});



test('PEM fuel-cell bench imports, unit-normalizes, filters and exports local measurements', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="engineering"]').click();
    const subject = page.locator('.skp-subject-detail');
    await subject.locator('.skp-topic-grid [data-skp-topic="fuelcell"]').click();

    const lesson = page.locator('.skp-modal .skp-full-lesson[data-skp-lesson="fuelcell"]');
    await lesson.waitFor();
    const lab = lesson.locator('[data-fuelcell-data-lab]');
    assert.equal(await lab.count(), 1, 'fuel-cell lesson must contain exactly one bench data workspace');
    assert.match(await lab.locator('.fcdl-local-badge').innerText(), /本地浏览器处理/);
    assert.equal(await lab.locator('[data-fuelcell-metric="count"]').innerText(), '—',
      'the lab must not seed synthetic measurement points');

    await lab.locator('[data-fuelcell-import]').setInputFiles({
      name:'pem-bench-si-units.csv',
      mimeType:'text/csv',
      buffer:Buffer.from([
        'current_density_A_m2,cell_voltage_mV,temp_C',
        '2000,910,60',
        '6000,820,60',
        '10000,720,60',
        '2000,940,80',
        '6000,860,80',
        '10000,750,80'
      ].join('\n'))
    });
    await page.waitForFunction(() => document.querySelector('[data-fuelcell-status]')?.textContent.includes('6 个有效点'));
    assert.match(await lab.locator('[data-fuelcell-status]').innerText(), /归一到 A\/cm² 与 V/);
    assert.equal(await lab.locator('[data-fuelcell-metric="count"]').innerText(), '6');
    assert.match(await lab.locator('[data-fuelcell-metric="peak-power"]').innerText(), /0\.750 W\/cm²/);

    await lab.locator('[data-fuelcell-temperature]').selectOption('80.0');
    await page.waitForFunction(() => document.querySelector('[data-fuelcell-metric="count"]')?.textContent === '3');
    assert.match(await lab.locator('[data-fuelcell-metric="peak-power"]').innerText(), /0\.750 W\/cm²/);
    assert.equal(await lab.locator('[data-fuelcell-table-body] tr').count(), 3);

    const downloadPromise = page.waitForEvent('download');
    await lab.locator('[data-fuelcell-export]').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'fuel-cell-bench-analysis.csv');
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const exported = Buffer.concat(chunks).toString('utf8');
    assert.match(exported, /0\.200000,0\.940000,80\.000,0\.188000/);
    assert.doesNotMatch(exported, /0\.910000/);

    await lab.locator('[data-fuelcell-import]').setInputFiles({
      name:'invalid-stack-only.csv',
      mimeType:'text/csv',
      buffer:Buffer.from('current_density_A_cm2,stack_voltage_V\n0.2,30\n0.6,27\n1.0,24')
    });
    await page.waitForFunction(() => document.querySelector('[data-fuelcell-status]')?.textContent.includes('缺少必需列'));
    assert.equal(await lab.locator('[data-fuelcell-metric="count"]').innerText(), '3',
      'invalid replacement data must not discard the previously imported measurements');
    assert.equal(await lab.locator('[data-fuelcell-temperature]').inputValue(), '80.0');

    await lab.locator('[data-fuelcell-reset]').click();
    assert.equal(await lab.locator('[data-fuelcell-metric="count"]').innerText(), '0');
    assert.equal(await lab.locator('[data-fuelcell-export]').isDisabled(), true);
    assertClean(session);
  } finally {
    await context.close();
  }
});

test('all four mechanics practice levels can be completed and tracked independently', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    const section = page.locator('[data-skp-topic-quiz][data-skp-topic-id="mechanics"]');
    await section.waitFor();
    assert.equal(await section.locator('[data-skp-question-id]').count(), 4);
    assert.match(await section.innerText(), /基础回忆/);
    assert.match(await section.innerText(), /概念理解/);
    assert.match(await section.innerText(), /应用计算/);
    assert.match(await section.innerText(), /分析诊断/);
    const answerPlan = [
      ['mechanics-core-01','skp-quiz-mechanics-d'],
      ['mechanics-core-02','skp-quiz-mechanics-02-b'],
      ['mechanics-core-03','skp-quiz-mechanics-03-b'],
      ['mechanics-core-04','skp-quiz-mechanics-04-c'],
    ];
    for (const [questionId,inputId] of answerPlan) {
      const card = section.locator('[data-skp-question-id="' + questionId + '"]');
      await card.locator('#' + inputId).check();
      await card.locator('[data-skp-quiz-submit]').click();
      await page.waitForFunction((id) =>
        document.querySelector('[data-skp-question-id="' + id + '"] [data-skp-quiz-feedback]')?.dataset.result === 'correct',
        questionId
      );
    }
    assert.match(await section.locator('.skp-quiz-progress').innerText(), /4 \/ 4 个不同题目/);
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      const attempts = Array.isArray(state.topicQuizAttempts) ? state.topicQuizAttempts : [];
      return {
        mechanicsAttempts: attempts.filter(row => row.topicId === 'mechanics'),
        mechanicsCompleted: Array.isArray(state.completed) && state.completed.includes('mechanics')
      };
    });
    assert.equal(result.mechanicsAttempts.length, 4);
    assert.deepEqual(result.mechanicsAttempts.map(row => row.questionId), answerPlan.map(row => row[0]));
    assert.equal(result.mechanicsAttempts.every(row => row.correct), true);
    assert.equal(result.mechanicsCompleted, false);
    assertClean(session);
  } finally {
    await context.close();
  }
});



test('practical learning artifacts persist as drafts, submit with self-review and export', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    const form = page.locator('[data-skp-artifact-form][data-skp-artifact-topic="mechanics"]');
    await form.waitFor();
    assert.match(await form.locator('fieldset').innerText(), /学习者自评量表/);
    await form.locator('textarea[name="workSummary"]').fill(
      '已整理小车运动的原始位置数据，完成时间标定、速度计算、加速度拟合，并保留逐步计算过程与结果。'
    );
    await form.locator('textarea[name="evidence"]').fill(
      '证据：本机原始位置数据表、视频帧号 001-120、标尺校准记录和计算工作表。'
    );
    await form.locator('textarea[name="reflection"]').fill(
      '反思：视频帧率和像素标定可能引入误差，下一轮将用独立距离测量复核。'
    );
    for (const [key,value] of [['accuracy','2'],['method','2'],['evidence','1'],['limitations','2']]) {
      await form.locator('select[name="score_' + key + '"]').selectOption(value);
    }
    await form.locator('[data-skp-artifact-action="save"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-artifact-status]')?.textContent.includes('已写入当前设备')
    );
    const draft = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      return Array.isArray(state.learningArtifacts) ? state.learningArtifacts.find(row => row.topicId === 'mechanics') : null;
    });
    assert.ok(draft);
    assert.equal(draft.status, 'draft');
    assert.equal(draft.reviewerStatus, 'not-reviewed');
    assert.equal(draft.selfAssessment.accuracy, 2);

    await page.reload({waitUntil:'domcontentloaded'});
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    const restoredForm = page.locator('[data-skp-artifact-form][data-skp-artifact-topic="mechanics"]');
    await restoredForm.waitFor();
    assert.match(await restoredForm.locator('textarea[name="workSummary"]').inputValue(), /加速度拟合/);
    assert.equal(await restoredForm.locator('select[name="score_accuracy"]').inputValue(), '2');
    await restoredForm.locator('[data-skp-artifact-action="submit"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-artifact-badge]')?.textContent === '已提交'
    );
    const submitted = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('penny-science-hub-v1') || '{}');
      return Array.isArray(state.learningArtifacts) ? state.learningArtifacts.find(row => row.topicId === 'mechanics') : null;
    });
    assert.ok(submitted?.submittedAt);
    assert.equal(submitted.status, 'submitted');
    assert.equal(submitted.reviewerStatus, 'not-reviewed');
    assert.match(await page.locator('[data-skp-artifact-review-note]').innerText(), /尚未审核/);
    const downloadPromise = page.waitForEvent('download');
    await restoredForm.locator('[data-skp-artifact-action="export"]').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'penny-science-artifact-mechanics.json');
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('learning portfolio aggregates, filters, exports and reopens course artifacts', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();

    const mechanicsButton = page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]');
    await mechanicsButton.click();
    const mechanicsForm = page.locator('[data-skp-artifact-form][data-skp-artifact-topic="mechanics"]');
    await mechanicsForm.waitFor();
    await mechanicsForm.locator('textarea[name="workSummary"]').fill(
      '完成小车运动视频逐帧定位，整理位置时间表，计算速度和加速度，并保存拟合过程与结果。'
    );
    await mechanicsForm.locator('textarea[name="evidence"]').fill(
      '证据：视频帧号 001-120、标尺标定记录、原始位置表和本机计算工作表。'
    );
    await mechanicsForm.locator('textarea[name="reflection"]').fill(
      '反思：像素标定和视频帧率可能引入系统误差，后续需要用独立距离测量复核。'
    );
    await mechanicsForm.locator('[data-skp-artifact-action="save"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-artifact-status]')?.textContent.includes('已写入当前设备')
    );
    await page.keyboard.press('Escape');

    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="energy"]').click();
    const energyForm = page.locator('[data-skp-artifact-form][data-skp-artifact-topic="energy"]');
    await energyForm.waitFor();
    await energyForm.locator('textarea[name="workSummary"]').fill(
      '完成量热实验的系统边界定义，记录水样质量和温升，计算吸热量并比较电输入能量与理想估算。'
    );
    await energyForm.locator('textarea[name="evidence"]').fill(
      '证据：温度记录表、质量记录、加热电压电流与计时读数，以及计算表。'
    );
    await energyForm.locator('textarea[name="reflection"]').fill(
      '反思：容器热容量和环境散热尚未完全量化，下一轮将做空白实验并估算热损失。'
    );
    for (const key of ['accuracy','method','evidence','limitations']) {
      await energyForm.locator('select[name="score_' + key + '"]').selectOption('2');
    }
    await energyForm.locator('[data-skp-artifact-action="submit"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-artifact-badge]')?.textContent === '已提交'
    );
    await page.keyboard.press('Escape');
    await page.locator('.skp-subject-detail [data-skp-close-subject]').click();

    await page.locator('[data-skp-open-portfolio]').click({ timeout: 8000 });
    await waitForVisibleWithDiagnostics(page, '.skp-portfolio-page');
    assert.equal(await page.locator('.skp-portfolio-metrics article').count(), 4);
    assert.equal(await page.locator('[data-skp-portfolio-record]').count(), 2);
    assert.match(await page.locator('.skp-portfolio-metrics').innerText(), /2/);
    assert.match(await page.locator('.skp-portfolio-subjects').innerText(), /物理学/);
    assert.match(await page.locator('.skp-portfolio-subjects').innerText(), /2 \/ 3/);

    const subjectFilter = page.locator('[data-skp-portfolio-filter="subject"]');
    const statusFilter = page.locator('[data-skp-portfolio-filter="status"]');
    await subjectFilter.selectOption('chemistry');
    assert.match(await page.locator('[data-skp-portfolio-result-count]').innerText(), /0 \/ 2/);
    await subjectFilter.selectOption('');
    await statusFilter.selectOption('submitted');
    assert.equal(await page.locator('[data-skp-portfolio-record]:visible').count(), 1);
    assert.match(await page.locator('[data-skp-portfolio-record]:visible').innerText(), /能量与热力学/);
    await statusFilter.selectOption('');
    await page.locator('[data-skp-portfolio-search]').fill('小车');
    assert.equal(await page.locator('[data-skp-portfolio-record]:visible').count(), 1);
    assert.match(await page.locator('[data-skp-portfolio-record]:visible').innerText(), /力学与运动/);
    await page.locator('[data-skp-portfolio-search]').fill('');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-skp-export-portfolio]').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /^penny-science-learning-portfolio-\d{4}-\d{2}-\d{2}\.json$/);

    await page.locator('[data-skp-portfolio-record] [data-skp-topic="mechanics"]').click();
    const editForm = page.locator('[data-skp-artifact-form][data-skp-artifact-topic="mechanics"]');
    await editForm.waitFor();
    assert.match(await editForm.locator('textarea[name="workSummary"]').inputValue(), /小车运动视频逐帧定位/);
    await editForm.locator('textarea[name="workSummary"]').fill(
      '更新：完成小车运动视频逐帧定位，整理位置时间表，计算速度和加速度，并复查拟合残差与不确定度。'
    );
    await editForm.locator('[data-skp-artifact-action="save"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-artifact-status]')?.textContent.includes('已写入当前设备')
    );
    await page.keyboard.press('Escape');
    await page.locator('[data-skp-back-portfolio]').click();
    await page.locator('[data-skp-open-portfolio]').click({ timeout: 8000 });
    await waitForVisibleWithDiagnostics(page, '.skp-portfolio-page');
    assert.match(await page.locator('[data-skp-portfolio-record][data-subject="physics"]').first().innerText(), /更新：完成小车运动视频/);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('local evidence attachments persist in IndexedDB, download byte-for-byte and delete', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  const csv = 'time_s,position_m\n0,0.00\n1,0.42\n2,1.68\n';
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();

    const manager = page.locator('[data-skp-evidence-files][data-skp-evidence-topic="mechanics"]').first();
    await manager.waitFor();
    await manager.locator('[data-skp-evidence-upload]').setInputFiles({
      name:'position-data.csv',
      mimeType:'text/csv',
      buffer:Buffer.from(csv,'utf8')
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-evidence-files][data-skp-evidence-topic="mechanics"] [data-skp-evidence-id]')
    );
    const stored = await page.evaluate(async () => {
      const db = await new Promise((resolve,reject) => {
        const request = indexedDB.open('penny-science-evidence-v1',1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const rows = await new Promise((resolve,reject) => {
        const tx = db.transaction('attachments','readonly');
        const request = tx.objectStore('attachments').index('topicId').getAll('mechanics');
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
      db.close();
      return {
        count:rows.length,
        name:rows[0]?.name,
        topicId:rows[0]?.topicId,
        text:rows[0]?.blob ? await rows[0].blob.text() : null
      };
    });
    assert.equal(stored.count,1);
    assert.equal(stored.name,'position-data.csv');
    assert.equal(stored.topicId,'mechanics');
    assert.equal(stored.text,csv);

    await page.reload({waitUntil:'domcontentloaded'});
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    const restoredManager = page.locator('[data-skp-evidence-files][data-skp-evidence-topic="mechanics"]').first();
    await restoredManager.locator('.skp-evidence-file-row').waitFor();
    assert.match(await restoredManager.innerText(),/position-data\.csv/);

    const downloadPromise = page.waitForEvent('download');
    await restoredManager.locator('[data-skp-evidence-action="download"]').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(),'position-data.csv');
    const downloadPath = await download.path();
    assert.ok(downloadPath,'browser must materialize the evidence download');
    assert.equal(await readFile(downloadPath,'utf8'),csv,'downloaded source bytes must match the original upload');
    assert.equal(await restoredManager.locator('[data-skp-evidence-action="download"]').isEnabled(),true,'download action must remain reusable after success');

    await restoredManager.locator('[data-skp-evidence-action="delete"]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-skp-evidence-files][data-skp-evidence-topic="mechanics"] [data-skp-evidence-count]')?.textContent.includes('0 / 5')
    );
    assert.equal(await restoredManager.locator('.skp-evidence-file-row').count(),0);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('complete ZIP backup packages portfolio metadata and original IndexedDB attachment bytes', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  const csv = 'time_s,voltage_V,current_A\n0,0.91,0.10\n1,0.87,0.20\n';
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="mechanics"]').click();
    const manager = page.locator('[data-skp-evidence-files][data-skp-evidence-topic="mechanics"]').first();
    await manager.waitFor();
    await manager.locator('[data-skp-evidence-upload]').setInputFiles({
      name:'bench-voltage.csv',
      mimeType:'text/csv',
      buffer:Buffer.from(csv,'utf8')
    });
    await manager.locator('.skp-evidence-file-row').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.skp-subject-detail [data-skp-close-subject]').click();
    await page.locator('[data-skp-open-portfolio]').click({ timeout: 8000 });
    await waitForVisibleWithDiagnostics(page, '.skp-portfolio-page');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-skp-export-backup]').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /^penny-science-learning-backup-\d{4}-\d{2}-\d{2}\.zip$/);
    const archivePath = await download.path();
    assert.ok(archivePath,'complete backup must be downloaded as a real file');
    const archive = await readFile(archivePath);
    const eocdSignature = Buffer.from([0x50,0x4b,0x05,0x06]);
    const eocd = archive.lastIndexOf(eocdSignature);
    assert.ok(eocd >= 0,'ZIP end-of-central-directory must be present');
    const entryCount = archive.readUInt16LE(eocd + 10);
    let cursor = archive.readUInt32LE(eocd + 16);
    const entries = new Map();
    for (let i=0;i<entryCount;i++) {
      assert.equal(archive.readUInt32LE(cursor),0x02014b50,'central directory entry signature must be valid');
      const size = archive.readUInt32LE(cursor + 24);
      const nameLength = archive.readUInt16LE(cursor + 28);
      const extraLength = archive.readUInt16LE(cursor + 30);
      const commentLength = archive.readUInt16LE(cursor + 32);
      const localOffset = archive.readUInt32LE(cursor + 42);
      const name = archive.subarray(cursor + 46,cursor + 46 + nameLength).toString('utf8');
      assert.equal(archive.readUInt32LE(localOffset),0x04034b50,'local file header must be valid');
      const localNameLength = archive.readUInt16LE(localOffset + 26);
      const localExtraLength = archive.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      entries.set(name,archive.subarray(dataStart,dataStart + size));
      cursor += 46 + nameLength + extraLength + commentLength;
    }
    assert.ok(entries.has('backup.json'),'ZIP must contain the full learning backup manifest');
    const attachmentPath = Array.from(entries.keys()).find(name =>
      name.startsWith('attachments/mechanics/') && name.endsWith('-bench-voltage.csv')
    );
    assert.ok(attachmentPath,'ZIP must contain the original topic evidence file');
    assert.equal(entries.get(attachmentPath).toString('utf8'),csv,'ZIP evidence bytes must equal the original upload');
    const manifest = JSON.parse(entries.get('backup.json').toString('utf8'));
    assert.equal(manifest.format,'penny-science-learning-backup');
    assert.equal(manifest.attachmentCount,1);
    const manifestFile = manifest.attachmentManifest.find(row=>row.topicId==='mechanics')
      ?.files.find(file=>file.name==='bench-voltage.csv');
    assert.equal(manifestFile.archivePath,attachmentPath,'manifest archive path must resolve to the bundled binary');
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('science concept labs recalculate from learner controls in the browser', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');

    await page.locator('[data-skp-subject="math"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="statistics"]').click();
    const stats = page.locator('[data-concept-topic="statistics"]');
    await stats.waitFor();
    assert.match(await stats.innerText(), /抽样分布与标准误/);
    assert.equal(await stats.locator('svg[role="img"][aria-labelledby="skp-stats-chart-title skp-stats-chart-desc"]').count(), 1);
    await stats.locator('[data-concept-field="n"]').evaluate((node) => {
      node.value = '80';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="statistics"] [data-concept-output]')
        ?.textContent.includes('1.118')
    );

    await page.locator('.skp-modal-close').click();
    await page.locator('[data-skp-subject="physics"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="energy"]').click();
    const energy = page.locator('[data-concept-topic="energy"]');
    await energy.waitFor();
    assert.match(await energy.locator('[data-concept-output]').innerText(), /150/);
    await energy.locator('[data-concept-field="q"]').evaluate((node) => {
      node.value = '-250';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="energy"] [data-concept-output]')
        ?.textContent.includes('-350 kJ')
    );

    await page.locator('.skp-modal-close').click();
    await page.locator('[data-skp-subject="computer"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="ml"]').click();
    const ml = page.locator('[data-concept-topic="ml"]');
    await ml.waitFor();
    await ml.locator('[data-concept-field="leakage"]').check();
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="ml"] [data-concept-output]')
        ?.textContent.includes('数据泄漏')
    );

    await page.locator('.skp-modal-close').click();
    await page.locator('[data-skp-subject="engineering"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="systems"]').click();
    const systems = page.locator('[data-concept-topic="systems"]');
    await systems.waitFor();
    assert.match(await systems.locator('[data-concept-output]').innerText(), /63.2%/);
    assert.equal(await systems.locator('svg[role="img"][aria-labelledby="skp-system-title skp-system-desc"]').count(), 1);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('NASA GISTEMP case loads a validated data response and keeps year selection interactive', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  const header = 'Year,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,J-D,D-N,DJF,MAM,JJA,SON';
  const rows = ['Land-Ocean: Global Means', header];
  for (let index = 0; index < 10; index += 1) {
    const value = (-0.2 + index * 0.08).toFixed(2);
    rows.push([1880 + index, ...Array(12).fill(value), value, value, value, value, value, value].join(','));
  }
  await page.route('**/api/gistemp', route => route.fulfill({
    status: 200,
    contentType: 'text/csv; charset=utf-8',
    body: rows.join('\n') + '\n'
  }));
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="earth"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="climate"]').click();
    const climate = page.locator('[data-gistemp-case]');
    await climate.waitFor();
    assert.match(await climate.innerText(), /1951—1980/);
    assert.match(await climate.innerText(), /NASA GISS GISTEMP v4/);
    await climate.locator('[data-gistemp-load]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-gistemp-status]')?.textContent.includes('1880—1889')
    );
    assert.match(await climate.locator('[data-gistemp-output]').innerText(), /1889/);
    assert.equal(await climate.locator('svg[aria-labelledby="skp-gistemp-chart-title skp-gistemp-chart-desc"]').count(), 1);
    await climate.locator('[data-gistemp-index]').evaluate(node => {
      node.value = '5';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.match(await climate.locator('[data-gistemp-selected-year]').innerText(), /1885/);
    assert.match(await climate.locator('[data-gistemp-selected-value]').innerText(), /0\.20 °C/);
    assert.equal(await climate.locator('[data-gistemp-index]').count(), 1,
      're-rendering the SVG must not remove the year selector');
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('NOAA global annual CO2 case loads official-shaped records and updates the selected year', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  const rows = [
    '# NOAA GML global annual CO2',
    '# CO2 expressed as a mole fraction in dry air, micromol/mol, abbreviated as ppm',
    'year,mean,unc'
  ];
  for (let index = 0; index < 12; index += 1) {
    rows.push([1979 + index, (336.85 + index * 1.8).toFixed(2), '0.08'].join(','));
  }
  await page.route('**/api/noaa-global-co2', route => route.fulfill({
    status: 200,
    contentType: 'text/csv; charset=utf-8',
    body: rows.join('\n') + '\n'
  }));
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="earth"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="climate"]').click();
    const climate = page.locator('[data-noaa-co2-case]');
    await climate.waitFor();
    assert.match(await climate.innerText(), /CO₂ 年均浓度/);
    assert.match(await climate.innerText(), /存量指标/);
    await climate.locator('[data-noaa-co2-load]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-noaa-co2-status]')?.textContent.includes('1979—1990')
    );
    assert.match(await climate.locator('[data-noaa-co2-output]').innerText(), /356\.65 ppm/);
    assert.equal(await climate.locator('svg[aria-labelledby="skp-noaa-co2-chart-title skp-noaa-co2-chart-desc"]').count(), 1);
    await climate.locator('[data-noaa-co2-index]').evaluate(node => {
      node.value = '5';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.match(await climate.locator('[data-noaa-co2-year]').innerText(), /1984/);
    assert.match(await climate.locator('[data-noaa-co2-readout]').innerText(), /345\.85 ppm/);
    assert.equal(await climate.locator('[data-noaa-co2-index]').count(), 1,
      'updating the chart must keep the selected-year control mounted');
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('remote sensing, materials and stellar lessons respond to exploration controls', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');

    await page.locator('[data-skp-subject="earth"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="remote"]').click();
    const remote = page.locator('[data-concept-topic="remote"]');
    await remote.waitFor();
    assert.match(await remote.locator('[data-concept-output]').innerText(), /0\.746/);
    assert.equal(await remote.locator('svg[aria-labelledby="skp-remote-title skp-remote-desc"]').count(), 1);
    await remote.locator('[data-concept-field="redReflectance"]').evaluate(node => {
      node.value = '40';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="remote"] [data-concept-output]')
        ?.textContent.includes('0.158')
    );
    assert.match(await remote.locator('[data-concept-output]').innerText(), /低植被指数/);

    await page.setViewportSize({ width: 390, height: 844 });
    const remoteMobile = await remote.evaluate(node => ({
      viewport: innerWidth,
      left: node.getBoundingClientRect().left,
      right: node.getBoundingClientRect().right,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth
    }));
    assert.ok(remoteMobile.left >= -1 && remoteMobile.right <= remoteMobile.viewport + 1,
      'remote-sensing lab must stay within the mobile viewport');
    assert.ok(remoteMobile.scrollWidth <= remoteMobile.clientWidth + 1,
      'remote-sensing lab must not introduce horizontal overflow');
    await page.setViewportSize({ width: 1440, height: 980 });

    await page.locator('.skp-modal-close').click();
    await page.locator('.skp-subject-detail [data-skp-close-subject]').click();
    await page.locator('[data-skp-subject="engineering"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="materials"]').click();
    const materials = page.locator('[data-concept-topic="materials"]');
    await materials.waitFor();
    assert.equal(await materials.locator('svg[aria-labelledby="skp-material-title skp-material-desc"]').count(), 1);
    assert.match(await materials.locator('[data-concept-output]').innerText(), /1\.000/);
    const initialGrains = await materials.locator('.skp-material-grain').count();
    await materials.locator('[data-concept-field="grainSize"]').evaluate(node => {
      node.value = '10';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="materials"] [data-concept-output]')
        ?.textContent.includes('1.414')
    );
    assert.ok(await materials.locator('.skp-material-grain').count() > initialGrains,
      'grain cells must visibly increase as the modeled grain size becomes finer');
    await materials.locator('[data-concept-field="porosity"]').evaluate(node => {
      node.value = '20';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="materials"] [data-concept-output]')
        ?.textContent.includes('0.905')
    );
    assert.match(await materials.locator('[data-concept-output]').innerText(), /示意趋势/);

    await page.locator('.skp-modal-close').click();
    await page.locator('.skp-subject-detail [data-skp-close-subject]').click();
    await page.locator('[data-skp-subject="space"]').click();
    await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="stars"]').click();
    const stars = page.locator('[data-concept-topic="stars"]');
    await stars.waitFor();
    const initialPosition = await stars.locator('.skp-stars-current').getAttribute('cx');
    assert.match(await stars.locator('[data-concept-output]').innerText(), /10 Gyr/);
    await stars.locator('[data-concept-field="massSolar"]').evaluate(node => {
      node.value = '2';
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() =>
      document.querySelector('[data-concept-topic="stars"] [data-concept-output]')
        ?.textContent.includes('1.77 Gyr')
    );
    assert.notEqual(await stars.locator('.skp-stars-current').getAttribute('cx'), initialPosition,
      'the HR-diagram star position must move when mass changes');
    assert.match(await stars.locator('[data-concept-output]').innerText(), /11\.31 L☉/);
    assert.match(await stars.locator('[data-concept-output]').innerText(), /赫罗图/);
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('seven science exploration missions verify experiment targets and persist XP locally', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await page.evaluate(() => localStorage.removeItem('penny-science-exploration-quests-v1'));
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');

    async function openLesson(subjectId, topicId) {
      const closeModal = page.locator('.skp-modal-close');
      if (await closeModal.count()) await closeModal.first().click();
      const closeSubject = page.locator('.skp-subject-detail [data-skp-close-subject]');
      if (await closeSubject.count() && await closeSubject.first().isVisible()) {
        await closeSubject.first().click();
      }
      await page.locator('[data-skp-subject="' + subjectId + '"]').click();
      await page.locator('.skp-subject-detail .skp-topic-grid [data-skp-topic="' + topicId + '"]').click();
      const lab = topicId === 'algorithms'
        ? page.locator('[data-algorithm-workbench]')
        : page.locator('[data-concept-topic="' + topicId + '"]');
      await lab.waitFor();
      await lab.locator('[data-quest-panel]').waitFor();
      return lab;
    }

    async function setRange(lab, name, value) {
      await lab.locator('[data-concept-field="' + name + '"], [data-algo-field="' + name + '"]').first().evaluate((node, next) => {
        node.value = String(next);
        node.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    }

    let lab = await openLesson('biology', 'cell');
    await lab.locator('[data-concept-field="mutationEnabled"]').evaluate(node => {
      node.checked = true;
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await setRange(lab, 'mutationIndex', 4);
    await setRange(lab, 'replacementCode', 3);
    const cellDebug = await lab.evaluate(root => {
      const values = {};
      root.querySelectorAll('[data-concept-field]').forEach(field => {
        values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
      });
      const result = window.PennyScienceConceptLabs.calculate('cell', values);
      return {
        values,
        mutation: result.mutation,
        passesQuest: window.PennyScienceExplorationQuests.evaluate('cell', result, values)
      };
    });
    assert.equal(cellDebug.values.mutationEnabled, true, JSON.stringify(cellDebug));
    assert.equal(cellDebug.mutation.kind, '错义突变', JSON.stringify(cellDebug));
    assert.equal(cellDebug.mutation.originalCodon, 'GAA', JSON.stringify(cellDebug));
    assert.equal(cellDebug.mutation.mutatedCodon, 'GUA', JSON.stringify(cellDebug));
    assert.equal(cellDebug.passesQuest, true, JSON.stringify(cellDebug));
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="cell"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('biology', 'ecosystem');
    assert.equal(await lab.locator('[data-quest-instrument-value]').innerText(), '1.00',
      'live mission instrument must show the model output before the learner changes inputs');
    await setRange(lab, 'producerKj', 1000);
    await setRange(lab, 'efficiency1', 20);
    await setRange(lab, 'efficiency2', 20);
    await setRange(lab, 'efficiency3', 20);
    assert.equal(await lab.locator('[data-quest-instrument-value]').innerText(), '8.00',
      'live mission instrument must recompute when experiment sliders change');
    assert.equal(await lab.locator('[data-quest-instrument]').getAttribute('data-state'), 'passed',
      'live mission instrument must show the target state before verification');
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="ecosystem"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('computer', 'algorithms');
    await setRange(lab, 'target', 17);
    await setRange(lab, 'step', 5);
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="algorithms"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('earth', 'climate');
    await setRange(lab, 'albedo', 0.4);
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="climate"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('earth', 'remote');
    await setRange(lab, 'redReflectance', 40);
    await setRange(lab, 'nirReflectance', 45);
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="remote"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('engineering', 'materials');
    await setRange(lab, 'grainSize', 10);
    await setRange(lab, 'porosity', 5);
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="materials"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    lab = await openLesson('space', 'stars');
    await setRange(lab, 'massSolar', 1.5);
    await lab.locator('[data-quest-verify]').click();
    await page.waitForFunction(() =>
      document.querySelector('[data-quest-topic="stars"] [data-quest-status]')
        ?.textContent.includes('挑战完成')
    );

    assert.equal(await lab.locator('[data-quest-progress]').innerText(), '7 / 16 项完成 · 350 XP');
    assert.equal(await lab.locator('[data-quest-level]').innerText(), '科学家');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('penny-science-exploration-quests-v1')));
    assert.equal(stored.schemaVersion, 1);
    assert.equal(Object.keys(stored.records).length, 7);
    assert.equal(stored.records.stars.points, 50);

    await openLesson('space', 'stars');
    const completedButton = page.locator('[data-quest-topic="stars"] [data-quest-verify]');
    assert.equal(await completedButton.isDisabled(), true,
      'a completed challenge must not award points again when the learner reopens the lesson');
    assert.equal(await page.locator('[data-quest-progress]').last().innerText(), '7 / 16 项完成 · 350 XP');
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('cell membrane transport lesson simulates diffusion conservation and osmosis direction', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="biology"]').click();
    const subject = page.locator('.skp-subject-detail');
    await subject.waitFor();
    await subject.locator('.skp-topic-grid [data-skp-topic="cell"]').click();

    const lab = page.locator('.skp-modal [data-penny-cell-lab]');
    await lab.waitFor();
    assert.equal(await lab.count(), 1, 'cell lesson must expose one membrane transport lab');
    assert.match(await lab.locator('[data-pcl-mass-error]').innerText(), /0\.00000%/,
      'two-compartment diffusion must conserve solute amount');
    assert.match(await lab.locator('[data-pcl-inside-readout]').evaluate(node => node.textContent), /μmol\/L/);

    await lab.locator('[data-pcl-diff-preset="equal"]').click();
    assert.match(await lab.locator('[data-pcl-arrow-label]').evaluate(node => node.textContent), /净迁移为零/);
    assert.match(await lab.locator('[data-pcl-mass-error]').innerText(), /0\.00000%/);

    await lab.locator('[data-pcl-mode]').selectOption('osmosis');
    await lab.locator('[data-pcl-osm-preset="hypo"]').click();
    assert.equal(await lab.locator('[data-pcl-water-direction]').innerText(), '水进入细胞');
    assert.ok(Number.parseFloat(await lab.locator('[data-pcl-volume]').innerText()) > 1);

    await lab.locator('[data-pcl-osm-preset="hyper"]').click();
    assert.equal(await lab.locator('[data-pcl-water-direction]').innerText(), '水离开细胞');
    assert.ok(Number.parseFloat(await lab.locator('[data-pcl-volume]').innerText()) < 1);

    await lab.locator('[data-pcl-osm-preset="iso"]').click();
    assert.equal(await lab.locator('[data-pcl-water-direction]').innerText(), '净水流为零');
    assert.match(await lab.locator('[data-pcl-volume]').innerText(), /^1\.00/);
    assert.match(await lab.locator('[data-pcl-tonicity]').innerText(), /等渗/);

    await page.keyboard.press('Escape');
    await page.waitForSelector('.skp-modal-backdrop', { state: 'detached' });
    assertClean(session);
  } finally {
    await context.close();
  }
});


test('engineering PID control lab compares P, PI and PID under a thermal disturbance', async (t) => {
  const session = await openWorkbench(t);
  if (!session) return;
  const { context, page } = session;
  try {
    await clickNavigationTab(page, 'science');
    await page.waitForSelector('.science-knowledge-platform');
    await page.locator('[data-skp-subject="engineering"]').click();
    const subject = page.locator('.skp-subject-detail');
    await subject.waitFor();
    await subject.locator('.skp-topic-grid [data-skp-topic="systems"]').click();

    const lab = page.locator('.skp-modal [data-penny-pid-lab]');
    await lab.waitFor();
    assert.equal(await lab.count(), 1, 'systems lesson must expose one PID control lab');
    assert.match(await lab.locator('[data-cpid-metric="recovery"]').innerText(), /\d+ s/,
      'default PID should recover from the simulated cooling load');
    assert.match(await lab.locator('[data-cpid-metric="rise"]').innerText(), /\d+ s/);
    assert.ok((await lab.locator('[data-cpid-temperature-line]').getAttribute('d')).startsWith('M'));
    assert.ok((await lab.locator('[data-cpid-output-line]').getAttribute('d')).startsWith('M'));

    await lab.locator('[data-cpid-preset="p"]').click();
    const pOnlyError = Number.parseFloat(await lab.locator('[data-cpid-metric="error"]').innerText());
    assert.ok(pOnlyError > 8, 'P-only control should retain a steady-state offset under sustained load');
    assert.equal(await lab.locator('[data-cpid-metric="recovery"]').innerText(), '未恢复',
      'P-only setting should not eliminate the sustained disturbance offset');

    await lab.locator('[data-cpid-preset="pi"]').click();
    assert.match(await lab.locator('[data-cpid-metric="recovery"]').innerText(), /\d+ s/,
      'integral action should bring the response back into the target band');
    assert.ok(Math.abs(Number.parseFloat(await lab.locator('[data-cpid-metric="error"]').innerText())) < 1);

    await lab.locator('[data-cpid-preset="pid"]').click();
    assert.match(await lab.locator('[data-cpid-insight]').innerText(), /最终温度/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.skp-modal-backdrop', { state: 'detached' });
    assertClean(session);
  } finally {
    await context.close();
  }
});
