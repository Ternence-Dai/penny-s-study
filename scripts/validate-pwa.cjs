'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
const worker = fs.readFileSync('service-worker.js', 'utf8');
const runtime = fs.readFileSync('assets/js/legacy-app.js', 'utf8');
const scienceRuntime = fs.readFileSync('assets/js/science-knowledge-platform-v1.js', 'utf8');
const mlDecisionLabRuntime = fs.readFileSync('assets/js/science-ml-decision-lab-v1.js', 'utf8');
const mlDecisionLabStyles = fs.readFileSync('assets/css/science-ml-decision-lab-v1.css', 'utf8');
const algorithmWorkbenchRuntime = fs.readFileSync('assets/js/science-algorithm-workbench-v1.js', 'utf8');
const algorithmWorkbenchStyles = fs.readFileSync('assets/css/science-algorithm-workbench-v1.css', 'utf8');
const studioRuntime = fs.readFileSync('assets/js/science-studio-shell-v1.js', 'utf8');
const humanAudioRuntime = fs.readFileSync('assets/js/science-human-audio-v1.js', 'utf8');
const unifiedWorkspaceRuntime = fs.readFileSync('assets/js/unified-science-workspace-v1.js', 'utf8');
const workbenchRuntime = fs.readFileSync('assets/js/science-workbench-layout-v3.js', 'utf8');
const knowledgeNetworkRuntime = fs.readFileSync('assets/js/science-knowledge-network-v1.js', 'utf8');
const dynamicVisualRuntime = fs.readFileSync('assets/js/science-dynamic-visual-engine-v1.js', 'utf8');
const fuelCellDataLabRuntime = fs.readFileSync('assets/js/science-fuelcell-data-lab-v1.js', 'utf8');
const inquiryStudioRuntime = fs.readFileSync('assets/js/science-inquiry-studio-v1.js', 'utf8');
const scienceNewsRuntime = fs.readFileSync('assets/js/science-news-brief-v1.js', 'utf8');
const solarSystemRuntime = fs.readFileSync('assets/js/science-solar-system-3d-v1.js', 'utf8');
const astronomyRuntime = fs.readFileSync('assets/js/astronomy-classroom-v3.js', 'utf8');
const wrongReviewRuntime = fs.readFileSync('assets/js/science-wrong-answer-review-v1.js', 'utf8');
const learningEvidenceRuntime = fs.readFileSync('assets/js/science-learning-evidence-v1.js', 'utf8');
const investigationRuntime = fs.readFileSync('assets/js/science-investigation-notebook-v1.js', 'utf8');
const usgsRuntime = fs.readFileSync('assets/js/science-usgs-water-data-v1.js', 'utf8');
const timeSeriesRuntime = fs.readFileSync('assets/js/science-time-series-analysis-v1.js', 'utf8');
const observatoryStyles = fs.readFileSync('assets/css/science-observatory-visual-system-v1.css', 'utf8');
const courseCockpitStyles = fs.readFileSync('assets/css/science-course-cockpit-v1.css', 'utf8');
const coursePlatformRuntime = fs.readFileSync('assets/js/science-knowledge-platform-v1.js', 'utf8');
const observatoryWorkbench = fs.readFileSync('assets/js/science-data-workbench-v1.js', 'utf8');
const dataWorkbenchRuntime = fs.readFileSync('assets/js/science-data-workbench-v1.js', 'utf8');
// Legacy dynamic domain imports must use the exact precached query token:
// the service worker bypasses non-precached query variants, so a divergent
// token (the old 20261130-fsrs6-v1) makes the review scheduler / FSRS shadow
// unavailable on a first offline install.
assert.ok(!runtime.includes('20261130-fsrs6-v1'),
  'legacy domain imports must not use the non-precached fsrs6 token');
assert.equal((runtime.match(/src\/domain\/index\.js\?v=20261215-science-review-v1/g) || []).length, 3,
  'all three legacy domain imports must use the precached science-review token');

assert.doesNotThrow(() => new vm.Script(algorithmWorkbenchRuntime, { filename: 'science-algorithm-workbench-v1.js' }),
  'algorithm workbench must parse before the algorithms course opens');
