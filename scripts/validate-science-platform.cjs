'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { URL, pathToFileURL } = require('node:url');
const path = require('node:path');

const html = fs.readFileSync('index.html','utf8');
const worker = fs.readFileSync('service-worker.js','utf8');
const js = fs.readFileSync('assets/js/science-knowledge-platform-v1.js','utf8');
const researchFederationSource = fs.readFileSync('assets/js/science-research-federation-v1.js','utf8');
const wrongReviewSource = fs.readFileSync('assets/js/science-wrong-answer-review-v1.js','utf8');
const visualSource = fs.readFileSync('assets/js/science-visual-lessons-v1.js','utf8');
const industrialTelemetrySource = fs.readFileSync('assets/js/science-industrial-telemetry-lab-v1.js','utf8');
const dynamicVisualSource = fs.readFileSync('assets/js/science-dynamic-visual-engine-v1.js','utf8');
const domainSource = fs.readFileSync('assets/js/science-domain-v1.js','utf8');
const evidenceSource = fs.readFileSync('assets/js/science-topic-evidence-v1.js','utf8');
const practiceSource = fs.readFileSync('assets/js/science-practice-bank-v1.js','utf8');
const lessonSource = fs.readFileSync('assets/js/science-lesson-content-v1.js','utf8');
const projectStudioSource = fs.readFileSync('assets/js/science-project-studio-v1.js','utf8');
const projectStudioCss = fs.readFileSync('assets/css/science-project-studio-v1.css','utf8');
const lessonProgressSource = fs.readFileSync('assets/js/science-lesson-progress-v1.js','utf8');
const artifactSource = fs.readFileSync('assets/js/science-learning-artifacts-v1.js','utf8');
const attachmentSource = fs.readFileSync('assets/js/science-evidence-files-v1.js','utf8');
const zipSource = fs.readFileSync('assets/js/science-zip-archive-v1.js','utf8');
const motionLabSource = fs.readFileSync('assets/js/science-motion-lab-v1.js','utf8');
const calculusTangentSource = fs.readFileSync('assets/js/science-calculus-tangent-lab-v1.js','utf8');
const evolutionSelectionSource = fs.readFileSync('assets/js/science-evolution-selection-lab-v1.js','utf8');
const evolutionSelectionCss = fs.readFileSync('assets/css/science-evolution-selection-lab-v1.css','utf8');
const calculusTangentCss = fs.readFileSync('assets/css/science-calculus-tangent-lab-v1.css','utf8');
const statisticsSamplingSource = fs.readFileSync('assets/js/science-statistics-sampling-lab-v1.js','utf8');
const statisticsSamplingCss = fs.readFileSync('assets/css/science-statistics-sampling-lab-v1.css','utf8');
const stoichiometryLabSource = fs.readFileSync('assets/js/science-stoichiometry-lab-v1.js','utf8');
const conceptLabSource = fs.readFileSync('assets/js/science-concept-labs-v1.js','utf8');
const mlDecisionLabSource = fs.readFileSync('assets/js/science-ml-decision-lab-v1.js','utf8');
const algorithmWorkbenchSource = fs.readFileSync('assets/js/science-algorithm-workbench-v1.js','utf8');
const algorithmWorkbenchCss = fs.readFileSync('assets/css/science-algorithm-workbench-v1.css','utf8');
const expandedConceptLabSource = fs.readFileSync('assets/js/science-expanded-concept-labs-v1.js','utf8');
const expandedConceptLabV2Source = fs.readFileSync('assets/js/science-expanded-concept-labs-v2.js','utf8');
const expandedConceptLabV2Css = fs.readFileSync('assets/css/science-expanded-concept-labs-v2.css','utf8');
const explorationQuestsSource = fs.readFileSync('assets/js/science-exploration-quests-v1.js','utf8');
const explorationQuestsCss = fs.readFileSync('assets/css/science-exploration-quests-v1.css','utf8');
const conceptLabCss = fs.readFileSync('assets/css/science-concept-labs-v1.css','utf8');
const climateCaseSource = fs.readFileSync('assets/js/science-climate-case-v1.js','utf8');
const climateCaseCss = fs.readFileSync('assets/css/science-climate-case-v1.css','utf8');
const gistempProxySource = fs.readFileSync('functions/api/gistemp.js','utf8');
const noaaCo2CaseSource = fs.readFileSync('assets/js/science-noaa-co2-case-v1.js','utf8');
const noaaCo2CaseCss = fs.readFileSync('assets/css/science-noaa-co2-case-v1.css','utf8');
const noaaCo2ProxySource = fs.readFileSync('functions/api/noaa-global-co2.js','utf8');
const css = fs.readFileSync('assets/css/science-knowledge-platform-v1.css','utf8');
const immersiveCss = fs.readFileSync('assets/css/science-immersive-studio-v2.css','utf8');
const visualSandbox = { window: {} };
vm.runInNewContext(visualSource, visualSandbox, { filename: 'science-visual-lessons-v1.js' });
const visualApi = visualSandbox.window.PennyScienceVisualLessons;
const dynamicVisualSandbox = { window: {} };
vm.runInNewContext(dynamicVisualSource, dynamicVisualSandbox, { filename: 'science-dynamic-visual-engine-v1.js' });
const dynamicVisualApi = dynamicVisualSandbox.window.PennyScienceDynamicVisuals;
const requiredVisualTopics = [
  'functions','statistics','mechanics','energy','reactions','electrochem',
  'cell','ecosystem','algorithms','ml','climate','remote','materials',
  'systems','solar','stars','calculus','circuits','kinetics','evolution','data-structures','hydrology','fuelcell','exoplanets'
];
assert.ok(visualApi && requiredVisualTopics.every(topicId => visualApi.has(topicId)),
  'all 24 science courses must have a real visual lesson figure');
assert.equal(visualApi.topicIds.length,24,'visual atlas registry must enumerate all 24 courses');
assert.equal(visualApi.guidedTopicIds.length,24,'all 24 courses must provide three guided visual stages');

const industrialTelemetrySandbox = { window: {} };
vm.runInNewContext(industrialTelemetrySource, industrialTelemetrySandbox, { filename:'science-industrial-telemetry-lab-v1.js' });
const industrialTelemetryApi = industrialTelemetrySandbox.window.PennyScienceIndustrialTelemetryLab;
assert.ok(industrialTelemetryApi, 'industrial telemetry lab must expose its learning API');
const telemetryQuality = industrialTelemetryApi.analyseTelemetry(industrialTelemetryApi.syntheticRecords);
assert.ok(industrialTelemetryApi.syntheticRecords.every(row=>Object.isFrozen(row)),
  'shared synthetic teaching fixtures must be immutable');
const futureReceive = industrialTelemetryApi.analyseTelemetry([{
  id:'FUTURE-RECEIVE',assetId:'TRAINER-01',sensorId:'TEMP-OUT',
  sourceTimestamp:'2026-12-29T12:04:00.000Z',receivedAt:'2026-12-29T12:06:00.000Z',
  value:64,unit:'degC',qualityCode:'GOOD'
}]);
assert.equal(futureReceive.rejected[0].reason,'future-receive',
  'receive timestamps beyond the evaluation clock must be quarantined independently from source event timestamps');

assert.equal(telemetryQuality.counts.received,12,'synthetic telemetry sample must contain twelve source rows');
assert.equal(telemetryQuality.counts.accepted,6,'only six unique fresh good-quality values should enter the model');
assert.equal(telemetryQuality.counts.rejected,6,'six duplicate or invalid telemetry rows should be rejected');
assert.equal(telemetryQuality.counts.outOfOrder,1,'one source event must be flagged as out of order');
assert.equal(telemetryQuality.latency.count,6,'receive latency must include all six accepted rows');
assert.equal(telemetryQuality.latency.p50Ms,1000,'P50 latency must use accepted event/receive timestamps');
assert.equal(telemetryQuality.latency.p95Ms,63000,'P95 latency must expose the late-arriving teaching row');
assert.equal(telemetryQuality.counts['duplicate-event'],1,'an exact repeated event must retain one copy');
assert.equal(telemetryQuality.counts['stale-event'],1,'stale source data must be quarantined');
assert.equal(telemetryQuality.counts['bad-quality'],1,'non-GOOD quality codes must be quarantined');
assert.equal(telemetryQuality.counts['invalid-value'],1,'non-finite measurements must be quarantined');
assert.equal(telemetryQuality.counts['unsupported-unit'],1,'unsupported engineering units must be quarantined');
assert.equal(telemetryQuality.counts['future-event'],1,'future-dated events outside clock tolerance must be quarantined');
assert.deepEqual(
  Array.from(telemetryQuality.eventTimeOrdered, row=>row.sourceTimestamp),
  Array.from(telemetryQuality.eventTimeOrdered, row=>row.sourceTimestamp).slice().sort(),
  'accepted telemetry must be ordered by source event time before model evaluation'
);

const stricterFreshness = industrialTelemetryApi.analyseTelemetry(industrialTelemetryApi.syntheticRecords,{maxAgeSeconds:60});
assert.equal(stricterFreshness.counts.accepted,2,'freshness threshold must change the accepted event set at the inclusive boundary');
const receiveClockSkew = industrialTelemetryApi.analyseTelemetry([{
  id:'CLOCK-SKEW',assetId:'TRAINER-01',sensorId:'TEMP-OUT',
  sourceTimestamp:'2026-12-29T12:01:00.000Z',receivedAt:'2026-12-29T12:00:00.000Z',
  value:42,unit:'degC',qualityCode:'GOOD'
}]);
assert.equal(receiveClockSkew.rejected[0].reason,'receive-before-source',
  'receive timestamps materially earlier than source event time must be quarantined');
const invalidCalendarEvent = industrialTelemetryApi.analyseTelemetry([{
  id:'INVALID-DATE',assetId:'TRAINER-01',sensorId:'TEMP-OUT',
  sourceTimestamp:'2026-02-30T12:00:00.000Z',receivedAt:'2026-02-30T12:00:01.000Z',
  value:40,unit:'degC',qualityCode:'GOOD'
}]);
assert.equal(invalidCalendarEvent.rejected[0].reason,'invalid-source-time',
  'invalid calendar event timestamps must be rejected rather than normalized');
assert.equal(telemetryQuality.accepted.find(row=>row.id==='T-003').outOfOrder,true,
  'late-arriving source events must remain visible as reordered, not silently disappear');
