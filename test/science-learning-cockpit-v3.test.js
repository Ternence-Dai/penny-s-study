import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const platform = read('../assets/js/science-knowledge-platform-v1.js');
const css = read('../assets/css/science-learning-cockpit-v3.css');
const html = read('../index.html');
const worker = read('../service-worker.js');
const pwa = read('../scripts/validate-pwa.cjs');
const browserSmoke = read('../scripts/browser-pwa-smoke.cjs');

test('subject course nodes use the real curriculum, diagram, dynamic model, practice bank and local progress', () => {
  const start = platform.indexOf('  function topicCard(subject, topic, order) {');
  const end = platform.indexOf('\n  function render() {', start);
  assert.ok(start >= 0 && end > start, 'subject course-card renderer must exist');
  const source = platform.slice(start, end);
  for (const token of [
    'VISUAL_LESSONS.render(topic.id',
    'PennyScienceDynamicVisuals.has(topic.id)',
    'PRACTICE.get(topic.id)',
    'practiceEntry.questions.length',
    'lesson.sections.length',
    'lesson.objectives.length',
    'data-course-order=',
    'skp-topic-card--mission',
    'skp-topic-card__metrics',
    'firstSection.paragraphs',
    'skp-topic-card__reading-preview',
    'readingPreview',
    'studio-topic-progress__track'
  ]) assert.ok(source.includes(token), 'course node must use actual source data: ' + token);
  assert.match(source, /data-skp-topic=/, 'every visual node must open its actual topic lesson');
});

test('domain overview counts are derived from subject lessons and practice records, not hard-coded examples', () => {
  const start = platform.indexOf('  function showSubject(id, options = {}) {');
  const end = platform.indexOf('\nlet researchRequestId', start);
  assert.ok(start >= 0 && end > start, 'subject view renderer must exist');
  const source = platform.slice(start, end);
  for (const token of [
    'skp-domain-board',
    'visualCount',
    'dynamicCount',
    'practiceCount',
    'sectionCount',
    'subject.topics.map((topic,index)=>topicCard(subject,topic,index))',
    'skp-domain-stat-grid',
    'skp-domain-route__heading',
    'data-skp-close-subject'
  ]) assert.ok(source.includes(token), 'domain board must expose curriculum-derived information: ' + token);
  assert.match(source, /renderedCourseCount !== subject\.topics\.length/, 'the visual route must preserve every curriculum topic');
  assert.match(source, /if \(options\.scroll !== false\) detail\.scrollIntoView/,
    'the normal subject route scrolls by default while modal restoration may suppress scroll animation');
  assert.match(platform, /event\.currentTarget\.closest\('\.skp-subject-detail'\)/,
    'the close action must remove the active detail, never a stale closure-captured node');
  assert.match(platform, /querySelectorAll\('\.skp-subject-detail'\)\.forEach\(detail => detail\.remove\(\)\)/,
    'modal restoration must clear duplicate stale detail surfaces before rebuilding');
});

test('lesson sequence is generated from the actual sections and reuses the existing chapter-jump action', () => {
  assert.match(platform, /const lessonSequenceUi = '[\s\S]*?lesson\.sections\.map/);
  assert.match(platform, /data-skp-lesson-jump=/);
  assert.match(platform, /lessonSequenceUi\+/);
  assert.match(platform, /event\.target\.closest\('\[data-skp-lesson-jump\]'\)/);
  assert.match(platform, /const navigationItems = Array\.from\(modal\.querySelectorAll\('\[data-skp-lesson-jump=/);
  assert.match(platform, /navigationItems\.forEach\(navigationItem/);
  assert.match(platform, /const navigationStateNode=navigationItem\.closest\('li'\)\|\|navigationItem/);
});

test('PWA browser smoke locates animated course cards by stable IDs with bounded scrolling', () => {
  assert.ok(browserSmoke.includes(
    '#view .skp-subject-detail[data-skp-subject-id="engineering"] [data-course-unit="fuelcell"] [data-skp-topic="fuelcell"]'
  ), 'the browser smoke must locate the fuel-cell course from stable domain identifiers');
  assert.ok(browserSmoke.includes('engineering course node inventory'),
    'missing course actions must report the actual rendered topic inventory');
  assert.ok(browserSmoke.includes("fuelCellCourseButton.boundingBox(), 'measure fuel-cell course action'"),
    'the real click target must be measured after the bounded scroll operation');
  assert.ok(browserSmoke.includes('const scrollLocatorIntoView = async'),
    'animated course controls must share the bounded direct-offset scroll helper');
  assert.ok(browserSmoke.includes('owner.scrollTop += before.top - ownerRect.top - desiredTop'),
    'the helper must move the actual nearest scroll owner without animation polling');
  assert.ok(browserSmoke.includes('locator.evaluate((node, align) =>') && browserSmoke.includes('}, alignment)'),
    'scroll alignment must be passed explicitly into the browser evaluation context');
  assert.ok(browserSmoke.includes('fuel-cell direct scroll state'),
    'the viewport adjustment must emit inspectable geometry diagnostics');
  assert.equal(browserSmoke.includes('.scrollIntoViewIfNeeded('), false);
  assert.equal(browserSmoke.includes('.scrollIntoView('), false);
});

test('the course modal is a large visual learning workbench with a mobile full-screen fallback', () => {
  assert.match(css, /width:min\(1480px,calc\(100vw - 28px\)\)/);
  assert.match(css, /height:calc\(100dvh - 24px\)/);
  assert.match(css, /skp-course-visual-deck__grid\{display:grid;grid-template-columns:repeat\(2/);
  assert.match(css, /skp-course-sequence__track/);
  assert.match(css, /skp-lesson-layout\{display:grid;grid-template-columns:minmax\(215px,260px\)/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /width:100vw!important;max-width:none!important;height:100dvh!important/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.ok(css.includes('.skp-modal .skp-lesson-reading-copy p{color:#4f6e82!important;font-size:16px!important;line-height:1.85!important}'));
});

test('the new cockpit stylesheet loads after the legacy theme and is available in the offline shell', () => {
  const href = './assets/css/science-learning-cockpit-v3.css?v=20261218-learning-cockpit-v3';
  assert.ok(html.includes(href), 'index.html must load the cockpit design');
  assert.ok(worker.includes("'" + href + "'"), 'service worker must precache the cockpit design');
  assert.ok(pwa.includes("'" + href + "'"), 'PWA validation must require the cockpit stylesheet');
  assert.ok(browserSmoke.includes("'" + href + "'"), 'browser offline regression must verify the cockpit stylesheet');
  assert.ok(html.indexOf(href) > html.indexOf('science-light-tech-v1.css'), 'new layout must override the legacy theme');
  assert.match(worker, /penny-study-shell-v147/);
});