assert.ok(algorithmWorkbenchRuntime.includes('PennyScienceAlgorithmWorkbench') && algorithmWorkbenchRuntime.includes('binaryTrace') && algorithmWorkbenchRuntime.includes('bubbleTrace') &&
          algorithmWorkbenchStyles.includes('.algowb-growth-chart') && algorithmWorkbenchStyles.includes('@media(max-width:680px)') &&
          algorithmWorkbenchStyles.includes('.skp-modal .skp-full-lesson{min-width:0;width:100%;max-width:100%}') &&
          algorithmWorkbenchStyles.includes('.algowb-table-wrap{width:100%;min-width:0;max-width:100%;overflow-x:auto}'),
  'algorithm workbench must provide deterministic search/sort traces, complexity charts and responsive layout');
assert.ok(coursePlatformRuntime.includes('ALGORITHM_WORKBENCH.render()') && coursePlatformRuntime.includes('ALGORITHM_WORKBENCH.mount(modal)') && coursePlatformRuntime.includes("topicId !== 'algorithms'"),
  'algorithm workbench must replace the old concept lab inside the actual algorithms course modal');
assert.ok(html.includes('science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1') && html.includes('science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1') &&
          worker.includes('science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1') && worker.includes('science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1'),
  'algorithm workbench assets must load online and be available offline');
assert.doesNotThrow(() => new vm.Script(mlDecisionLabRuntime, { filename: 'science-ml-decision-lab-v1.js' }),
  'ML threshold decision lab must parse before the computer-science course opens');
assert.ok(mlDecisionLabRuntime.includes('PennyScienceMlDecisionLab') && mlDecisionLabRuntime.includes('weightedCost') && mlDecisionLabRuntime.includes('data-ml-score-chart') &&
          mlDecisionLabStyles.includes('.skmld-analysis-grid') && mlDecisionLabStyles.includes('@media(max-width:760px)'),
  'ML decision lab must provide weighted-cost calculations, a live score distribution and responsive presentation');
assert.ok(coursePlatformRuntime.includes('ML_DECISION_LAB.render()') && coursePlatformRuntime.includes('ML_DECISION_LAB.mount(modal)'),
  'ML decision lab must be rendered and mounted in the real lesson modal');
assert.ok(html.includes('science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1') &&
          html.includes('science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1'),
  'statistics sampling lab CSS and runtime must be loaded by the learning app');
assert.ok(worker.includes("science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1") &&
          worker.includes("science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1") &&
          worker.includes("penny-study-shell-v149"),
  'statistics sampling lab must be available in the offline app shell v149');


assert.ok(html.includes('science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1') &&
          html.includes('science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1'),
  'evolution selection lab must load in the learning app');
assert.ok(worker.includes("science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1") &&
          worker.includes("science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1") &&
          worker.includes("penny-study-shell-v149"),
  'evolution selection lab must be precached offline in shell v149');
assert.ok(html.includes('science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1') &&
          html.includes('science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1'),
  'calculus tangent lab must load in the learning app');
assert.ok(worker.includes("science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1") &&
          worker.includes("science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1") &&
          worker.includes("penny-study-shell-v149"),
  'calculus tangent lab assets must be precached in offline shell v149');
assert.ok(html.includes('science-project-studio-v1.css?v=20261221-project-evidence-v2') &&
          html.includes('science-project-studio-v1.js?v=20261221-project-evidence-recheck-v1'),
  'project studio must load in the learning app');
assert.ok(worker.includes("science-project-studio-v1.css?v=20261221-project-evidence-v2") &&
          worker.includes("science-project-studio-v1.js?v=20261221-project-evidence-recheck-v1") &&
          worker.includes("penny-study-shell-v149"),
  'project studio assets must be available offline in shell v142');

assert.ok(worker.includes("'./src/domain/index.js?v=20261215-science-review-v1'"),
  'domain module must stay precached under the token legacy imports');
assert.doesNotThrow(() => new vm.Script(investigationRuntime, { filename: 'science-investigation-notebook-v1.js' }),
  'investigation notebook must parse before first lesson open');
assert.ok(investigationRuntime.includes('PennyScienceInvestigationNotebook') && investigationRuntime.includes('readStrict'),
  'investigation notebook must expose strict persistent records');
