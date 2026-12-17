const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const css = read('assets/css/science-visual-first-home-v2.css');
const sw = read('service-worker.js');
const workbenchCss = read('assets/css/science-workbench-layout-v3.css');
const workbenchJs = read('assets/js/science-workbench-layout-v3.js');
const dynamicCss = read('assets/css/science-dynamic-visual-engine-v1.css');
const dynamicJs = read('assets/js/science-dynamic-visual-engine-v1.js');
const scienceRuntime = read('assets/js/science-knowledge-platform-v1.js');
const dynamicNetworkJs = read('assets/js/science-knowledge-network-v1.js');
const cacheRevision = Number(sw.match(/const CACHE_NAME = 'penny-study-shell-v(\d+)'/)?.[1] || 0);

const checks = [
  ['home stylesheet is loaded by the document', html.includes('science-visual-first-home-v2.css?v=20261217-visual-home-v2')],
  ['home stylesheet is included in the offline shell', sw.includes('./assets/css/science-visual-first-home-v2.css?v=20261217-visual-home-v2')],
  ['offline shell cache revision advances to v101', cacheRevision >= 101],
  ['desktop visual gallery uses four columns', /\.studio-visual-grid\s*\{[^}]*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s.test(css)],
  ['desktop subject gallery uses four columns', /\.skp-subject-grid\s*\{[^}]*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s.test(css)],
  ['mobile layout has a dedicated breakpoint', /@media\s*\(max-width:\s*680px\)/.test(css)],
  ['reduced-motion preference is respected', /prefers-reduced-motion:\s*reduce/.test(css)],
  ['prose-heavy hero and subject descriptions are suppressed', css.includes('.skp-hero-copy > p { display: none; }') && css.includes('.studio-subject-card > p { display: none; }')],
  ['visual cards retain a direct lesson action', css.includes('.studio-visual-card > button')],
  ['semantic lesson figure canvas is sized correctly', css.includes('.studio-visual-card .skp-visual-lesson__canvas') && css.includes('.studio-visual-card .skp-visual-lesson__svg')],
  ['workbench stylesheet is loaded and cached for offline use', html.includes('science-workbench-layout-v3.css?v=20261217-workbench-v3') && sw.includes('./assets/css/science-workbench-layout-v3.css?v=20261217-workbench-v3')],
  ['workbench navigation runtime is loaded and cached for offline use', html.includes('science-workbench-layout-v3.js?v=20261217-workbench-v3') && sw.includes('./assets/js/science-workbench-layout-v3.js?v=20261217-workbench-v3')],
  ['desktop uses a full-width two-column application shell', /grid-template-columns:\s*248px\s+minmax\(0,\s*1fr\)/.test(workbenchCss) && /grid-template-areas:\s*"brand main"\s*"nav main"/.test(workbenchCss)],
  ['desktop learning canvas is explicitly separated from the left navigation', /\.app\s*\{[^}]*grid-template-areas:\s*"brand main"\s*"nav main"/s.test(workbenchCss) && /#view\s*\{[^}]*grid-area:\s*main/s.test(workbenchCss)],
  ['home prioritizes learning task and hero in a split dashboard', /\.science-studio-v1\s*>\s*\.skp-hero\s*\{[^}]*grid-column:\s*1\s*\/\s*9/s.test(workbenchCss) && /#skp-daily-plan\s*\{[^}]*grid-column:\s*9\s*\/\s*13/s.test(workbenchCss)],
  ['eight subjects and visual lessons occupy distinct full-width zones', /#skp-subjects\s*\{[^}]*grid-row:\s*2/s.test(workbenchCss) && /\.studio-visual-atlas\s*\{[^}]*grid-row:\s*3/s.test(workbenchCss)],
  ['new navigation controls scroll to real learning sections', workbenchJs.includes('data-studio-scroll-to') && workbenchJs.includes('scrollIntoView')],
  ['desktop-only shell is scoped to the active science workspace', workbenchCss.includes('body.science-workbench-active[data-workspace="study"]')],
  ['mobile keeps a bottom navigation and a single-column learning canvas', /@media\s*\(max-width:\s*760px\)[\s\S]*?position:\s*fixed[\s\S]*?bottom:\s*0[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(workbenchCss)],
  ['mobile restores the in-page section navigator', workbenchCss.includes('.studio-local-nav') && workbenchCss.includes('display: flex !important;') && workbenchCss.includes('overflow-x: auto;')],
  ['tablet layout stacks the feature and task queue before subject exploration', workbenchCss.includes('@media (max-width: 980px) and (min-width: 761px)') && workbenchCss.includes('#skp-daily-plan {\n    grid-column: 1 / -1;\n    grid-row: 2;') && workbenchCss.includes('#skp-subjects { grid-row: 3; }')],
  ['mobile learning flow places the task queue before subjects and visual lessons', workbenchCss.includes('#skp-daily-plan { grid-column: 1; grid-row: 2; }') && workbenchCss.includes('#skp-subjects { grid-column: 1; grid-row: 4; }') && workbenchCss.includes('.studio-visual-atlas { grid-column: 1; grid-row: 5; }')],
  ['subject inspector spans the entire learning canvas instead of one grid track', workbenchCss.includes('.science-studio-v1 > .skp-subject-detail {\n  grid-column:1 / -1 !important; grid-row:3; width:100%; min-width:0;')],
  ['subject course cards use a real two-column responsive grid', workbenchCss.includes('.science-studio-v1 > .skp-subject-detail .skp-topic-grid {\n  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)) !important;')],
  ['course entry controls cannot shrink into narrow vertical strips', workbenchCss.includes('.science-studio-v1 > .skp-subject-detail .skp-topic-foot button {\n  flex:0 0 auto !important; width:auto !important; min-width:148px;')],
  ['opening a subject shifts the visual and research zones down in document order', workbenchCss.includes(':has(> .skp-subject-detail) .studio-visual-atlas {grid-row:4}') && workbenchCss.includes(':has(> .skp-subject-detail) #skp-knowledge-graph {grid-row:5}')],
  ['mobile subject detail is a single-column full-width panel', workbenchCss.includes('.science-studio-v1 > .skp-subject-detail .skp-topic-grid {\n    grid-template-columns:minmax(0,1fr) !important; gap:10px;')],
  ['daily planning rationale remains accessible but does not crowd the visible queue', workbenchCss.includes('#skp-daily-plan .skp-daily-note {\n  position:absolute !important;') && workbenchCss.includes('clip-path:inset(50%) !important;')],
  ['live visual stylesheet and engine are loaded and precached', html.includes('science-dynamic-visual-engine-v1.css?v=20261217-live-models-v1') && html.includes('science-dynamic-visual-engine-v1.js?v=20261217-live-models-v1') && sw.includes('./assets/css/science-dynamic-visual-engine-v1.css?v=20261217-live-models-v1') && sw.includes('./assets/js/science-dynamic-visual-engine-v1.js?v=20261217-live-models-v1')],
  ['all twenty-four course topics have a live simulation definition', (dynamicJs.match(/^[ ]{4}(?:'[^']+'|[a-z0-9-]+):\{/gm) || []).length >= 24 && dynamicJs.includes("'data-structures':")],
  ['homepage featured experiment uses a live interactive model', scienceRuntime.includes("PennyScienceDynamicVisuals.render('mechanics', {compact:true})") && scienceRuntime.includes('PennyScienceDynamicVisuals.mount(root)')],
  ['every structured course inserts and mounts its live visual model', scienceRuntime.includes('PennyScienceDynamicVisuals.render(topicId)') && scienceRuntime.includes('PennyScienceDynamicVisuals.mount(modal)')],
  ['visual engine has parameter controls, live metrics and a playback switch', dynamicJs.includes('data-dv-field') && dynamicJs.includes('data-dv-readouts') && dynamicJs.includes('data-dv-play')],
  ['live visuals honor reduced-motion and mobile responsive rules', dynamicCss.includes('@media(prefers-reduced-motion:reduce)') && dynamicCss.includes('@media(max-width:600px)')],
  ['course static captions are visually de-emphasized in favor of live models', dynamicCss.includes('.skp-modal .skp-visual-lesson__caption>p') && dynamicCss.includes('.skp-modal .skp-dynamic-lab')],
  ['interactive knowledge network styles and module are loaded and offline-cached', html.includes('science-knowledge-network-v1.css?v=20261217-knowledge-network-v1') && html.includes('science-knowledge-network-v1.js?v=20261217-knowledge-network-v1') && sw.includes('./assets/css/science-knowledge-network-v1.css?v=20261217-knowledge-network-v1') && sw.includes('./assets/js/science-knowledge-network-v1.js?v=20261217-knowledge-network-v1')],
  ['knowledge map renders the existing 24 curriculum topics and typed graph edges', dynamicNetworkJs.includes('const SUBJECT_ORDER') && dynamicNetworkJs.includes('PennyScienceKnowledgeNetwork') && dynamicNetworkJs.includes('data-skn-edge-type') && scienceRuntime.includes('PennyScienceKnowledgeNetwork.mount(section,nodes,DOMAIN.RELATIONSHIPS)')],
  ['network connects selected topics to local chapter progress and prerequisite paths', dynamicNetworkJs.includes('PennyScienceLessonProgress?.get') && dynamicNetworkJs.includes('PennyScienceDomain?.buildPath') && scienceRuntime.includes('skn-path-ready')],
  ['network has relation filters, topic search, node inspector and keyboard focus', dynamicNetworkJs.includes('data-skn-filter') && dynamicNetworkJs.includes('data-skn-search') && dynamicNetworkJs.includes('data-skn-inspector') && dynamicNetworkJs.includes('role="button" tabindex=')],
  ['mobile graph uses a dedicated two-column subject layout with no external graph runtime', dynamicNetworkJs.includes('const groupsPerRow=mobile?2:4') && !dynamicNetworkJs.includes('https://') && !dynamicNetworkJs.includes('http://')],
  ['workbench runtime toggles layout state without replacing app routes', workbenchJs.includes("classList.toggle('science-workbench-active', scienceActive)") && workbenchJs.includes('PennyScienceStudio.decorate')]
];

let failed = 0;
for (const [label, passed] of checks) {
  process.stdout.write((passed ? '✓ ' : '✗ ') + label + '\n');
  if (!passed) failed += 1;
}
if (failed) {
  process.stderr.write(failed + ' visual-home validation check(s) failed.\n');
  process.exitCode = 1;
} else {
  process.stdout.write('Visual-first home + science workbench v3 validation passed (' + checks.length + ' checks).\n');
}