const thermalMetrics = industrialTelemetryApi.buildThermalMetrics(telemetryQuality.eventTimeOrdered);
assert.equal(thermalMetrics.count,6,'thermal validation must use only six accepted event-time samples');
assert.ok(Number.isFinite(thermalMetrics.biasC) && Number.isFinite(thermalMetrics.maeC) &&
  Number.isFinite(thermalMetrics.rmseC),'Bias, MAE and RMSE must be finite for a non-empty accepted sample');
const conflictingRows = Array.from(industrialTelemetryApi.syntheticRecords);
conflictingRows.push({
  id:'T-003-CONFLICT',assetId:'TRAINER-01',sensorId:'TEMP-OUT',
  sourceTimestamp:'2026-12-29T12:02:00.000Z',receivedAt:'2026-12-29T12:03:05.000Z',
  value:54.0,unit:'degC',qualityCode:'GOOD'
});
const conflictQuality = industrialTelemetryApi.analyseTelemetry(conflictingRows);
assert.equal(conflictQuality.counts['timestamp-conflict'],3,
  'conflicting values for one asset/sensor/event-time key must quarantine the full group');
assert.ok(conflictQuality.rejected.every(row=>row.reason!=='timestamp-conflict'||row.id.startsWith('T-003')),
  'only the affected event-time group should be quarantined');
assert.throws(()=>industrialTelemetryApi.analyseTelemetry(industrialTelemetryApi.syntheticRecords,{asOfUtc:'2026-02-30T12:00:00.000Z'}),
  /asOfUtc/,'invalid calendar dates must not normalize silently');
assert.throws(()=>industrialTelemetryApi.buildThermalMetrics([], {timeConstantSeconds:0}),
  /时间常数/,'zero thermal time constants must be rejected');
assert.ok(industrialTelemetryApi.render().includes('LOCAL ONLY · SYNTHETIC') &&
  industrialTelemetryApi.render().includes('Bias') &&
  industrialTelemetryApi.render().includes('接收延迟 P95'),'telemetry lab must disclose synthetic-only data, receive latency and model metrics');
assert.doesNotMatch(industrialTelemetrySource,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/,
  'industrial telemetry lab must remain local-only and must not persist or upload learner records');
assert.doesNotThrow(()=>new vm.Script(industrialTelemetrySource,{filename:'science-industrial-telemetry-lab-v1.js'}),
  'industrial telemetry lab module must parse');
assert.ok(html.includes('./assets/css/science-industrial-telemetry-lab-v1.css?v=20261229-telemetry-lab-v1') &&
  html.includes('./assets/js/science-industrial-telemetry-lab-v1.js?v=20261230-telemetry-lab-v2') &&
  worker.includes('./assets/css/science-industrial-telemetry-lab-v1.css?v=20261229-telemetry-lab-v1') &&
  worker.includes('./assets/js/science-industrial-telemetry-lab-v1.js?v=20261230-telemetry-lab-v2'),
  'industrial telemetry lab assets must load online and be precached offline');
assert.ok(js.includes('industrialTelemetryLabUi') && js.includes('INDUSTRIAL_TELEMETRY_LAB.mount(modal)'),
  'industrial telemetry lab must be available in and mounted by the digital-twin course');
assert.doesNotMatch(industrialTelemetrySource,/XMLHttpRequest|localStorage|indexedDB/,
  'industrial telemetry learning module must not connect or persist data');