assert.doesNotThrow(() => new vm.Script(usgsRuntime, { filename: 'science-usgs-water-data-v1.js' }),
  'USGS water data adapter must parse before open-data queries');
assert.ok(usgsRuntime.includes('PennyScienceUsgsWaterData') && usgsRuntime.includes('/ogcapi/v1/collections'),
  'USGS adapter must expose the modern official OGC API v1 integration');
assert.doesNotThrow(() => new vm.Script(timeSeriesRuntime, { filename: 'science-time-series-analysis-v1.js' }),
  'time-series analysis module must parse before data workbench rendering');
assert.ok(timeSeriesRuntime.includes('PennyScienceTimeSeriesAnalysis') && timeSeriesRuntime.includes('calculateLagCorrelation'),
  'time-series module must expose trend, anomaly, and lag analysis');
assert.ok(observatoryWorkbench.includes('pdw-observatory-header') && observatoryWorkbench.includes('科学观测舱'),
  'local data workbench must mount the science observatory command header');
assert.ok(observatoryStyles.includes('.pdw-observatory-emblem') && observatoryStyles.includes('.pdw-ts-lag-svg') && observatoryStyles.includes('prefers-reduced-motion'),
  'observatory visual system must include the technical identity, lag visualization and reduced-motion support');
assert.ok(coursePlatformRuntime.includes('skp-course-visual-deck') && coursePlatformRuntime.includes('skp-lesson-command') && coursePlatformRuntime.includes('CURRICULUM MAP'),
  'course workspace must use the paired visual cockpit and real chapter navigation');
assert.ok(coursePlatformRuntime.includes('skp-subject-command') && coursePlatformRuntime.includes('COURSE CONSTELLATION'),
  'subject hub must expose a visual spotlight and the actual course constellation');
assert.ok(courseCockpitStyles.includes('.skp-course-visual-deck__grid') && courseCockpitStyles.includes('.skp-lesson-progress-ring') && courseCockpitStyles.includes('.skp-subject-command__visual') && courseCockpitStyles.includes('prefers-reduced-motion'),
  'course cockpit stylesheet must provide paired visualizers, chapter telemetry, subject spotlight and reduced-motion support');
assert.ok(dataWorkbenchRuntime.includes('PennyScienceTimeSeriesAnalysis.render(content, dataset.headers, rows)'),
  'time-series lab must be mounted inside the existing public-data workbench');
const timeSeriesScriptPosition = html.indexOf("./assets/js/science-time-series-analysis-v1.js?v=20261217-time-series-lab-v1");
const dataWorkbenchScriptPosition = html.indexOf("./assets/js/science-data-workbench-v1.js?v=20261215-data-workbench-v6");
assert.ok(timeSeriesScriptPosition >= 0 && dataWorkbenchScriptPosition > timeSeriesScriptPosition,
  'time-series renderer must load before the data workbench restores saved browser data');
assert.doesNotThrow(() => new vm.Script(learningEvidenceRuntime, { filename: 'science-learning-evidence-v1.js' }),
  'course learning evidence renderer must parse before first lesson open');
assert.ok(learningEvidenceRuntime.includes('PennyScienceLearningEvidence') && learningEvidenceRuntime.includes('nextStep'),
  'course learning evidence renderer must expose an evidence trace and deterministic next step');
assert.doesNotThrow(() => new vm.Script(fuelCellDataLabRuntime, { filename: 'science-fuelcell-data-lab-v1.js' }),
  'fuel-cell bench data lab must parse before the PEM lesson opens');
assert.ok(fuelCellDataLabRuntime.includes('PennyFuelCellDataLab') && fuelCellDataLabRuntime.includes("version:'1.2.0'") &&
  fuelCellDataLabRuntime.includes('parseCsv') && fuelCellDataLabRuntime.includes('powerDensity') &&
  fuelCellDataLabRuntime.includes('function diagnose') && fuelCellDataLabRuntime.includes('function buildDiagnosticReport'),
  'fuel-cell data lab must expose CSV validation and measured-data power calculations');
assert.doesNotMatch(fuelCellDataLabRuntime, /localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/,
  'fuel-cell test files must remain in page memory without persistence or network upload');
