import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const platform = read('assets/js/science-knowledge-platform-v1.js');
const visualLessons = read('assets/js/science-visual-lessons-v1.js');
const dynamicEngine = read('assets/js/science-dynamic-visual-engine-v1.js');
const css = read('assets/css/science-course-cockpit-v1.css');
const lightTheme = read('assets/css/penny-luminous-tech-v3.css');
const html = read('index.html');
const worker = read('service-worker.js');
const validator = read('scripts/validate-pwa.cjs');

test('subject explorer opens a real visual spotlight above the complete course constellation', () => {
  for (const token of ['skp-subject-command', 'spotlightTopic', 'spotlightVisual', 'completedTopics', 'COURSE CONSTELLATION', 'skp-subject-command__visual']) {
    assert.ok(platform.includes(token), 'subject hub must include ' + token);
  }
  assert.ok(platform.includes("detail.querySelectorAll('.skp-topic-grid [data-skp-topic]').length"));
});

test('course lesson opens in a paired original-diagram and interactive-model visual deck', () => {
  for (const token of ['skp-course-cockpit', 'skp-course-visual-deck', 'VISUAL ENGINE / 01', 'VISUAL_LESSONS.render(topicId', 'PennyScienceDynamicVisuals.render(topicId)', 'PennyScienceDynamicVisuals.mount(modal)']) {
    assert.ok(platform.includes(token), 'course cockpit must include ' + token);
  }
  assert.ok(visualLessons.includes('function render(topicId'));
  assert.ok(dynamicEngine.includes('function render(topic,options)'));
});

test('subject course cards preview the real opening lesson paragraph', () => {
  const start = platform.indexOf('  function topicCard(subject, topic, order) {');
  const end = platform.indexOf('function render() {', start);
  assert.ok(start >= 0 && end > start);
  const source = platform.slice(start, end);
  for (const token of ['const firstSection = lesson && Array.isArray(lesson.sections) ? lesson.sections[0] : null;', 'Array.from(openingParagraph)', 'readingPreview', 'skp-topic-card__reading-preview', 'escapeHtml(readingPreview)']) {
    assert.ok(source.includes(token), 'real lesson preview must include ' + token);
  }
});

test('lesson content surfaces curated summary signals and renders objectives as visual mission units', () => {
  for (const token of ['KNOWLEDGE SIGNAL / ', 'lesson.summary.slice(0,4)', 'skp-lesson-signals__grid', 'skp-lesson-objectives__grid', 'skp-lesson-objective']) {
    assert.ok(platform.includes(token), 'lesson visual hierarchy must include ' + token);
  }
  assert.ok(platform.includes('<details class="skp-lesson-summary skp-lesson-extra">'),
    'a compact text recall path must remain available alongside visible knowledge signals');
  assert.ok(platform.includes('RECALL LOOP / 复习核对'));
  assert.ok(lightTheme.includes('.skp-lesson-recall-list'));
  assert.ok(lightTheme.includes('.skp-lesson-signals__grid'));
  assert.ok(lightTheme.includes('.skp-lesson-objectives__grid'));
});

test('chapter constellation is grounded in actual lesson sections and real saved progress', () => {
  for (const token of ['CURRICULUM MAP / 02', 'data-skp-lesson-jump', 'aria-current="step"', 'completed.has(index)', 'data-skp-lesson-progress-ring', 'LESSON_PROGRESS.toggle(id, index, lesson.sections.length, undefined, contentRevision)', 'data-skp-route-progress', 'progressRing.style.setProperty']) {
    assert.ok(platform.includes(token), 'chapter route must include ' + token);
  }
});

test('visual cockpit keeps each model control local and does not promote progress to mastery', () => {
  assert.ok(platform.includes('仅统计学习者标记完成的章节，不代表知识掌握或课程认证'));
  assert.ok(dynamicEngine.includes('data-dv-field'));
  assert.ok(dynamicEngine.includes("addEventListener('input'"));
  assert.ok(dynamicEngine.includes('LOCAL MODEL'));
  assert.ok(platform.includes('data-skp-lesson-section-toggle'));
});

test('course reader inner panels use the bright theme rather than dark legacy surfaces', () => {
  for (const token of ['.skp-modal .skp-lesson-toc', '.skp-modal .skp-lesson-progress', '.skp-modal .skp-lesson-section', '.skp-modal .skp-lesson-extra', 'linear-gradient(150deg,#fff,#f2f8fb)']) {
    assert.ok(lightTheme.includes(token), 'course reader must override dark legacy panel: ' + token);
  }
});

test('course cockpit is responsive, touch friendly and respects reduced motion', () => {
  for (const token of ['.skp-course-visual-deck__grid', '.skp-subject-command__visual', '.skp-subject-command__actions button{min-height:44px', 'touch-action:manipulation', '.skp-subject-command__actions button:focus-visible', '.skp-lesson-progress-ring', '.skp-lesson-toc li.is-current', '@media(max-width:980px)', '@media(max-width:620px)', ':focus-visible', 'prefers-reduced-motion']) {
    assert.ok(css.includes(token), 'course cockpit style must include ' + token);
  }
});

test('course cockpit stylesheet is versioned and included in the offline PWA shell', () => {
  const asset = './assets/css/science-course-cockpit-v1.css?v=20261221-mobile-subject-actions-v1';
  assert.ok(html.includes(asset));
  assert.ok(worker.includes("'" + asset + "'"));
  assert.ok(validator.includes("'" + asset + "'"));
  assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v\d+'/);
  assert.ok(validator.includes('cacheVersion >= 111'));
});
