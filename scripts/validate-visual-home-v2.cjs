const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const css = read('assets/css/science-visual-first-home-v2.css');
const sw = read('service-worker.js');
const cacheRevision = Number(sw.match(/const CACHE_NAME = 'penny-study-shell-v(\\d+)'/)?.[1] || 0);

const checks = [
  ['home stylesheet is loaded by the document', html.includes('science-visual-first-home-v2.css?v=20261217-visual-home-v2')],
  ['home stylesheet is included in the offline shell', sw.includes('./assets/css/science-visual-first-home-v2.css?v=20261217-visual-home-v2')],
  ['offline shell cache revision is at least v96', cacheRevision >= 96],
  ['desktop visual gallery uses four columns', /\\.studio-visual-grid\\s*\\{[^}]*repeat\\(4,\\s*minmax\\(0,\\s*1fr\\)\\)/s.test(css)],
  ['desktop subject gallery uses four columns', /\\.skp-subject-grid\\s*\\{[^}]*repeat\\(4,\\s*minmax\\(0,\\s*1fr\\)\\)/s.test(css)],
  ['mobile layout has a dedicated breakpoint', /@media\\s*\\(max-width:\\s*680px\\)/.test(css)],
  ['reduced-motion preference is respected', /prefers-reduced-motion:\\s*reduce/.test(css)],
  ['prose-heavy hero and subject descriptions are suppressed', css.includes('.skp-hero-copy > p { display: none; }') && css.includes('.studio-subject-card > p { display: none; }')],
  ['visual cards retain a direct lesson action', css.includes('.studio-visual-card > button')],
  ['semantic lesson figure canvas is sized correctly', css.includes('.studio-visual-card .skp-visual-lesson__canvas') && css.includes('.studio-visual-card .skp-visual-lesson__svg')]
];

let failed = 0;
for (const [label, passed] of checks) {
  process.stdout.write((passed ? '✓ ' : '✗ ') + label + '\\n');
  if (!passed) failed += 1;
}
if (failed) {
  process.stderr.write(failed + ' visual-home validation check(s) failed.\\n');
  process.exitCode = 1;
} else {
  process.stdout.write('Visual-first home v2 validation passed (' + checks.length + ' checks).\\n');
}