assert.ok(coursePlatformRuntime.includes('fuelCellDataLabUi') && coursePlatformRuntime.includes('PennyFuelCellDataLab.mount'),
  'the PEM fuel-cell course must render and mount its local bench data workbench');
assert.doesNotThrow(() => new vm.Script(inquiryStudioRuntime, { filename: 'science-inquiry-studio-v1.js' }),
  'linked quantitative inquiry studio must parse before the lesson renderer opens');
assert.ok(inquiryStudioRuntime.includes('PennyScienceInquiryStudio') && inquiryStudioRuntime.includes('FARADAY') && inquiryStudioRuntime.includes('seriesCells'),
  'inquiry studio must expose auditable energy, stoichiometry, Faraday and PEM stack calculations');
assert.ok(coursePlatformRuntime.includes('PennyScienceInquiryStudio.render(topicId)') && coursePlatformRuntime.includes('PennyScienceInquiryStudio.mount(modal)'),
  'inquiry studio must be rendered and mounted by the actual course modal');
assert.ok(coursePlatformRuntime.includes('showSubject(subjectIdBeforeModal, { scroll:false })') &&
  coursePlatformRuntime.includes('modal.__pennyScienceCloseTopicModal = closeTopicModal') &&
  coursePlatformRuntime.includes('closeControlPresent:') &&
  coursePlatformRuntime.includes('closeActiveModal()'),
  'closing a lesson must reconstruct a live subject detail and share the same restore path for Escape');
const fuelCellLabScriptPosition = html.indexOf('./assets/js/science-fuelcell-data-lab-v1.js?v=20261221-fuelcell-diagnostics-v1');
const fuelCellCoursePosition = html.indexOf('./assets/js/science-knowledge-platform-v1.js?v=20261230-model-toggle-telemetry-v1');
assert.ok(fuelCellLabScriptPosition >= 0 && fuelCellCoursePosition > fuelCellLabScriptPosition,
  'fuel-cell data lab must load before the course renderer mounts it');
assert.doesNotThrow(() => new vm.Script(worker, { filename: 'service-worker.js' }),
  'service worker must parse before the browser attempts registration');