const stoichiometryLabCss = fs.readFileSync('assets/css/science-stoichiometry-lab-v1.css','utf8');
const dataWorkbenchSource = fs.readFileSync('assets/js/science-data-workbench-v1.js','utf8');
const dataWorkbenchCss = fs.readFileSync('assets/css/science-data-workbench-v1.css','utf8');
const referenceShellSource = fs.readFileSync('assets/js/reference-shell-v4-boot.js','utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const algorithmSandbox = { window: {} };
vm.runInNewContext(algorithmWorkbenchSource, algorithmSandbox, { filename: 'science-algorithm-workbench-v1.js' });
const algorithmApi = algorithmSandbox.window.PennyScienceAlgorithmWorkbench;
assert.deepEqual(Array.from(algorithmApi.modes, mode=>mode.id),['linear','binary','bubble'],'algorithm workbench must expose linear, binary and bubble modes');
assert.equal(algorithmApi.calculate({mode:1,size:24,target:17,step:99}).comparisons,5,'binary search should find the default target in five comparisons');
const sortedAlgorithm = algorithmApi.calculate({mode:2,size:8,step:999});
assert.deepEqual(Array.from(sortedAlgorithm.finalValues),[1,2,3,4,5,6,7,8],'bubble sort must produce a sorted array');
assert.equal(sortedAlgorithm.comparisons,28,'eight-item bubble sort must record 28 adjacent comparisons');
assert.equal(algorithmApi.worstCaseCounts(48).bubble,1128,'complexity benchmark must include quadratic growth at N=48');
assert.ok(html.includes('./assets/js/science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1') &&
  html.includes('./assets/css/science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1') &&
  worker.includes("'./assets/js/science-algorithm-workbench-v1.js?v=20261218-algorithm-workbench-v1'") &&
  worker.includes("'./assets/css/science-algorithm-workbench-v1.css?v=20261218-algorithm-workbench-v1'"),
  'algorithm workbench runtime and styles must load online and be precached offline');
assert.ok(js.includes("topicId !== 'algorithms'") && js.includes('ALGORITHM_WORKBENCH.render()') && js.includes('ALGORITHM_WORKBENCH.mount(modal)'),
  'algorithm course must replace the old static-array lab with the dedicated workbench');
assert.ok(algorithmWorkbenchCss.includes('.algowb-array-chart') && algorithmWorkbenchCss.includes('.algowb-growth-chart') && algorithmWorkbenchCss.includes('@media(max-width:680px)'),
  'algorithm workbench must include visual traces, complexity growth and responsive layout');
assert.doesNotMatch(algorithmWorkbenchSource,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/,
  'algorithm workbench must be local-only and must not persist or upload learner data');
const mlDecisionSandbox = { window: {} };
vm.runInNewContext(mlDecisionLabSource, mlDecisionSandbox, { filename: 'science-ml-decision-lab-v1.js' });
const mlDecisionApi = mlDecisionSandbox.window.PennyScienceMlDecisionLab;
assert.equal(mlDecisionApi.totalSamples,100,'ML threshold exercise must use a fixed 100-row synthetic teaching set');
const mlDecisionDefault = mlDecisionApi.calculate({threshold:0.5,fpCost:1,fnCost:5}).current;
assert.deepEqual({tp:mlDecisionDefault.tp,fn:mlDecisionDefault.fn,fp:mlDecisionDefault.fp,tn:mlDecisionDefault.tn},
  {tp:25,fn:5,fp:15,tn:55},'default ML confusion matrix must be deterministic and internally consistent');
assert.ok(html.includes('./assets/js/science-ml-decision-lab-v1.js?v=20261218-ml-decision-lab-v1') &&
  html.includes('./assets/css/science-ml-decision-lab-v1.css?v=20261218-ml-decision-lab-v1') &&
  worker.includes("'./assets/js/science-ml-decision-lab-v1.js?v=20261218-ml-decision-lab-v1'") &&
  worker.includes("'./assets/css/science-ml-decision-lab-v1.css?v=20261218-ml-decision-lab-v1'"),
  'ML decision lab assets must be loaded online and precached offline');
assert.ok(js.includes('mlDecisionLabUi') && js.includes('ML_DECISION_LAB.mount(modal)'),
  'ML decision lab must mount inside the real machine-learning course modal');
assert.doesNotMatch(mlDecisionLabSource,/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest/,
  'ML decision lab must not persist or upload learner data');

assert.doesNotThrow(()=>new vm.Script(js,{filename:'science-knowledge-platform-v1.js'}),'science platform module must parse');
assert.doesNotThrow(()=>new vm.Script(wrongReviewSource,{filename:'science-wrong-answer-review-v1.js'}),'wrong-answer review module must parse');
assert.doesNotThrow(()=>new vm.Script(visualSource,{filename:'science-visual-lessons-v1.js'}),'science visual lesson module must parse');
assert.doesNotThrow(()=>new vm.Script(referenceShellSource,{filename:'reference-shell-v4-boot.js'}),'reference shell boot module must parse');
assert.doesNotThrow(()=>new vm.Script(domainSource,{filename:'science-domain-v1.js'}),'science domain module must parse');
assert.doesNotThrow(()=>new vm.Script(evidenceSource,{filename:'science-topic-evidence-v1.js'}),'topic evidence registry must parse');
assert.doesNotThrow(()=>new vm.Script(practiceSource,{filename:'science-practice-bank-v1.js'}),'topic practice bank must parse');
assert.doesNotThrow(()=>new vm.Script(lessonSource,{filename:'science-lesson-content-v1.js'}),'structured lesson content must parse');
assert.doesNotThrow(()=>new vm.Script(lessonProgressSource,{filename:'science-lesson-progress-v1.js'}),'lesson chapter progress module must parse');
assert.doesNotThrow(()=>new vm.Script(artifactSource,{filename:'science-learning-artifacts-v1.js'}),'learning artifact model must parse');
assert.doesNotThrow(()=>new vm.Script(attachmentSource,{filename:'science-evidence-files-v1.js'}),'local evidence attachment store must parse');
assert.doesNotThrow(()=>new vm.Script(zipSource,{filename:'science-zip-archive-v1.js'}),'portable ZIP backup module must parse');
assert.doesNotThrow(()=>new vm.Script(motionLabSource,{filename:'science-motion-lab-v1.js'}),'interactive motion lab must parse');
assert.doesNotThrow(()=>new vm.Script(stoichiometryLabSource,{filename:'science-stoichiometry-lab-v1.js'}),'interactive stoichiometry lab must parse');
assert.doesNotThrow(()=>new vm.Script(conceptLabSource,{filename:'science-concept-labs-v1.js'}),'parameter-driven concept labs must parse');
assert.doesNotThrow(()=>new vm.Script(mlDecisionLabSource,{filename:'science-ml-decision-lab-v1.js'}),'machine-learning decision lab must parse');
assert.doesNotThrow(()=>new vm.Script(algorithmWorkbenchSource,{filename:'science-algorithm-workbench-v1.js'}),'algorithm workbench must parse');
assert.doesNotThrow(()=>new vm.Script(expandedConceptLabSource,{filename:'science-expanded-concept-labs-v1.js'}),'expanded interactive science labs must parse');
assert.doesNotThrow(()=>new vm.Script(expandedConceptLabV2Source,{filename:'science-expanded-concept-labs-v2.js'}),'second tranche of interactive science labs must parse');
assert.doesNotThrow(()=>new vm.Script(explorationQuestsSource,{filename:'science-exploration-quests-v1.js'}),'exploration quest runtime must parse');
assert.doesNotThrow(()=>new vm.Script(climateCaseSource,{filename:'science-climate-case-v1.js'}),'NASA climate data case must parse');
assert.doesNotThrow(()=>new vm.Script(gistempProxySource.replace('export async function onRequest','async function onRequest'),{filename:'functions/api/gistemp.js'}),'NASA GISTEMP proxy must parse');
assert.doesNotThrow(()=>new vm.Script(noaaCo2CaseSource,{filename:'science-noaa-co2-case-v1.js'}),'NOAA CO2 learning case must parse');
assert.doesNotThrow(()=>new vm.Script(noaaCo2ProxySource.replace('export async function onRequest','async function onRequest'),{filename:'functions/api/noaa-global-co2.js'}),'NOAA global CO2 proxy must parse');
assert.doesNotThrow(()=>new vm.Script(dataWorkbenchSource,{filename:'science-data-workbench-v1.js'}),'local data workbench must parse');
assert.ok(html.includes('Penny Science Lab · 全科学知识学习平台'),'document title must identify the new platform');
assert.ok(html.includes('./assets/css/science-knowledge-platform-v1.css?v=20261216-visual-first-v1'),'page must load the platform stylesheet');
assert.ok(html.includes('./assets/css/science-illustrated-lessons-v1.css?v=20261216-guided-visual-v1'),'page must load the illustrated lesson stylesheet');
assert.ok(html.includes('./assets/js/science-visual-lessons-v1.js?v=20261217-curriculum-atlas-v1') && worker.includes("'./assets/js/science-visual-lessons-v1.js?v=20261217-curriculum-atlas-v1'"),'visual figures must be loaded online and precached offline');
assert.ok(visualSource.includes('DNA —转录→ mRNA —翻译→ 多肽链') && visualSource.includes('一阶阶跃响应') && visualSource.includes('NDVI ='),'visual figures must cover core concepts across the disciplines');
assert.ok(js.includes('VISUAL_LESSONS.render(topicId,undefined,{interactive:true})') && js.includes('const visualDeck = (visualUi || dynamicVisualUi)') && js.includes('      visualDeck+'),'every structured topic lesson must place its interactive diagram/model deck before objectives and prose');
assert.ok(js.includes('VISUAL_LESSONS.render(topic.id)') && js.includes('id="skp-visual-atlas"') && js.includes('studio-visual-grid'), 'science home must surface a visual lesson gallery instead of only subject entry cards');
assert.ok(js.includes('VISUAL_LESSONS.render(topic.id, undefined, {interactive:true})') && js.includes('VISUAL_LESSONS.mount(figure)') && js.includes('studio-topic-visual'), 'each subject course card must include a guided visual lesson and mount its step controls');
assert.ok(dynamicVisualApi && dynamicVisualApi.has('data-structures'), 'data-structures must have a registered local dynamic model');
assert.ok(dynamicVisualApi.render('data-structures',{compact:true}).includes('data-dynamic-lab'), 'the dynamic model engine must render a compact, on-demand card preview');
const topicCardSource = js.slice(js.indexOf('function topicCard'),js.indexOf('function render()'));
assert.ok(topicCardSource.includes("dynamicAvailable?'MODEL AVAILABLE':'VISUAL EXPLAINER'") && topicCardSource.includes('data-skp-card-model-host') && topicCardSource.includes('data-skp-card-model='), 'course cards must not label a static figure as a live model and must expose the actual model action');
assert.ok(js.includes("const cardModelToggle=event.target.closest('[data-skp-card-model]')") && js.includes('models.render(topicId,{compact:true})') && js.includes('models.mount(host)'), 'the card model action must lazily render and mount the real local parameter model');
assert.ok(css.includes('.skp-topic-card__model-toggle') && css.includes('.skp-topic-card__model-host[hidden]') && css.includes('@media(max-width:620px)'), 'on-demand card models must have keyboard-visible and mobile styles');
assert.ok(js.includes("VISUAL_LESSONS.render('mechanics', undefined, {interactive:true})") && js.includes('studio-hero-exhibit'), 'science homepage must feature an interactive, subject-linked visual experiment');
assert.ok(js.includes("'visual-atlas':'skp-visual-atlas'") && js.includes("data-skp-scroll=\"visual-atlas\""), 'the primary explore CTA must scroll to the visual atlas, not the research section');
assert.ok(immersiveCss.includes('.studio-hero-exhibit') && immersiveCss.includes('.studio-topic-visual') && immersiveCss.includes('@media(max-width:700px)'), 'immersive visual surfaces must have dedicated responsive styles');
assert.ok(html.includes('./assets/css/science-immersive-studio-v2.css?v=20261217-immersive-studio-v2') && worker.includes("'./assets/css/science-immersive-studio-v2.css?v=20261217-immersive-studio-v2'"), 'immersive science styles must load online and be precached offline');
assert.ok(js.includes('if (EXPLORATION_QUESTS) EXPLORATION_QUESTS.mount('),'measurable exploration missions must mount inside real interactive course lessons');
assert.ok(explorationQuestsSource.includes('POINTS_PER_QUEST = 50') && explorationQuestsSource.includes('data-quest-verify') && explorationQuestsSource.includes('getProgress'),'exploration missions must verify learner results and maintain local progress');

const questSandbox = { window: {} };
vm.runInNewContext(conceptLabSource, questSandbox, { filename: 'science-concept-labs-v1.js' });
vm.runInNewContext(expandedConceptLabSource, questSandbox, { filename: 'science-expanded-concept-labs-v1.js' });
vm.runInNewContext(expandedConceptLabV2Source, questSandbox, { filename: 'science-expanded-concept-labs-v2.js' });
vm.runInNewContext(explorationQuestsSource, questSandbox, { filename: 'science-exploration-quests-v1.js' });
const questApi = questSandbox.window.PennyScienceExplorationQuests;
vm.runInNewContext(algorithmWorkbenchSource, questSandbox, { filename: 'science-algorithm-workbench-v1.js' });
const questAlgorithm = questSandbox.window.PennyScienceAlgorithmWorkbench;
const questAlgorithmInput = {mode:1,size:24,target:17,step:5};
assert.equal(questApi.evaluate('algorithms',questAlgorithm.calculate('algorithms',questAlgorithmInput),questAlgorithmInput),true,
  'the algorithms exploration quest must pass from the real five-step workbench result');
const incompleteAlgorithmInput = Object.assign({},questAlgorithmInput,{step:4});
assert.equal(questApi.evaluate('algorithms',questAlgorithm.calculate('algorithms',incompleteAlgorithmInput),incompleteAlgorithmInput),false,
  'the algorithms exploration quest must not pass before the target is actually reached');
assert.ok(explorationQuestsSource.includes("target: '≤ 5 次命中 17'") && explorationQuestsSource.includes("(result.currentStep || 0) + ' / 5'"),
  'the exploration instrument must display the same five-comparison limit as its verification rule');
vm.runInNewContext(stoichiometryLabSource, questSandbox, { filename: 'science-stoichiometry-lab-v1.js' });
const questStoich = questSandbox.window.PennyStoichiometryLab;
const stoichFixture = questStoich.sampleInput();
assert.equal(questApi.evaluate('reactions',questStoich.analyze(stoichFixture),stoichFixture),true,'chemistry stoichiometry mission must be achievable from its synthetic teaching fixture');
const questLabs = questSandbox.window.PennyScienceConceptLabs;
assert.equal(questApi.missions.length,16,'all 16 interactive science lessons must have a measurable mission');
assert.equal(new Set(questApi.missions.map(mission=>mission.topicId)).size,16,'each interactive lesson must have exactly one distinct mission');
const expandedMissionFixtures = {
  statistics:{n:100,sigma:5},
  energy:{q:600,w:200},
  ml:{trainPct:70,leakage:false},
  systems:{tau:5,time:15},
  functions:{slope:3,intercept:2,x:4},
  mechanics:{speed:20,angleDeg:45,gravity:9.8,progressPct:50},
  electrochem:{zincConcentration:0.1,copperConcentration:10},
  solar:{semiMajorAxis:2,eccentricity:0.5,phaseDeg:0}
};
for (const [topicId,values] of Object.entries(expandedMissionFixtures)) {
  const result=questLabs.calculate(topicId,values);
  assert.equal(questApi.evaluate(topicId,result,values),true,topicId+' mission must be achievable using the published lab model');
}
assert.equal(questApi.getProgress({getItem:()=>null}).totalCount,16,'learner progress denominator must cover all 16 science missions');
assert.ok(js.includes("EXPLORATION_QUESTS.mount(modal, id === 'algorithms' ? ALGORITHM_WORKBENCH : CONCEPT_LABS, STOICH_LAB)"),
  'exploration missions must use the dedicated algorithm engine for the algorithm course while preserving concept labs elsewhere');
assert.ok(explorationQuestsSource.includes("container.querySelector('[data-algorithm-workbench]')") &&
          explorationQuestsSource.includes("target.matches('[data-concept-field], [data-stoich-form] input, [data-algo-field]')") &&
          explorationQuestsSource.includes('result.currentStep <= 5') &&
          algorithmWorkbenchSource.includes('currentStep:step'),
  'the algorithm exploration quest must read the new workbench trace, refresh live on step changes and verify the actual five-step mission');

assert.ok(explorationQuestsCss.includes('.skp-exploration-quest') && explorationQuestsCss.includes('@media(max-width:600px)'),'mission panels must be visually distinct and mobile responsive');
assert.ok(html.includes('./assets/js/science-exploration-quests-v1.js?v=20261217-exploration-quests-v4') && worker.includes("'./assets/js/science-exploration-quests-v1.js?v=20261217-exploration-quests-v4'"),'exploration quest runtime must load online and be available offline');
assert.ok(html.includes('./assets/css/science-exploration-quests-v1.css?v=20261217-exploration-quests-v2') && worker.includes("'./assets/css/science-exploration-quests-v1.css?v=20261217-exploration-quests-v2'"),'exploration quest styles must load online and be available offline');
assert.ok(js.includes('CONCEPT_LABS.render(topicId)') && js.includes('conceptLabUi+') && js.includes('CONCEPT_LABS.mount(modal)'),'interactive topic labs must render and mount in the selected lesson modal');
assert.ok(js.includes("topicId === 'climate' && CLIMATE_CASE") && js.includes('climateCaseUi+') && js.includes("if (id === 'climate' && CLIMATE_CASE) CLIMATE_CASE.mount(modal);"),'NASA GISTEMP real-data case must render and mount inside the climate lesson');
assert.ok(climateCaseSource.includes("const ENDPOINT = '/api/gistemp'") && climateCaseSource.includes('1951—1980') && climateCaseSource.includes('parseCsv'),'climate case must load source-backed observations, declare the baseline, and parse the official data format');
assert.ok(climateCaseCss.includes('.skp-gistemp-chart') && climateCaseCss.includes('@media(max-width:680px)'),'climate case must have responsive chart styling');
assert.ok(js.includes("topicId === 'climate' && NOAA_CO2_CASE") && js.includes('noaaCo2CaseUi+') && js.includes("if (id === 'climate' && NOAA_CO2_CASE) NOAA_CO2_CASE.mount(modal);"),'NOAA global CO2 case must render and mount inside the climate lesson');
assert.ok(noaaCo2CaseSource.includes("const ENDPOINT = '/api/noaa-global-co2'") && noaaCo2CaseSource.includes('meanPpm') && noaaCo2CaseSource.includes('uncertaintyPpm') && noaaCo2CaseSource.includes('ppm'),'NOAA case must parse real annual means and uncertainty as ppm');
assert.ok(noaaCo2CaseCss.includes('.skp-noaa-co2-chart') && noaaCo2CaseCss.includes('@media(max-width:680px)'),'NOAA CO2 case must include responsive visual styling');
assert.ok(noaaCo2ProxySource.includes('https://www.gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.csv') && noaaCo2ProxySource.includes('MAX_RESPONSE_BYTES = 128 * 1024') && noaaCo2ProxySource.includes("redirect: 'manual'"),'NOAA proxy must use a fixed official endpoint and bounded non-redirecting upstream request');
assert.ok(gistempProxySource.includes('https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv') && gistempProxySource.includes('MAX_RESPONSE_BYTES = 256 * 1024') && gistempProxySource.includes("redirect: 'manual'"),'NASA proxy must use a fixed official endpoint and bounded non-redirecting upstream request');
assert.ok(conceptLabSource.includes("['statistics', 'energy', 'ml', 'systems']") && conceptLabSource.includes('data-concept-field') && conceptLabSource.includes('aria-live="polite"'),'four original concept labs must expose parameter controls and accessible live output');
assert.ok(expandedConceptLabSource.includes("['functions', 'mechanics', 'electrochem', 'solar']") && expandedConceptLabSource.includes('P² = a³') && expandedConceptLabSource.includes('能斯特方程') && expandedConceptLabSource.includes('抛体轨迹') && expandedConceptLabSource.includes('dy/dx'),'four additional interactive labs must cover functions, projectile motion, electrochemistry and orbital mechanics');
assert.ok(html.includes('./assets/js/science-expanded-concept-labs-v1.js?v=20261216-expanded-labs-v1') && worker.includes("'./assets/js/science-expanded-concept-labs-v1.js?v=20261216-expanded-labs-v1'"),'expanded interactive labs must load before the science platform and remain available offline');
assert.ok(expandedConceptLabV2Source.includes("['cell', 'ecosystem', 'algorithms', 'climate', 'remote', 'materials', 'stars']") && expandedConceptLabV2Source.includes('translateCodingStrand') && expandedConceptLabV2Source.includes('calculateAlgorithms') && expandedConceptLabV2Source.includes('calculateClimate') && expandedConceptLabV2Source.includes('calculateRemote') && expandedConceptLabV2Source.includes('calculateMaterials') && expandedConceptLabV2Source.includes('calculateStars'),'second tranche must include cell, ecosystem, algorithms, climate, remote sensing, materials and stellar models');
assert.ok(html.includes('./assets/js/science-expanded-concept-labs-v2.js?v=20261216-exploration-stations-v3') && worker.includes("'./assets/js/science-expanded-concept-labs-v2.js?v=20261216-exploration-stations-v3'"),'second tranche of experiments must load before the lesson UI and be precached offline');
assert.ok(html.includes('./assets/css/science-expanded-concept-labs-v2.css?v=20261216-exploration-stations-v3') && worker.includes("'./assets/css/science-expanded-concept-labs-v2.css?v=20261216-exploration-stations-v3'"),'second tranche visual styles must load and remain available offline');
assert.ok(expandedConceptLabV2Css.includes('.skp-concept-sequence-grid') && expandedConceptLabV2Css.includes('.skp-concept-trace-list') && expandedConceptLabV2Css.includes('.skp-remote-chart') && expandedConceptLabV2Css.includes('.skp-material-grain') && expandedConceptLabV2Css.includes('.skp-stars-chart') && expandedConceptLabV2Css.includes('@media(max-width:680px)'),'new learning diagrams need readable, responsive styles');
assert.ok(conceptLabCss.includes('.skp-concept-lab') && conceptLabCss.includes('@media(max-width:680px)'),'concept lab styling must include responsive layout');
assert.ok(html.includes('./assets/js/science-domain-v1.js?v=20261217-learning-graph-v2'),'page must load the domain module');
assert.ok(html.includes('./assets/js/reference-shell-v4-boot.js?v=20261216-science-workspace-guard-v1'),'page must load the science-aware reference shell');
assert.ok(referenceShellSource.includes('window.PennyScienceHub.isActive()'),'delayed astronomy shell must not replace an active science workspace');
assert.ok(referenceShellSource.indexOf('window.PennyScienceHub.isActive()') < referenceShellSource.indexOf('target.innerHTML = html'),'reference shell must check science ownership before replacing #view');
assert.ok(html.includes('./assets/js/science-lesson-progress-v1.js?v=20261216-lesson-progress-v1'),'page must load chapter progress before the lesson UI');
assert.ok(worker.includes("'./assets/js/science-lesson-progress-v1.js?v=20261216-lesson-progress-v1'"),'offline shell must precache the chapter progress module');
assert.ok(html.includes('./assets/js/science-learning-artifacts-v1.js?v=20261215-learning-artifacts-v1'),'page must load the learning artifact model before the platform');
assert.ok(html.includes('./assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1'),'page must load local wrong-answer aggregation before the science platform');
assert.ok(html.includes('./assets/js/science-knowledge-platform-v1.js?v=20261221-router-boundary-v2'),'page must load the platform module');
assert.ok(worker.includes("'./assets/js/science-wrong-answer-review-v1.js?v=20261216-wrong-answer-center-v1'"),'wrong-answer aggregation must be precached for offline review');
assert.ok(html.includes('./assets/css/science-motion-lab-v1.css?v=20261216-motion-lab-v1'),'page must load the motion lab stylesheet');
assert.ok(html.includes('./assets/js/science-motion-lab-v1.js?v=20261216-motion-lab-v1'),'page must load the motion lab before the platform UI');
assert.ok(html.includes('./assets/css/science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1'),'page must load the stoichiometry lab stylesheet');
assert.ok(html.includes('./assets/js/science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1'),'page must load the stoichiometry lab before the platform UI');
assert.ok(html.includes('./assets/css/science-concept-labs-v1.css?v=20261216-concept-labs-v1'),'page must load the interactive concept lab stylesheet');
assert.ok(html.includes('./assets/js/science-concept-labs-v1.js?v=20261216-concept-labs-v1'),'page must load the concept lab module before the platform UI');
assert.ok(html.includes('./assets/js/science-evidence-files-v1.js?v=20261217-evidence-files-24-v1'),'page must load the local attachment store before the platform UI');
assert.ok(html.includes('./assets/js/science-zip-archive-v1.js?v=20261215-zip-archive-v1'),'page must load the offline ZIP archive module before the platform UI');
assert.ok(html.includes('./assets/js/science-topic-evidence-v1.js?v=20261217-curriculum-evidence-v1'),'page must load the topic evidence registry before the platform UI');
assert.ok(html.includes('./assets/js/science-practice-bank-v1.js?v=20261217-curriculum-practice-v1'),'page must load the formative practice bank before the platform UI');
assert.ok(html.includes('./assets/js/science-lesson-content-v1.js?v=20261224-industrial-digital-twin-v2'),'page must load structured lesson content before the platform UI');
assert.ok(html.includes('./assets/css/science-data-workbench-v1.css?v=20261215-data-workbench-v6'),'page must load local data workbench styles');
assert.ok(html.includes('./assets/js/science-data-workbench-v1.js?v=20261215-data-workbench-v6'),'page must load the local data workbench module');
assert.ok(worker.includes("'./assets/css/science-knowledge-platform-v1.css?v=20261216-visual-first-v1'"),'science stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-domain-v1.js?v=20261217-learning-graph-v2'"),'science domain module must be precached');
assert.ok(worker.includes("'./assets/js/science-knowledge-platform-v1.js?v=20261221-router-boundary-v2'"),'science module must be precached');
assert.ok(html.includes('./assets/css/science-climate-case-v1.css?v=20261216-gistemp-case-v1') && worker.includes("'./assets/css/science-climate-case-v1.css?v=20261216-gistemp-case-v1'"),'NASA climate case stylesheet must be loaded and precached');
assert.ok(html.includes('./assets/js/science-climate-case-v1.js?v=20261216-gistemp-case-v1') && worker.includes("'./assets/js/science-climate-case-v1.js?v=20261216-gistemp-case-v1'"),'NASA climate case runtime must be loaded and precached');
assert.ok(html.includes('./assets/css/science-noaa-co2-case-v1.css?v=20261216-noaa-co2-v1') && worker.includes("'./assets/css/science-noaa-co2-case-v1.css?v=20261216-noaa-co2-v1'"),'NOAA CO2 stylesheet must be loaded and precached');
assert.ok(html.includes('./assets/js/science-noaa-co2-case-v1.js?v=20261216-noaa-co2-v1') && worker.includes("'./assets/js/science-noaa-co2-case-v1.js?v=20261216-noaa-co2-v1'"),'NOAA CO2 runtime must be loaded and precached');
assert.ok(worker.includes("'./assets/css/science-motion-lab-v1.css?v=20261216-motion-lab-v1'"),'motion lab stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-motion-lab-v1.js?v=20261216-motion-lab-v1'"),'motion lab module must be precached');
assert.ok(worker.includes("'./assets/css/science-stoichiometry-lab-v1.css?v=20261216-stoichiometry-lab-v1'"),'stoichiometry lab stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-stoichiometry-lab-v1.js?v=20261216-stoichiometry-lab-v1'"),'stoichiometry lab module must be precached');
assert.ok(worker.includes("'./assets/css/science-concept-labs-v1.css?v=20261216-concept-labs-v1'"),'concept lab stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-concept-labs-v1.js?v=20261216-concept-labs-v1'"),'concept lab module must be precached');
assert.ok(worker.includes("'./assets/js/science-topic-evidence-v1.js?v=20261217-curriculum-evidence-v1'"),'topic evidence registry must be precached');
assert.ok(worker.includes("'./assets/js/science-practice-bank-v1.js?v=20261217-curriculum-practice-v1'"),'formative practice bank must be precached');
assert.ok(worker.includes("'./assets/js/science-lesson-content-v1.js?v=20261224-industrial-digital-twin-v2'"),'full science lesson content must be precached for offline study');
assert.ok(worker.includes("'./assets/js/science-learning-artifacts-v1.js?v=20261215-learning-artifacts-v1'"),'learning artifact model must be precached for offline study');
assert.ok(worker.includes("'./assets/js/science-zip-archive-v1.js?v=20261215-zip-archive-v1'"),'offline ZIP backup module must be precached');
assert.ok(worker.includes("'./assets/css/science-data-workbench-v1.css?v=20261215-data-workbench-v6'"),'data workbench stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-data-workbench-v1.js?v=20261215-data-workbench-v6'"),'data workbench module must be precached');
const shellRevision = Number((worker.match(/const CACHE_NAME = 'penny-study-shell-v(\d+)'/) || [])[1]);
assert.ok(Number.isInteger(shellRevision) && shellRevision >= 94,'chapter progress assets must invalidate the previous platform shell');
assert.ok(html.includes('./assets/js/science-studio-shell-v1.js?v=20261217-immersive-studio-v2') && worker.includes("'./assets/js/science-studio-shell-v1.js?v=20261217-immersive-studio-v2'"),'Science Studio runtime must load online and be available offline');
assert.ok(worker.includes("'./assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1'"),'Science Studio styles must be available offline');
assert.ok(worker.includes("'./src/domain/index.js?v=20261215-science-review-v1'"),'existing review scheduler must be cached for offline learning');
assert.ok(worker.includes("'/src/domain/'"),'service worker must serve the local review domain path');
assert.match(manifest.name,/Penny Science Lab/,'installable app name must reflect the cross-disciplinary platform');

for(const id of ['math','physics','chemistry','biology','computer','earth','engineering','space']){
  assert.ok(js.includes("id:'"+id+"'"),'missing discipline '+id);
}
for(const source of ['OpenStax','Jupyter Book','PhET Interactive Simulations','OpenAlex','NASA Exoplanet Archive','PubChem','GBIF','Our World in Data','UCI Machine Learning Repository','NASA Earthdata Search','NOAA Climate Data Online','Materials Project','JupyterLite']){
  assert.ok(js.includes(source),'missing open science source '+source);
}
assert.ok(researchFederationSource.includes('https://api.openalex.org/works?'),'research discovery must query the public OpenAlex works API');
assert.ok(researchFederationSource.includes('https://api.crossref.org/works?'),'research discovery must query Crossref Works');
assert.ok(researchFederationSource.includes('https://www.ebi.ac.uk/europepmc/webservices/rest/search?'),'research discovery must query Europe PMC');
assert.ok(js.includes('PennyScienceResearchFederation') || fs.readFileSync('index.html','utf8').includes('science-research-federation-v1.js'),'science platform must load the federated research module');
assert.ok(js.includes('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'),'PubChem PUG REST must be integrated as a live public API');
assert.ok(js.includes('https://api.gbif.org/v1/occurrence/search'),'GBIF occurrence search must be integrated as a live public API');
assert.ok(js.includes('https://exoplanetarchive.ipac.caltech.edu/TAP/sync'),'NASA TAP query must be generated from the official service');
assert.ok(js.includes('requestEndpoint=definition.endpoint(term)') && js.includes('metadata.map(column=>column&&column.name)'),'NASA TAP requests and result normalization must use the same-origin response and support structured TAP JSON tables');
assert.ok(js.includes("'/api/exoplanet?name='") && js.includes('officialEndpoint'),'NASA Exoplanet Archive must be queried through the same-origin Pages Function while retaining the official TAP source URL');
assert.ok(js.includes('select top 50 pl_name,hostname,pl_rade,pl_masse,ra,dec from ps where default_flag=1'),'NASA TAP query must be bounded and select the default parameter set');
const syntaxRoots = fs.readFileSync('scripts/check-js-syntax.cjs','utf8');
const nasaProxy = fs.readFileSync('functions/api/exoplanet.js','utf8');
const pagesRoutes = JSON.parse(fs.readFileSync('_routes.json','utf8'));
assert.equal(pagesRoutes.version,1,'Pages Functions route manifest must use version 1');
assert.deepEqual(pagesRoutes.include,['/api/*'],'only the API route may invoke Pages Functions');
assert.deepEqual(pagesRoutes.exclude,[],'static page paths must remain served as assets');
assert.ok(nasaProxy.includes("https://exoplanetarchive.ipac.caltech.edu") && nasaProxy.includes('select top ') && nasaProxy.includes('MAX_ROWS = 100'),'NASA proxy must target only the fixed archive host and cap queries at 100 rows');
assert.ok(nasaProxy.includes("request.method !== 'GET'") && nasaProxy.includes('MAX_RESPONSE_BYTES = 512 * 1024') && nasaProxy.includes('setTimeout(() => controller.abort(), 15000)'),'NASA proxy must be read-only and bound method, response size, and upstream duration');
assert.ok(nasaProxy.includes('upper(pl_name) like upper(') && nasaProxy.includes('redirect: \'manual\''),'NASA proxy must validate bounded search terms and disallow upstream redirects');
assert.ok(nasaProxy.includes('upper(hostname)=upper(') && nasaProxy.includes('upper(pl_name) like upper(\'') && nasaProxy.includes('buildNameFilter(name)'), 'NASA host-name searches must not mix similarly numbered systems into a single result set');
assert.ok(js.includes('nameFilter=/^[A-Za-z][A-Za-z0-9. -]*\\d+$/.test(value)'), 'frontend provenance query and server-side ADQL must use the same exact-host matching semantics');

assert.ok(nasaProxy.includes('cf: { cacheTtl: 300, cacheEverything: true }'),'NASA upstream queries must use a short, bounded edge cache');
assert.ok(nasaProxy.includes('TextEncoder().encode(raw).byteLength'),'NASA proxy response size must be checked in UTF-8 bytes, not JavaScript character count');
assert.ok(syntaxRoots.includes('"functions"'),'shared JS syntax gate must parse deployed Pages Functions');

assert.ok(js.includes("url.searchParams.set('hasCoordinate','true')") && js.includes("url.searchParams.set('limit',String(limit))") && js.includes("url.searchParams.set('offset',String(offset))") && js.includes('Math.min(300,100000-offset'),'GBIF search must constrain coordinates, dynamic page size, and safe offsets');
assert.ok(js.includes('MolecularFormula,MolecularWeight,IUPACName'),'PubChem query must select defined chemical properties');
assert.ok(js.includes('DATA_CACHE_TTL = 6 * 60 * 60 * 1000'),'scientific API results must use bounded six-hour caching');
assert.ok(js.includes("const spacing=source==='pubchem'?1000:500") && js.includes('openDataFetchQueue'),'public data API requests must be serialized and rate spaced');
assert.ok(js.includes('setTimeout(()=>controller.abort(),20000)'),'public data API requests must have a bounded timeout');
assert.ok(js.includes("td.textContent=value===null||value===undefined||value===''?'—':String(value)"),"external dataset values must be rendered as text, not HTML");
assert.ok(js.includes('data-skp-export-open-data') && js.includes('exportOpenDataCsv'),'live query results must be exportable as CSV');
assert.ok(js.includes('openDataRequestId') && js.includes('requestId===openDataRequestId'),'only the latest open-data query may update the result panel');
assert.ok(js.includes('function safeOpenDataHref') && js.includes("url.protocol==='https:'") && js.includes('allowedHosts.includes(url.hostname)'),'cached data-source links must be HTTPS and host allowlisted');
assert.ok(js.includes('openDataHostPolicy(result.source)'),'live API and documentation links must be selected from source-specific host policies');
assert.ok(js.includes('https://techdocs.gbif.org/en/openapi/v1/occurrence') && js.includes('https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest'),'failed live queries must expose official source documentation');
assert.ok(js.includes('浏览器跨源限制或数据源限流'),'failed live queries must explain browser/network/rate-limit failure modes');
assert.ok(js.includes('maxAgeMs=6*60*60*1000'),'research searches must be cached for six hours');
assert.ok(js.includes("title.textContent=item.title||'未提供标题'") && js.includes("meta.textContent=[") && js.includes("card.append(sourceLine,title,meta,link)"),'untrusted research metadata must be inserted as text nodes');
assert.ok(researchFederationSource.includes("url.protocol==='https:'"),'external research result links must reject non-HTTPS protocols');
assert.ok(js.includes('localStorage.setItem(STORE_KEY'),'learning progress must persist locally');
assert.ok(js.includes('validIds.has(id)'),'local mastery records must reject unknown topic identifiers');
assert.ok(js.includes('data-skp-complete'),'learner can record topic completion');
assert.ok(js.includes('data-skp-review') && js.includes('recordTopicReview'),'learners must be able to self-rate active recall');
assert.ok(js.includes('nextReviewDate') && js.includes('replayFsrsShadow') && js.includes('fsrsRatingFromQuality'),'science reviews must reuse the existing scheduler and FSRS-6 shadow');
assert.ok(js.includes('FSRS-6 影子估算') && js.includes('不参与排期'),'the FSRS shadow estimate must not be presented as the live due-date authority');
assert.ok(js.includes('store.items.length>=DOMAIN.MAX_EXPERIMENTS'),'experiment notebook must not silently evict old evidence records');
assert.ok(js.includes('stateStorageLocked') && js.includes('data-skp-export-state-recovery') && js.includes("stateRecoveryReason = 'storage-write-failed'"),'corrupt or unwritable learner state must be write-protected and recoverable');
assert.ok(js.includes('stateRecoveryReason = \'review-entry-invalid\''),'malformed review entries must lock the science learning archive');
assert.ok(js.includes('slice(-100)'),'science topic review history must have a bounded 100-entry retention limit');
assert.ok(js.includes("import(REVIEW_DOMAIN_URL)"),'science reviews must dynamically reuse the repository domain module');
assert.ok(js.includes('DOMAIN.buildPath') && js.includes('DOMAIN.connectionsFor'),'UI must use the graph domain instead of hard-coded path guesses');
assert.ok(js.includes('function renderDailyPlan') && js.includes('id="skp-plan-minutes"') && js.includes('skp-daily-task-list'),'daily planner must render an editable, evidence-led local study queue');
assert.ok(domainSource.includes('function buildDailyPlan') && domainSource.includes('minutesAvailable'),'daily planner must use a deterministic domain rule engine');
assert.ok(css.includes('.skp-daily-plan') && css.includes('.skp-daily-task--review') && css.includes('@media(max-width:620px)'),'daily learning queue must have responsive and task-state styles');
assert.ok(js.includes('EVIDENCE.get(id)') && js.includes('skp-topic-evidence') && evidenceSource.includes('review-needed'),'each topic modal must distinguish cited reference sources from human-reviewed content');
assert.ok(js.includes('renderTopicQuiz(id)') && js.includes('recordTopicQuizAttempt') && js.includes('skp-quiz-feedback'),'topic modal must run an answer-checked practice flow with a feedback panel');
assert.ok(js.includes('data-skp-quiz-wrong-filter') && js.includes('data-skp-question-wrong') && js.includes('aria-pressed'),'topic quiz must filter questions with previously incorrect saved attempts');
assert.ok(js.includes("card.hidden=nextActive&&card.dataset.skpQuestionWrong!=='true'") && js.includes('当前仅显示有过错误作答记录的题目'),'wrong-answer filter must hide and restore question cards with an announced state');
assert.ok(js.includes('renderTopicLesson(id)') && js.includes('skp-course-cockpit') && js.includes('LEARNING MISSION /') && js.includes('skp-course-visual-deck') && js.includes('lesson.sections.map'),'subject explorer must lead into the complete visual lesson cockpit and its real chapter content, not a prose overview panel');
assert.ok(js.includes('LESSON_PROGRESS.get(topicId, lesson.sections.length)') && js.includes('data-skp-lesson-section-toggle') && js.includes('data-skp-lesson-next'),'lesson UI must expose persisted section-level completion and resume actions');
assert.ok(js.includes('data-skp-course-progress') && css.includes('.skp-lesson-progress') && css.includes('.skp-lesson-section-check'),'course cards and lesson progress controls must have visible responsive progress states');
const lessonProgressSandbox={window:{}};
vm.runInNewContext(lessonProgressSource,lessonProgressSandbox,{filename:'science-lesson-progress-v1.js'});
assert.equal(lessonProgressSandbox.window.PennyScienceLessonProgress.version,'1.0.0','chapter progress module version must be explicit');
assert.ok(js.includes("root.querySelectorAll('[data-skp-subject]')") && js.includes('showSubject(button.dataset.skpSubject)'),'subject cards must bind their course navigation action after each workspace render');
assert.ok(js.includes('MOTION_LAB.render()') && js.includes('MOTION_LAB.mount(modal)'),'mechanics lesson must render and mount the interactive motion lab');
assert.ok(js.includes('STOICH_LAB.render()') && js.includes('STOICH_LAB.mount(modal)'),'reaction stoichiometry lesson must render and mount the calculator');
const motionLabSandbox = {window:{}};
vm.runInNewContext(motionLabSource,motionLabSandbox,{filename:'science-motion-lab-v1.js'});
const motionLab = motionLabSandbox.window.PennyMotionLab;
assert.equal(motionLab.version,'1.0.0','motion lab module version must be explicit');
const motionResult = motionLab.analyze([{time:0,position:0},{time:1,position:1.5},{time:2,position:6},{time:3,position:13.5}]);
assert.ok(Math.abs(motionResult.acceleration-3)<1e-9,'motion lab must recover a known constant acceleration');
assert.ok(motionLab.render().includes('data-motion-lab'),'mechanics lesson must expose the live local data-entry interface');

assert.doesNotThrow(()=>new vm.Script(calculusTangentSource,{filename:'science-calculus-tangent-lab-v1.js'}),'calculus tangent lab must parse');
const calculusSandbox={window:{}};
vm.runInNewContext(calculusTangentSource,calculusSandbox,{filename:'science-calculus-tangent-lab-v1.js'});
const calculusLab=calculusSandbox.window.PennyScienceCalculusLab;
assert.equal(calculusLab.version,'1.0.0','calculus lab version must be explicit');
const calculusDefault=calculusLab.compute({a:.8,b:.4,c:0,x0:.5,h:1});
assert.ok(Math.abs(calculusDefault.derivative-1.2)<1e-10,'analytic derivative must be 2ax+b');
assert.ok(Math.abs(calculusDefault.secant-2)<1e-10,'forward secant slope must follow the difference quotient');
assert.ok(Math.abs(calculusDefault.signedError-.8)<1e-10,'quadratic forward-difference error must equal a*h');
const calculusSmallStep=calculusLab.compute({a:.8,b:.4,c:0,x0:.5,h:.1});
assert.ok(Math.abs(calculusSmallStep.secant-1.28)<1e-10,'smaller h must approach the tangent slope');
assert.ok(calculusSmallStep.absoluteError<calculusDefault.absoluteError/9,'reducing h by ten must reduce this quadratic difference error by ten');
const calculusLinear=calculusLab.compute({a:0,b:-2,c:2,x0:1.2,h:.7});
assert.ok(Math.abs(calculusLinear.secant-calculusLinear.derivative)<1e-10,'linear functions have equal secant and tangent slopes');
assert.ok(calculusLab.render().includes('data-calculus-lab'),'calculus course must expose the live secant-to-tangent experiment');
assert.ok(calculusTangentCss.includes('.pcl-chart') && calculusTangentCss.includes('@media(max-width:760px)'),'calculus lab must include chart and mobile styles');
assert.ok(js.includes('CALCULUS_LAB.render()') && js.includes('CALCULUS_LAB.mount(modal)'),'calculus lab must mount in its actual lesson');

assert.doesNotThrow(()=>new vm.Script(evolutionSelectionSource,{filename:'science-evolution-selection-lab-v1.js'}),'evolution selection lab must parse');
const evolutionSandbox={window:{}};
vm.runInNewContext(evolutionSelectionSource,evolutionSandbox,{filename:'science-evolution-selection-lab-v1.js'});
const evolutionLab=evolutionSandbox.window.PennyScienceEvolutionLab;
assert.equal(evolutionLab.version,'1.0.0','evolution lab version must be explicit');
const noForces=evolutionLab.simulate({initialA:.31,selection:0,mutation:0,shiftGeneration:40,generations:80});
assert.ok(Math.abs(noForces.final.pA-.31)<1e-12,'without selection or mutation, allele frequency remains stable');
const environmentalShift=evolutionLab.simulate({initialA:.35,selection:.2,mutation:.001,shiftGeneration:35,generations:80});
assert.ok(environmentalShift.rows[34].pA>.9,'A frequency rises while A is favored');
assert.ok(environmentalShift.rows[80].pA<environmentalShift.rows[34].pA,'A frequency falls after environment starts favoring a');
assert.equal(environmentalShift.rows[34].favorsA,true);
assert.equal(environmentalShift.rows[35].favorsA,false);
assert.ok(environmentalShift.final.heterozygosity>0,'mutation maintains non-zero genetic variation');
assert.ok(evolutionLab.render().includes('data-evolution-lab'),'evolution course must expose the population genetics simulator');
assert.ok(evolutionSelectionCss.includes('.pel-chart') && evolutionSelectionCss.includes('@media(max-width:760px)'),'evolution lab must include responsive chart styles');
assert.ok(js.includes('EVOLUTION_LAB.render()') && js.includes('EVOLUTION_LAB.mount(modal)'),'evolution lab must mount in its actual course');



assert.doesNotThrow(()=>new vm.Script(statisticsSamplingSource,{filename:'science-statistics-sampling-lab-v1.js'}),'statistics sampling lab must parse');
const samplingSandbox={window:{}};
vm.runInNewContext(statisticsSamplingSource,samplingSandbox,{filename:'science-statistics-sampling-lab-v1.js'});
const samplingLab=samplingSandbox.window.PennyScienceSamplingLab;
assert.equal(samplingLab.version,'1.0.0','statistics sampling lab version must be explicit');
assert.equal(samplingLab.mean(samplingLab.population.all),50,'synthetic finite population must have the declared mean');
assert.equal(samplingLab.mean(samplingLab.population.groupA),40,'group A mean must be transparent and correct');
assert.equal(samplingLab.mean(samplingLab.population.groupB),65,'group B mean must be transparent and correct');
const randomSampling=samplingLab.simulate({strategy:'srs',sampleSize:30,repetitions:1000,seed:20261218});
const convenienceSampling=samplingLab.simulate({strategy:'convenience',sampleSize:30,repetitions:1000,seed:20261218});
assert.ok(Math.abs(randomSampling.bias)<0.3,'simple random sampling should center near the finite-population mean');
assert.ok(convenienceSampling.bias>14.5 && convenienceSampling.bias<15.5,'convenience sampling from group B must expose the known selection bias');
assert.ok(convenienceSampling.coverage<0.02,'biased frame intervals should rarely cover the full-population mean');
assert.equal(randomSampling.meanOfMeans,samplingLab.simulate({strategy:'srs',sampleSize:30,repetitions:1000,seed:20261218}).meanOfMeans,'simulation must be deterministic for a fixed seed');
assert.ok(samplingLab.render().includes('data-sampling-lab'),'statistics course must expose the interactive sampling interface');
assert.ok(statisticsSamplingCss.includes('.psl-chart') && statisticsSamplingCss.includes('@media(max-width:720px)'),'sampling lab must provide chart and mobile styling');
assert.ok(js.includes('STATISTICS_LAB.render()') && js.includes('STATISTICS_LAB.mount(modal)'),'statistics lab must be mounted in its actual course');

const stoichiometrySandbox = {window:{}};
vm.runInNewContext(stoichiometryLabSource,stoichiometrySandbox,{filename:'science-stoichiometry-lab-v1.js'});
const stoichiometryLab = stoichiometrySandbox.window.PennyStoichiometryLab;
assert.equal(stoichiometryLab.version,'1.0.0','stoichiometry lab version must be explicit');
const stoichiometryResult = stoichiometryLab.analyze(stoichiometryLab.sampleInput());
assert.equal(stoichiometryResult.limitingReagent,'A','known hydrogen/oxygen teaching fixture must identify the limiting input');
assert.ok(Math.abs(stoichiometryResult.productMoles-stoichiometryResult.molesA)<1e-10,'theoretical product must follow the limiting stoichiometric extent');
assert.ok(stoichiometryLab.render().includes('data-stoich-lab'),'chemistry lesson must expose the interactive stoichiometry form');
assert.ok(Math.abs(stoichiometryResult.theoreticalProductMass-35.744047619)<1e-7,'known sample must yield the correct theoretical product mass');
const highYield = stoichiometryLab.analyze({...stoichiometryLab.sampleInput(),actualProductMass:36});
assert.ok(highYield.actualYieldPercent>100,'measured yield above 100 percent must remain visible for diagnosis');
assert.ok(stoichiometryLabCss.includes('@media(max-width:680px)'),'stoichiometry lab must include responsive mobile styles');
const lessonSandbox = { window: {}, URL };
vm.runInNewContext(lessonSource, lessonSandbox, { filename:'science-lesson-content-v1.js' });
assert.equal(lessonSandbox.window.PennyScienceLessons.validate().valid,true,lessonSandbox.window.PennyScienceLessons.validate().errors.join(', '));
assert.equal(lessonSandbox.window.PennyScienceLessons.validate().count,24,'all 24 course topics must have full lesson content');
assert.ok(lessonSandbox.window.PennyScienceLessons.lessons.every(lesson=>lesson.sections.length===3 && lesson.example && lesson.activity && lesson.reviewStatus==='review-needed'),'all 24 courses must have three full sections, examples, activities and pending-review labels');
const projectSandbox = {window:{localStorage:{getItem:()=>null,setItem:()=>{}},URL,Blob},URL,Blob};
vm.runInNewContext(evidenceSource,projectSandbox,{filename:'science-topic-evidence-v1.js'});
vm.runInNewContext(projectStudioSource,projectSandbox,{filename:'science-project-studio-v1.js'});
const projectApi = projectSandbox.window.PennyScienceProjects;
assert.equal(projectApi.validate().valid,true,projectApi.validate().errors.join(', '));
assert.equal(projectApi.validate().count,4,'project studio must provide four cross-disciplinary project briefs');
assert.ok(projectApi.projects.every(project=>project.phases.length>=4 && project.relatedTopics.includes(project.topicId) && project.boundaries.length>=2),'every project must include staged work, course links and explicit boundaries');
assert.ok(projectStudioCss.includes('.skp-project-card-grid') && projectStudioCss.includes('@media(max-width:760px)'),'project studio must have responsive discovery cards and mobile layout');
assert.ok(js.includes('PROJECT_STUDIO.renderForTopic(topicId)') && js.includes('PROJECT_STUDIO.renderCards()') && js.includes('PROJECT_STUDIO.mount(modal)'),'project briefs must be wired into discovery and course detail views');
assert.ok(html.includes('science-project-studio-v1.js?v=20261221-project-evidence-recheck-v1') && worker.includes("science-project-studio-v1.js?v=20261221-project-evidence-recheck-v1") && worker.includes("science-project-studio-v1.css?v=20261221-project-evidence-v2"),'project studio must load and precache for offline access');
const zipSandbox = {window:{Blob,TextEncoder,Uint8Array,Uint32Array,DataView,ArrayBuffer,Date,Promise}};
vm.runInNewContext(zipSource,zipSandbox,{filename:'science-zip-archive-v1.js'});
const zipApi = zipSandbox.window.PennyScienceZipArchive;
assert.equal(zipApi.version,'1.0.0');
assert.ok(js.includes('async function exportLearningBackup') && js.includes('data-skp-export-backup'),'portfolio must expose full binary backup download');
assert.ok(css.includes('.skp-portfolio-export-actions'),'portfolio must style JSON and ZIP export actions');
const attachmentSandbox = {window:{}};
vm.runInNewContext(attachmentSource,attachmentSandbox,{filename:'science-evidence-files-v1.js'});
const attachmentApi = attachmentSandbox.window.PennyScienceEvidenceFiles;
assert.equal(attachmentApi.version,'1.1.0');
const attachmentTopicIds=['functions','statistics','calculus','mechanics','energy','circuits','reactions','electrochem','kinetics','cell','ecosystem','evolution','algorithms','ml','data-structures','climate','remote','hydrology','materials','systems','fuelcell','solar','stars','exoplanets'];
assert.ok(attachmentTopicIds.every(topicId=>attachmentSource.includes("'"+topicId+"'")),'local evidence attachment store must recognize all 24 course topics');
assert.ok(attachmentApi.limits.maxFileBytes===8*1024*1024 && attachmentApi.limits.maxFilesPerTopic===5,'evidence attachment limits must be enforced');
assert.ok(js.includes('renderEvidenceFileManager') && js.includes('handleEvidenceFileUpload') && js.includes('handleEvidenceFileAction'),'lesson and portfolio views must expose local evidence attachment operations');
assert.ok(css.includes('.skp-evidence-file-manager') && css.includes('.skp-evidence-file-row'),'local evidence attachment manager must have responsive styles');
const artifactSandbox = {window:{}};
vm.runInNewContext(artifactSource,artifactSandbox,{filename:'science-learning-artifacts-v1.js'});
const artifactModel = artifactSandbox.window.PennyScienceArtifacts;
assert.equal(artifactModel.version,'1.0.0');
assert.equal(artifactModel.criteria.length,4,'learning portfolio must contain four self-assessment criteria');
assert.ok(js.includes('readLearningArtifacts') && js.includes('saveLearningArtifact') && js.includes('data-skp-artifact-action'),'lesson view must persist and operate on learning portfolio records');
assert.ok(js.includes('function renderPortfolioPage') && js.includes('applyPortfolioFilters') && js.includes('exportLearningPortfolio'),'science hub must expose the searchable cross-disciplinary portfolio and complete export path');
assert.ok(artifactSource.includes("reviewerStatus:'not-reviewed'"),'learner submission must never imply expert review');
assert.ok(css.includes('.skp-lesson-artifact') && css.includes('.skp-artifact-rubric-item'),'learning portfolio must have a responsive styled form and rubric');
assert.ok(css.includes('.skp-full-lesson') && css.includes('.skp-lesson-example') && css.includes('.skp-lesson-activity'),'full lesson view must style explanations, worked examples and practical activities');
assert.ok(practiceSource.includes('review-needed') && practiceSource.includes('exactly-four-options-required') && practiceSource.includes('all-four-cognitive-levels-required'),'formative question bank must validate four cognitive levels and remain explicitly unreviewed');
const practiceSandbox={window:{},URL};
vm.runInNewContext(evidenceSource,practiceSandbox,{filename:'science-topic-evidence-v1.js'});
vm.runInNewContext(practiceSource,practiceSandbox,{filename:'science-practice-bank-v1.js'});
const practiceValidation=practiceSandbox.window.PennySciencePractice.validate();
const evidenceValidation=practiceSandbox.window.PennyScienceEvidence.validate();
assert.equal(evidenceValidation.valid,true,evidenceValidation.errors.join(', '));
assert.equal(evidenceValidation.count,24,'evidence registry must cover all 24 courses');
assert.equal(practiceValidation.valid,true,practiceValidation.errors.join(', '));
assert.equal(practiceValidation.count,24,'practice sets must cover all 24 topics');
assert.equal(practiceValidation.questionCount,96,'each course must contain four cognitive levels');
assert.ok(js.includes('PRACTICE.getQuestion') && js.includes('data-skp-question-id') && js.includes('data-question-level'),'topic assessment must submit and track each question individually');
assert.ok(css.includes('.skp-quiz-question-card') && css.includes('.skp-quiz-progress'),'four-level practice set must expose progress and per-question feedback');
assert.ok(css.includes('.skp-topic-quiz') && css.includes('.skp-quiz-option:focus-within'),'topic quiz controls must have visible focus and responsive presentation');
assert.ok(js.includes('DOMAIN.normalizeExperiment') && js.includes('EXPERIMENT_KEY'),'lab records must use the domain schema and a separate storage key');
assert.ok(js.includes('store.locked'),'invalid experiment records must be write-protected');
assert.ok(js.includes('data-skp-export-experiments'),'experiment records must have an export path');
assert.ok(js.includes('document.querySelectorAll(\'.skp-modal-backdrop\').forEach'),'opening a related concept must not stack stale dialogs');
assert.ok(dataWorkbenchCss.includes('.pdw-workbench') && dataWorkbenchCss.includes('.pdw-metrics') && dataWorkbenchCss.includes('.pdw-bar-fill') && dataWorkbenchCss.includes('.pdw-filter-row') && dataWorkbenchCss.includes('.pdw-provenance-list') && dataWorkbenchCss.includes('.pdw-correlation-table') && dataWorkbenchCss.includes('.pdw-diagnostics-panel') && dataWorkbenchCss.includes('.pdw-diagnostic-table') && dataWorkbenchCss.includes('@media(max-width:520px)'), 'local data workbench must include responsive dataset, chart and metric styles');
assert.ok(dataWorkbenchSource.includes('function parseCsv') && dataWorkbenchSource.includes('function parseJson') && dataWorkbenchSource.includes('function analyzeDataset') && dataWorkbenchSource.includes('function buildHistogram') && dataWorkbenchSource.includes('function toCsv'), 'local workbench must parse, validate, analyze, visualize and export datasets');
assert.ok(dataWorkbenchSource.includes('LOCAL ONLY') && dataWorkbenchSource.includes('file.text()') && !dataWorkbenchSource.includes('fetch('), 'local imported datasets must not be uploaded or sent to remote APIs');
assert.ok(dataWorkbenchSource.includes('加载模拟示例数据') && dataWorkbenchSource.includes('不是实测数据或官方数据库记录'), 'empty data workspace must offer a clearly labelled synthetic sample walkthrough');
assert.ok(dataWorkbenchSource.includes('const formulaLike =') && dataWorkbenchSource.includes('test(text)'), 'CSV export must mitigate spreadsheet formulas and control-character prefixes');
assert.ok(dataWorkbenchSource.includes('安全导出当前视图 CSV'), 'CSV export action must identify the filtered working view without claiming automatic data cleaning');
assert.ok(dataWorkbenchSource.includes('penny-science:import-dataset') && dataWorkbenchSource.includes('function importExternalDataset'), 'local workbench must receive supported public API records via the dataset import event');
assert.ok(dataWorkbenchSource.includes("['openalex', 'pubchem', 'gbif', 'exoplanet', 'usgs']"), 'NASA Exoplanet Archive and USGS must be allowed sources for local workbench import');
assert.ok(js.includes('data-skp-import-open-data') && js.includes('data-skp-import-research') && js.includes("source:'federated-research'") && researchFederationSource.includes("source:'openalex'"), 'federated research, PubChem and GBIF results must expose a workbench import action');
assert.ok(dataWorkbenchSource.includes('function filterRows') && dataWorkbenchSource.includes('function removeDuplicateRows') && dataWorkbenchSource.includes('function trimRows'), 'workbench must filter data and provide reversible cleaning primitives');
assert.ok(dataWorkbenchSource.includes('function correlationMatrix') && dataWorkbenchSource.includes('Pearson r'), 'workbench must provide pairwise multivariate correlation analysis');
assert.ok(dataWorkbenchSource.includes('Record licence') || js.includes('Record licence'), 'GBIF record licence metadata must be preserved on import');
assert.ok(dataWorkbenchSource.includes('function detectOutliers') && dataWorkbenchSource.includes('function imputeMissingWithMedian') && dataWorkbenchSource.includes('function dropRowsWithMissing'), 'workbench must provide explicit missing-value and IQR diagnostic policies');
assert.ok(dataWorkbenchSource.includes("qualitySampleButton.dataset.pdwAction = 'quality-sample'") && dataWorkbenchSource.includes('数据质量诊断示例（模拟）'), 'the workbench must provide a clearly labelled synthetic quality-diagnostics walkthrough');
assert.ok(dataWorkbenchSource.includes('完整工作副本，不受上方筛选条件影响'), 'data cleaning scope must be explicit and consistent with its apply-to-working-copy actions');

assert.ok(dataWorkbenchSource.includes('Tukey 1.5×IQR / 3×IQR') && dataWorkbenchSource.includes('IQR 标记异常行'), 'outlier detection must explain its Tukey fences and distinguish flags from automatic deletion');
assert.ok(dataWorkbenchSource.includes('isNumericIdentifier(column.name)'), 'identifier-like columns must be excluded from median imputation and outlier analysis');
assert.ok(js.includes('data-skp-gbif-next') && js.includes('data-skp-gbif-batch') && js.includes('pageLimit'), 'GBIF search must expose paging and bounded batch collection');
assert.ok(js.includes('Math.min(300,100000-offset') && js.includes('Math.min(1000,5000'), 'GBIF retrieval must respect the per-page API limit and bounded workbench batch cap');
assert.ok(js.includes('result.rows.length<5000') && js.includes('offset+result.rows.length>=100000'), 'GBIF result collection must respect the workbench row cap and API offset ceiling');


assert.ok(css.includes('.skp-subject-grid') && css.includes('.skp-research-form') &&
  css.includes('.skp-edge-list') && css.includes('.skp-experiment-record') &&
  css.includes('.skp-review-buttons') && css.includes('.skp-due-topic') &&
  css.includes('@media(max-width:520px)'),'platform must provide distinct graph, notebook, review and mobile layouts');

// Execute the pure domain module in isolation and test the actual graph algorithms
// and experiment validation rules, not only the existence of their source strings.
const sandbox = { window:{}, URL };
vm.runInNewContext(domainSource,sandbox,{filename:'science-domain-v1.js'});
const domain = sandbox.window.PennyScienceDomain;
assert.ok(domain,'domain module must publish its API');

const ids = ['functions','statistics','mechanics','energy','reactions','electrochem',
  'cell','ecosystem','algorithms','ml','climate','remote','materials','systems','solar','stars','calculus','circuits','kinetics','evolution','data-structures','hydrology','fuelcell','exoplanets'];
const nodes = ids.map(id=>({id}));
const graphCheck = domain.validateGraph(nodes);
assert.equal(graphCheck.valid,true,'the curated prerequisite graph must be valid');
assert.equal(graphCheck.nodeCount,24,'graph must cover all 24 course concepts');
assert.equal(graphCheck.edgeCount,25,'graph must expose 25 typed relationships');

const mlPath = domain.buildPath('ml',nodes);
assert.equal(mlPath.valid,true,'ML learning path must be generated');
assert.deepEqual(Array.from(mlPath.steps,step=>step.id),['statistics','algorithms','ml'],
  'statistics and algorithms must precede machine learning');
const remotePath = domain.buildPath('remote',nodes);
assert.deepEqual(Array.from(remotePath.steps,step=>step.id),['functions','remote'],
  'functions must precede remote-sensing analysis');
assert.ok(domain.connectionsFor('electrochem',nodes).some(edge=>edge.type==='application'&&edge.to.id==='materials'),
  'electrochemistry must connect to materials engineering');

const cycle = domain.validateGraph([{id:'a'},{id:'b'}],[
  {from:'a',to:'b',type:'prerequisite',label:'a before b'},
  {from:'b',to:'a',type:'prerequisite',label:'b before a'}
]);
assert.equal(cycle.valid,false,'prerequisite cycles must be rejected');
assert.ok(cycle.errors.includes('prerequisite-cycle'),'cycle diagnosis must be explicit');
const dangling = domain.validateGraph([{id:'a'}],[{from:'a',to:'missing',type:'connection'}]);
assert.equal(dangling.valid,false,'relationships to missing concepts must be rejected');

const draft = {
  title:'Temperature response experiment',
  subjectId:'physics',
  question:'How does temperature affect resistance?',
  hypothesis:'Resistance changes with temperature.',
  independentVariable:'Temperature (°C)',
  dependentVariable:'Resistance (Ω)',
  controlVariables:'Same sample and measurement current',
  method:'Measure resistance at controlled temperature steps.',
  observation:'Record each stabilized reading.',
  conclusion:'Compare observed trend against the hypothesis.',
  uncertainty:'Instrument resolution and thermal lag.',
  sourceUrl:'https://example.org/dataset'
};
const normalized = domain.normalizeExperiment(draft,['physics'],'2026-12-15T00:00:00.000Z');
assert.equal(normalized.valid,true,'complete experiment record must validate');
assert.equal(normalized.record.schemaVersion,1,'experiment records must be versioned');
assert.equal(normalized.record.sourceUrl,'https://example.org/dataset','HTTPS provenance must be normalized');
assert.equal(domain.normalizeExperiment({...draft,subjectId:'unknown'},['physics']).error,'subject-invalid',
  'experiment subject must be drawn from the supported disciplines');
assert.equal(domain.normalizeExperiment({...draft,sourceUrl:'http://example.org'},['physics']).error,'source-url-must-be-https',
  'non-HTTPS provenance links must be rejected');
assert.equal(domain.normalizeExperiment({...draft,conclusion:''},['physics']).error,'required-fields-missing',
  'records without an evidence-based conclusion must be rejected');
const many = Array.from({length:55},(_,index)=>({...normalized.record,id:'exp-'+index}));
assert.equal(domain.normalizeExperimentList(many,['physics']).length,50,
  'local experiment archive must enforce its 50-record bound');
assert.equal(domain.normalizeExperimentList([{...normalized.record,subjectId:'unknown'}],['physics']).length,0,
  'imported experiment records must reject unknown disciplines');

(async function validateSharedReviewScheduler() {
  const scheduler = await import(pathToFileURL(path.resolve('src/domain/index.js')).href);
  const first = scheduler.nextReviewDate({
    reviewedAt:'2026-12-15T00:00:00.000Z',
    quality:4,
    previousIntervalDays:0
  });
  assert.equal(first.intervalDays,1,'first successful science review must use the shared one-day starter interval');
  const second = scheduler.nextReviewDate({
    reviewedAt:'2026-12-16T00:00:00.000Z',
    quality:4,
    previousIntervalDays:first.intervalDays
  });
  assert.equal(second.intervalDays,3,'the shared live scheduler should expand a repeated good recall interval');
  const lapse = scheduler.nextReviewDate({
    reviewedAt:'2026-12-19T00:00:00.000Z',
    quality:1,
    previousIntervalDays:3
  });
  assert.equal(lapse.intervalDays,1,'a failed recall must return to the shared one-day interval');
  assert.equal(scheduler.fsrsRatingFromQuality(1),1,'forgotten recall must map to FSRS Again');
  assert.equal(scheduler.fsrsRatingFromQuality(3),2,'difficult recall must map to FSRS Hard');
  assert.equal(scheduler.fsrsRatingFromQuality(4),3,'good recall must map to FSRS Good');
  assert.equal(scheduler.fsrsRatingFromQuality(5),4,'easy recall must map to FSRS Easy');
  const shadow = scheduler.replayFsrsShadow([
    {at:Date.parse('2026-12-15T00:00:00.000Z'),rating:3},
    {at:Date.parse('2026-12-16T00:00:00.000Z'),rating:4},
    {at:Date.parse('2026-12-19T00:00:00.000Z'),rating:3}
  ]);
  assert.ok(shadow && shadow.intervalDays>=1,'FSRS-6 shadow replay must return a nonzero research estimate');
  console.log('Penny Science Platform integration, prerequisite graph, experiment schema, shared live scheduler, FSRS-6 shadow and offline-shell checks passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
