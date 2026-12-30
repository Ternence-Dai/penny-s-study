'use strict';

const CACHE_NAME = 'penny-study-shell-v149';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icons/app-icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png',
  './assets/css/legacy-app.css',
  './assets/css/penny-identity-v1.css?v=20261221-identity-v1',
  './assets/css/science-light-tech-v1.css?v=20261218-light-tech-v1',
  './assets/css/science-learning-cockpit-v3.css?v=20261218-learning-cockpit-v3',
  './assets/css/science-inquiry-studio-v1.css?v=20261218-inquiry-studio-v1',
  './assets/css/penny-luminous-tech-v2.css?v=20261218-luminous-v2',
  './assets/css/penny-luminous-tech-v3.css?v=20261218-luminous-v4',
  './assets/css/penny-course-reader-v4.css?v=20261218-course-reader-v4',
  './assets/css/science-function-lab-v1.css?v=20261218-function-lab-v1',
  './assets/css/science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1',
  './assets/css/science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1',
  './assets/css/science-kinetics-lab-v1.css?v=20261218-kinetics-lab-v1',
  './assets/css/science-cell-membrane-lab-v1.css?v=20261218-cell-membrane-lab-v1',
  './assets/css/science-pid-control-lab-v1.css?v=20261218-pid-control-lab-v1',
  './assets/css/science-industrial-telemetry-lab-v1.css?v=20261229-telemetry-lab-v1',
  './assets/css/reference-platform-v4.css?v=20261022-reference-v8',
  './assets/css/nasa-exoplanet-explorer-v1.css?v=20261022-nasa-tap-v1',
  './assets/css/science-exoplanet-investigation-v1.css?v=20261218-exoplanet-investigation-v2',
  './assets/css/topic-mastery-map-v1.css?v=20261023-topic-map-v1',
  './assets/css/learning-workflow-v1.css?v=20261211-workflow-v1',
  './assets/css/science-knowledge-platform-v1.css?v=20261216-visual-first-v1',
  './assets/css/science-project-studio-v1.css?v=20261221-project-evidence-v2',
  './assets/css/science-knowledge-network-v1.css?v=20261217-knowledge-network-v1',
  './assets/css/science-immersive-studio-v2.css?v=20261217-immersive-studio-v2',
  './assets/css/science-visual-first-home-v2.css?v=20261217-visual-home-v2',
  './assets/css/unified-science-workspace-v1.css?v=20261217-unified-shell-v1',
  './assets/css/science-human-audio-v1.css?v=20261217-human-audio-v1',
  './assets/css/science-news-brief-v1.css?v=20261217-news-brief-v1',
  './assets/css/science-solar-system-3d-v1.css?v=20261217-solar-system-3d-v1',
  './assets/css/science-illustrated-lessons-v1.css?v=20261216-guided-visual-v1',
  './assets/css/science-motion-lab-v1.css?v=20261216-motion-lab-v1',
  './assets/css/science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1',
  './assets/css/science-concept-labs-v1.css?v=20261216-concept-labs-v1',
  './assets/css/science-ml-decision-lab-v1.css?v=20261218-ml-decision-lab-v1',
  './assets/css/science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1',
  './assets/css/science-expanded-concept-labs-v2.css?v=20261216-exploration-stations-v3',
  './assets/css/science-exploration-quests-v1.css?v=20261217-exploration-quests-v2',
  './assets/css/science-climate-case-v1.css?v=20261216-gistemp-case-v1',
  './assets/css/science-noaa-co2-case-v1.css?v=20261216-noaa-co2-v1',
  './assets/css/science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1',
  './assets/css/science-data-workbench-v1.css?v=20261215-data-workbench-v6',
  './assets/css/science-research-workbench-v1.css?v=20261218-federated-research-ui-v2',
  './assets/css/science-time-series-analysis-v1.css?v=20261217-time-series-lab-v1',
  './assets/css/science-observatory-visual-system-v1.css?v=20261217-observatory-visual-v1',
  './assets/css/science-course-cockpit-v1.css?v=20261221-mobile-subject-actions-v1',
  './assets/css/science-fuelcell-data-lab-v1.css?v=20261221-fuelcell-diagnostics-v1',
  './assets/css/product-system.css?v=20261019-v8',
  './assets/css/workspace-v5.css?v=20261019-v5',
  './assets/css/practice-session-v9.css?v=20261019-v9',
  './assets/css/study-command-center.css?v=20261022-learning-readiness-v1',
  './assets/css/reference-interface-v1.css?v=20261022-evidence-sources-v1',
  './assets/css/observatory-learning-console-v2.css?v=20261022-command-center-v6',
  './assets/css/astronomy-classroom-v3.css?v=20261022-classroom-v5-workspace-v1',
  './assets/css/readability-accessibility-v10.css?v=20261021-v10',
  './assets/css/science-workbench-layout-v3.css?v=20261217-workbench-v3',
  './assets/css/science-dynamic-visual-engine-v1.css?v=20261217-live-models-v1',
  './assets/css/science-visual-recall-v1.css?v=20261217-visual-recall-v2',
  './assets/css/science-learning-evidence-v1.css?v=20261217-learning-evidence-v1',
  './assets/css/science-investigation-notebook-v1.css?v=20261217-investigation-notebook-v1',
  './assets/js/question-bank.js',
  './assets/data/question-evidence.json?v=20261106-evidence-index-v5',
  './assets/js/question-grading.js',
  './assets/js/pwa-install-prompt.js',
  './assets/js/legacy-app.js?v=20261221-science-return-v1',
  './assets/js/astronomy-classroom-v3.js?v=20261221-strict-child-v1',
  './assets/js/reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1',
  './assets/js/nasa-exoplanet-explorer-v1.js?v=20261022-nasa-tap-v1',
  './assets/js/science-exoplanet-investigation-v1.js?v=20261218-exoplanet-investigation-v2',
  './assets/js/workspace-v5.js?v=20261019-v52',
  './src/domain/index.js?v=20261215-science-review-v1',
  './assets/js/science-domain-v1.js?v=20261217-learning-graph-v2',
  './assets/js/science-topic-evidence-v1.js?v=20261217-curriculum-evidence-v1',
  './assets/js/science-practice-bank-v1.js?v=20261217-curriculum-practice-v1',
  './assets/js/science-lesson-content-v1.js?v=20261230-content-revision-v3',
  './assets/js/science-visual-lessons-v1.js?v=20261217-curriculum-atlas-v1',
  './assets/js/science-dynamic-visual-engine-v1.js?v=20261217-live-models-v1',
  './assets/js/science-fuelcell-data-lab-v1.js?v=20261221-fuelcell-diagnostics-v1',
  './assets/js/science-lesson-progress-v1.js?v=20261230-progress-revision-v2',
  './assets/js/science-knowledge-network-v1.js?v=20261218-mobile-map-v2',
  './assets/js/science-learning-artifacts-v1.js?v=20261215-learning-artifacts-v1',
  './assets/js/science-evidence-files-v1.js?v=20261217-evidence-files-24-v1',
  './assets/js/science-zip-archive-v1.js?v=20261215-zip-archive-v1',
  './assets/js/science-motion-lab-v1.js?v=20261216-motion-lab-v1',
  './assets/js/science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1',
  './assets/js/science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1',
  './assets/js/science-concept-labs-v1.js?v=20261216-concept-labs-v1',
  './assets/js/science-ml-decision-lab-v1.js?v=20261218-ml-decision-lab-v1',
  './assets/js/science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1',
  './assets/js/science-expanded-concept-labs-v1.js?v=20261216-expanded-labs-v1',
  './assets/js/science-expanded-concept-labs-v2.js?v=20261216-exploration-stations-v3',
  './assets/js/science-exploration-quests-v1.js?v=20261217-exploration-quests-v4',
  './assets/js/science-climate-case-v1.js?v=20261216-gistemp-case-v1',
  './assets/js/science-noaa-co2-case-v1.js?v=20261216-noaa-co2-v1',
  './assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1',
  './assets/js/science-visual-recall-v1.js?v=20261217-visual-recall-v2',
  './assets/js/science-learning-evidence-v1.js?v=20261217-learning-evidence-v1',
  './assets/js/science-investigation-notebook-v1.js?v=20261217-investigation-notebook-v1',
  './assets/js/science-usgs-water-data-v1.js?v=20261217-usgs-regression-v1',
  './assets/js/science-function-lab-v1.js?v=20261218-function-lab-v1',
  './assets/js/science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1',
  './assets/js/science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1',
  './assets/js/science-kinetics-lab-v1.js?v=20261218-kinetics-lab-v1',
  './assets/js/science-cell-membrane-lab-v1.js?v=20261218-cell-membrane-lab-v1',
  './assets/js/science-pid-control-lab-v1.js?v=20261218-pid-control-lab-v1',
  './assets/js/science-source-atlas-v1.js?v=20261224-media-source-label-v1',
  './assets/css/science-source-atlas-v1.css?v=20261222-media-search-v1',
  './assets/js/science-research-federation-v1.js?v=20261218-federated-research-v1',
  './assets/js/science-inquiry-studio-v1.js?v=20261218-inquiry-studio-v1',
  './assets/js/science-project-studio-v1.js?v=20261221-project-evidence-recheck-v1',
  './assets/js/science-industrial-telemetry-lab-v1.js?v=20261230-telemetry-lab-v2',
  './assets/js/science-knowledge-platform-v1.js?v=20261230-model-toggle-telemetry-v1',
  './assets/js/science-studio-shell-v1.js?v=20261217-immersive-studio-v2',
  './assets/js/science-human-audio-v1.js?v=20261217-human-audio-v1',
  './assets/js/science-news-brief-v1.js?v=20261217-news-brief-v1',
  './assets/js/science-solar-system-3d-v1.js?v=20261217-solar-system-3d-v1',
  './assets/js/unified-science-workspace-v1.js?v=20261221-strict-child-v1',
  './assets/js/penny-identity-v1.js?v=20261221-identity-v3',
  './assets/js/science-workbench-layout-v3.js?v=20261217-workbench-v3',
  './assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1',
  './assets/js/science-data-workbench-v1.js?v=20261215-data-workbench-v6',
  './assets/js/science-time-series-analysis-v1.js?v=20261217-time-series-lab-v1',
  './assets/js/vendor/age-encryption.js'
];
const PRECACHED_URLS = new Set(APP_SHELL.map(asset => new URL(asset, self.location.href).href));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('penny-study-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const appRootUrl = new URL('./', self.registration.scope);
    const appShellUrl = new URL('./index.html', self.registration.scope);
    const isAppShellNavigation =
      url.pathname === appRootUrl.pathname || url.pathname === appShellUrl.pathname;
    event.respondWith(
      fetch(request).then(response => {
        if (isAppShellNavigation && response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          return caches.open(CACHE_NAME)
            .then(cache => cache.put(appShellUrl, copy).catch(() => {}))
            .then(() => response);
        }
        return response;
      }).catch(() => caches.match(appShellUrl).then(cached => {
        if (!cached) return cached;
        const headers = new Headers(cached.headers);
        headers.delete('content-length');
        return cached.text().then(html => {
          const baseTag = '<base href="' + appRootUrl.href + '">';
          const body = html.replace(/<head(\s[^>]*)?>/i, match => match + baseTag);
          return new Response(body, { status: 200, headers });
        });
      }))
    );
    return;
  }

  // Do not cache arbitrary same-origin GETs such as API or user-data responses.
  const isAssetDirectory = ['/assets/css/', '/assets/js/', '/assets/icons/', '/assets/data/', '/src/domain/']
    .some(prefix => url.pathname.includes(prefix));
  const isAssetExtension = ['.css', '.js', '.svg', '.png', '.json']
    .some(extension => url.pathname.endsWith(extension));
  const isStaticAsset = (isAssetDirectory && isAssetExtension) ||
    url.pathname.endsWith('/manifest.webmanifest');
  if (!isStaticAsset) return;
  // Serve versioned assets only when their exact URL belongs to the precached
  // shell; skip arbitrary query variants to keep runtime cache keys bounded.
  if (url.search && !PRECACHED_URLS.has(url.href)) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(async response => {
        if (response && response.ok && response.type === 'basic') {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          } catch {
            // Cache quota/write failures must not discard a valid network response.
          }
        }
        return response;
      });
    })
  );
});