const requiredAssets = [
  './index.html',
  './manifest.webmanifest',
  './assets/icons/app-icon.svg',
  './assets/css/legacy-app.css',
  './assets/css/science-light-tech-v1.css?v=20261218-light-tech-v1',
  './assets/css/science-learning-cockpit-v3.css?v=20261218-learning-cockpit-v3',
  './assets/css/science-inquiry-studio-v1.css?v=20261218-inquiry-studio-v1',
  './assets/css/penny-luminous-tech-v2.css?v=20261218-luminous-v2',
  './assets/css/penny-luminous-tech-v3.css?v=20261218-luminous-v4',
  './assets/css/penny-course-reader-v4.css?v=20261218-course-reader-v4',
  './assets/css/science-function-lab-v1.css?v=20261218-function-lab-v1',
  './assets/css/science-calculus-tangent-lab-v1.css?v=20261218-calculus-tangent-lab-v1',
  './assets/css/science-evolution-selection-lab-v1.css?v=20261218-evolution-selection-lab-v1',
  './assets/css/reference-platform-v4.css?v=20261022-reference-v8',
  './assets/css/product-system.css?v=20261019-v8',
  './assets/css/workspace-v5.css?v=20261019-v5',
  './assets/css/practice-session-v9.css?v=20261019-v9',
  './assets/css/study-command-center.css?v=20261022-learning-readiness-v1',
  './assets/css/reference-interface-v1.css?v=20261022-evidence-sources-v1',
  './assets/css/observatory-learning-console-v2.css?v=20261022-command-center-v6',
  './assets/css/nasa-exoplanet-explorer-v1.css?v=20261022-nasa-tap-v1',
  './assets/css/topic-mastery-map-v1.css?v=20261023-topic-map-v1',
  './assets/css/science-knowledge-platform-v1.css?v=20261216-visual-first-v1',
  './assets/css/science-illustrated-lessons-v1.css?v=20261216-guided-visual-v1',
  './assets/css/science-motion-lab-v1.css?v=20261216-motion-lab-v1',
  './assets/css/science-statistics-sampling-lab-v1.css?v=20261218-statistics-sampling-lab-v1',
  './assets/css/science-concept-labs-v1.css?v=20261216-concept-labs-v1',
  './assets/css/science-ml-decision-lab-v1.css?v=20261218-ml-decision-lab-v1',
  './assets/css/science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1',
  './assets/css/science-climate-case-v1.css?v=20261216-gistemp-case-v1',
  './assets/css/science-noaa-co2-case-v1.css?v=20261216-noaa-co2-v1',
  './assets/css/science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1',
  './assets/css/readability-accessibility-v10.css?v=20261021-v10',
  './assets/css/science-workbench-layout-v3.css?v=20261217-workbench-v3',
  './assets/css/science-knowledge-network-v1.css?v=20261217-knowledge-network-v1',
  './assets/js/science-knowledge-network-v1.js?v=20261218-mobile-map-v2',
  './assets/css/science-dynamic-visual-engine-v1.css?v=20261217-live-models-v1',
  './assets/css/science-visual-recall-v1.css?v=20261217-visual-recall-v2',
  './assets/css/science-learning-evidence-v1.css?v=20261217-learning-evidence-v1',
  './assets/css/science-investigation-notebook-v1.css?v=20261217-investigation-notebook-v1',
  './assets/css/science-research-workbench-v1.css?v=20261218-federated-research-ui-v2',
  './assets/css/science-pid-control-lab-v1.css?v=20261218-pid-control-lab-v1',
  './assets/css/science-industrial-telemetry-lab-v1.css?v=20261229-telemetry-lab-v1',
  './assets/css/science-time-series-analysis-v1.css?v=20261217-time-series-lab-v1',
  './assets/css/science-observatory-visual-system-v1.css?v=20261217-observatory-visual-v1',
  './assets/css/science-course-cockpit-v1.css?v=20261221-mobile-subject-actions-v1',
  './assets/css/science-fuelcell-data-lab-v1.css?v=20261221-fuelcell-diagnostics-v1',
  './assets/js/science-dynamic-visual-engine-v1.js?v=20261217-live-models-v1',
  './assets/js/science-fuelcell-data-lab-v1.js?v=20261221-fuelcell-diagnostics-v1',
  './assets/js/science-inquiry-studio-v1.js?v=20261218-inquiry-studio-v1',
  './assets/js/science-workbench-layout-v3.js?v=20261217-workbench-v3',
  './assets/js/question-bank.js',
  './src/domain/index.js?v=20261215-science-review-v1',
  './assets/js/science-domain-v1.js?v=20261217-learning-graph-v2',
  './assets/js/science-topic-evidence-v1.js?v=20261217-curriculum-evidence-v1',
  './assets/js/science-practice-bank-v1.js?v=20261217-curriculum-practice-v1',
  './assets/js/science-lesson-content-v1.js?v=20261230-content-revision-v3',
  './assets/js/science-visual-lessons-v1.js?v=20261217-curriculum-atlas-v1',
  './assets/js/science-lesson-progress-v1.js?v=20261230-progress-revision-v2',
  './assets/js/science-learning-artifacts-v1.js?v=20261215-learning-artifacts-v1',
  './assets/js/science-evidence-files-v1.js?v=20261217-evidence-files-24-v1',
  './assets/js/science-zip-archive-v1.js?v=20261215-zip-archive-v1',
  './assets/js/question-grading.js',
  './assets/js/pwa-install-prompt.js',
  './assets/data/question-evidence.json?v=20261106-evidence-index-v5',
  './assets/js/legacy-app.js?v=20261221-science-return-v1',
  './assets/js/reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1',
  './assets/js/science-motion-lab-v1.js?v=20261216-motion-lab-v1',
  './assets/js/science-statistics-sampling-lab-v1.js?v=20261218-statistics-sampling-lab-v1',
  './assets/js/science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1',
  './assets/js/science-concept-labs-v1.js?v=20261216-concept-labs-v1',
  './assets/js/science-ml-decision-lab-v1.js?v=20261218-ml-decision-lab-v1',
  './assets/js/science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1',
  './assets/js/science-expanded-concept-labs-v1.js?v=20261216-expanded-labs-v1',
  './assets/css/science-expanded-concept-labs-v2.css?v=20261216-exploration-stations-v3',
  './assets/css/science-exploration-quests-v1.css?v=20261217-exploration-quests-v2',
  './assets/js/science-expanded-concept-labs-v2.js?v=20261216-exploration-stations-v3',
  './assets/js/science-exploration-quests-v1.js?v=20261217-exploration-quests-v4',
  './assets/js/science-climate-case-v1.js?v=20261216-gistemp-case-v1',
  './assets/js/science-noaa-co2-case-v1.js?v=20261216-noaa-co2-v1',
  './assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1',
  './assets/js/science-visual-recall-v1.js?v=20261217-visual-recall-v2',
  './assets/js/science-learning-evidence-v1.js?v=20261217-learning-evidence-v1',
  './assets/js/science-investigation-notebook-v1.js?v=20261217-investigation-notebook-v1',
  './assets/js/science-usgs-water-data-v1.js?v=20261217-usgs-regression-v1',
  './assets/js/science-time-series-analysis-v1.js?v=20261217-time-series-lab-v1',
  './assets/js/science-function-lab-v1.js?v=20261218-function-lab-v1',
  './assets/js/science-calculus-tangent-lab-v1.js?v=20261218-calculus-tangent-lab-v1',
  './assets/js/science-evolution-selection-lab-v1.js?v=20261218-evolution-selection-lab-v1',
  './assets/js/science-source-atlas-v1.js?v=20261224-media-source-label-v1',
  './assets/js/science-research-federation-v1.js?v=20261218-federated-research-v1',
  './assets/js/science-pid-control-lab-v1.js?v=20261218-pid-control-lab-v1',
  './assets/js/science-inquiry-studio-v1.js?v=20261218-inquiry-studio-v1',
  './assets/js/science-industrial-telemetry-lab-v1.js?v=20261230-telemetry-lab-v2',
  './assets/js/science-knowledge-platform-v1.js?v=20261230-model-toggle-telemetry-v1',
  './assets/css/science-immersive-studio-v2.css?v=20261217-immersive-studio-v2',
  './assets/css/unified-science-workspace-v1.css?v=20261217-unified-shell-v1',
  './assets/css/science-human-audio-v1.css?v=20261217-human-audio-v1',
  './assets/css/science-news-brief-v1.css?v=20261217-news-brief-v1',
  './assets/css/science-solar-system-3d-v1.css?v=20261217-solar-system-3d-v1',
  './assets/css/science-news-brief-v1.css?v=20261217-news-brief-v1',
  './assets/css/science-solar-system-3d-v1.css?v=20261217-solar-system-3d-v1',
  './assets/js/science-studio-shell-v1.js?v=20261217-immersive-studio-v2',
  './assets/js/science-human-audio-v1.js?v=20261217-human-audio-v1',
  './assets/js/science-news-brief-v1.js?v=20261217-news-brief-v1',
  './assets/js/science-solar-system-3d-v1.js?v=20261217-solar-system-3d-v1',
  './assets/js/science-news-brief-v1.js?v=20261217-news-brief-v1',
  './assets/js/science-solar-system-3d-v1.js?v=20261217-solar-system-3d-v1',
  './assets/js/unified-science-workspace-v1.js?v=20261221-strict-child-v1',
  './assets/js/nasa-exoplanet-explorer-v1.js?v=20261022-nasa-tap-v1',
  './assets/js/workspace-v5.js?v=20261019-v52',
  './assets/css/astronomy-classroom-v3.css?v=20261022-classroom-v5-workspace-v1',
  './assets/js/astronomy-classroom-v3.js?v=20261221-strict-child-v1'
];

// Keep the install-time shell complete as index.html evolves. Static assets
// referenced by the page must be available from the first offline launch,
// not merely after a successful runtime network fetch.
const pageAssets = new Set(
  [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g)].map(match => match[1])
);
for (const asset of pageAssets) {
  assert.ok(worker.includes("'" + asset + "'"),
    'every local page asset must be in the install-time offline shell: ' + asset);
}

assert.ok(html.includes('rel="manifest" href="./manifest.webmanifest"'),
  'index must link the PWA manifest');
assert.ok(html.includes('href="./assets/icons/app-icon.svg"'),
  'index must expose an application icon');
assert.ok(html.includes("navigator.serviceWorker.register('./service-worker.js')"),
  'index must register the service worker on secure origins');
assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.some(icon =>
  icon.src === './assets/icons/app-icon.svg' && icon.type === 'image/svg+xml'),
  'manifest must declare the local SVG application icon');
for (const asset of requiredAssets) {
  assert.ok(worker.includes("'" + asset + "'"),
    'offline app shell must cache ' + asset);
  if (asset.includes('/assets/data/')) {
    assert.ok(runtime.includes(asset),
      'offline evidence data entry must exactly match the runtime fetch URL: ' + asset);
  } else if (asset.startsWith('./assets/')) {
    assert.ok(html.includes(asset),
      'offline app shell entry must exactly match a page asset reference: ' + asset);
  }
}
// Regression guard (2026-12-09): every icon the manifest advertises must be
// precached. The three PNG icons were missing from the offline shell while
// only the SVG was cached, so Chrome's offline install check could not fetch
// an icon and refused install. Derive from the manifest so a future icon is
// covered without touching this list. PNG icons are not referenced by
// index.html, so they are deliberately not part of requiredAssets above.
for (const icon of manifest.icons) {
  assert.ok(worker.includes("'" + icon.src + "'"),
    'offline app shell must precache manifest icon ' + icon.src);
}
// The precached PNG icons must also pass the runtime static-asset allowlist:
// without '.png' there the fetch handler never serves them from cache offline
// and precaching alone would not fix the install check.
assert.ok(worker.includes("'.png'"),
  'service worker static-asset allowlist must cover PNG icons so precached icons are served cache-first');
const cacheVersion = Number((worker.match(/const CACHE_NAME = 'penny-study-shell-v(\d+)'/) || [])[1]);
assert.ok(Number.isInteger(cacheVersion) && cacheVersion >= 111,
  'offline shell cache revision must advance with the fuel-cell bench data unit-normalization release');
assert.ok(worker.includes('request.method !== \'GET\''),
  'service worker must not intercept mutations');
assert.ok(worker.includes('const isStaticAsset') && worker.includes('if (!isStaticAsset) return;'),
  'runtime caching must be allowlisted to public static assets, not arbitrary same-origin responses');
assert.ok(worker.includes('url.origin !== self.location.origin'),
  'service worker must not intercept third-party requests');
assert.ok(worker.includes("request.mode === 'navigate'") &&
          worker.includes("const isAppShellNavigation") &&
          worker.includes("url.pathname === appRootUrl.pathname") &&
          worker.includes("caches.match(appShellUrl)") && worker.includes("<base href=\"' + appRootUrl.href + '\">"),
  'offline navigation must use the cached app shell with an app-root base so deep-link assets resolve correctly');
assert.match(worker, /const CACHE_NAME = 'penny-study-shell-v\d+'/,
  'service worker cache must use a versioned shell key so old offline assets can be invalidated');
assert.ok(worker.includes("'./assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1'"),
  'offline shell must precache the dynamically loaded Science Studio stylesheet');
assert.doesNotThrow(() => new vm.Script(humanAudioRuntime, { filename: 'science-human-audio-v1.js' }),
  'human narration logic must parse before course playback');
assert.doesNotThrow(() => new vm.Script(knowledgeNetworkRuntime, { filename: 'science-knowledge-network-v1.js' }),
  'the interactive 24-topic knowledge network must parse before the science workspace opens');
assert.ok(knowledgeNetworkRuntime.includes('PennyScienceKnowledgeNetwork') && knowledgeNetworkRuntime.includes('createLayout'),
  'the knowledge network renderer must provide its deterministic responsive SVG layout');
assert.doesNotThrow(() => new vm.Script(workbenchRuntime, { filename: 'science-workbench-layout-v3.js' }),
  'workbench layout logic must parse before the first science view render');
assert.doesNotThrow(() => new vm.Script(dynamicVisualRuntime, { filename: 'science-dynamic-visual-engine-v1.js' }),
  'all topic-specific live simulation logic must parse before the course opens');
assert.ok(dynamicVisualRuntime.includes('const TOPICS = Object.freeze') && dynamicVisualRuntime.includes('PennyScienceDynamicVisuals'),
  'the live visual engine must be available before science course rendering');
assert.doesNotThrow(() => new vm.Script(unifiedWorkspaceRuntime, { filename: 'unified-science-workspace-v1.js' }),
  'unified navigation logic must parse before the first render');
assert.doesNotThrow(() => new vm.Script(scienceNewsRuntime, { filename: 'science-news-brief-v1.js' }),
  'news brief module must parse before the reader opens');
assert.doesNotThrow(() => new vm.Script(solarSystemRuntime, { filename: 'science-solar-system-3d-v1.js' }),
  'solar system experiment must parse before Astronomy Focus renders');
assert.ok(scienceNewsRuntime.includes('resource2.heygen.ai/text_to_speech/') &&
          scienceNewsRuntime.includes('sourcePublishedAt') &&
          scienceNewsRuntime.includes('PennyScienceNewsBrief'),
  'news must have one fixed saved Mandarin narration and source publication dates');
assert.ok(!/speechSynthesis|SpeechSynthesisUtterance|getUserMedia/.test(scienceNewsRuntime),
  'news must not use device-dependent TTS or require a user microphone recording');
assert.ok(astronomyRuntime.includes('PennySolarSystem3D.renderLaunchCard()'),
  'the solar system lab must be integrated into the Astronomy Focus home');
assert.ok(solarSystemRuntime.includes("THREE_VERSION = '0.187.0'") &&
          solarSystemRuntime.includes('positionAt') &&
          solarSystemRuntime.includes('renderFallback') &&
          solarSystemRuntime.includes('visibilitychange') &&
          solarSystemRuntime.includes('disposeSession'),
  'solar system experiment must expose its pinned 3D model, 2D fallback and cleanup lifecycle');
assert.ok(!html.includes('id="readerPanel"'),
  'the old global device-specific speech panel must not remain in the application shell');
assert.ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(humanAudioRuntime),
  'lesson narration must not silently fall back to AI/browser TTS');
assert.ok(humanAudioRuntime.includes('indexedDB') && humanAudioRuntime.includes('rightsConfirmed'),
  'human recordings must be stored locally with speaker-rights confirmation');
assert.ok(scienceRuntime.includes('PennyScienceHumanAudio.renderCourse(topicId, lesson.sections)') &&
          scienceRuntime.includes('PennyScienceHumanAudio.mount(modal)') &&
          scienceRuntime.includes('data-human-audio-jump'),
  'each lesson must expose one shared course voice workspace and chapter shortcuts');
assert.ok(unifiedWorkspaceRuntime.includes("Science Exploration") === false &&
          unifiedWorkspaceRuntime.includes("'science'") &&
          unifiedWorkspaceRuntime.includes("'profile'") &&
          unifiedWorkspaceRuntime.includes("'exam'"),
  'unified navigation must preserve science, archive and all legacy astronomy routes');
assert.ok(studioRuntime.includes("./assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1"),
  'Science Studio runtime must request its versioned stylesheet');
assert.ok(worker.includes("'./assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1'"),
  'offline shell must precache cross-subject wrong-answer review logic');
assert.doesNotThrow(() => new vm.Script(wrongReviewRuntime, { filename: 'science-wrong-answer-review-v1.js' }),
  'wrong-answer review logic must parse before offline launch');
assert.ok(worker.includes("'/src/domain/'"),
  'service worker must allow the local review domain module through its static asset policy');
assert.ok(scienceRuntime.includes("import(REVIEW_DOMAIN_URL)"),
  'science topic review must load the existing shared review scheduler');
assert.ok(worker.includes('self.clients.claim()'),
  'service worker must claim clients after activation');
const icon = fs.readFileSync('assets/icons/app-icon.svg', 'utf8');
assert.ok(icon.includes('<svg') && icon.includes('viewBox="0 0 512 512"'),
  'application icon must be a valid square SVG asset');
assert.ok(worker.includes("'/assets/data/'") && worker.includes("'.json'"),
  'service worker must cache only exact precached public evidence JSON assets');
assert.ok(worker.includes('PRECACHED_URLS.has(url.href)') &&
          worker.includes('if (url.search && !PRECACHED_URLS.has(url.href)) return;'),
  'runtime cache must serve exact precached versioned assets while skipping arbitrary query variants');
console.log('Penny Science Lab PWA manifest, offline shell and versioned script checks passed.');
