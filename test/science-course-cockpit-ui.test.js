import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const platform = read('assets/js/science-knowledge-platform-v1.js');
const visualLessons = read('assets/js/science-visual-lessons-v1.js');
const dynamicEngine = read('assets/js/science-dynamic-visual-engine-v1.js');
const css = read('assets/css/science-course-cockpit-v1.css');
const html = read('index.html');
const worker = read('service-worker.js');
const validator = read('scripts/validate-pwa.cjs');

test('subject explorer opens a real visual spotlight above the complete course constellation', () => {
  assert.match(platform, /skp-subject-command/);
  assert.match(platform, /spotlightTopic/);
  assert.match(platform, /spotlightVisual/);
  assert.match(platform, /completedTopics/);
  assert.match(platform, /COURSE CONSTELLATION/);
  assert.match(platform, /skp-subject-command__visual/);
  assert.match(platform, /\\.skp-topic-grid \\\[data-skp-topic\\\]/);
});

test('course lesson opens in a paired original-diagram and interactive-model visual deck', () => {
  assert.match(platform, /skp-course-cockpit/);
  assert.match(platform, /skp-course-visual-deck/);
  assert.match(platform, /VISUAL ENGINE \\/ 01/);
  assert.match(platform, /VISUAL_LESSONS\\.render\\(topicId/);
  assert.match(platform, /PennyScienceDynamicVisuals\\.render\\(topicId\\)/);
  assert.match(platform, /PennyScienceDynamicVisuals\\.mount\\(modal\\)/);
  assert.match(visualLessons, /function render\\(topicId/);
  assert.match(dynamicEngine, /function render\\(topic,options\\)/);
});

test('chapter constellation is grounded in actual lesson sections and real saved progress', () => {
  assert.match(platform, /CURRICULUM MAP \\/ 02/);
  assert.match(platform, /data-skp-lesson-jump/);
  assert.match(platform, /aria-current="step"/);
  assert.match(platform, /completed\\.has\\(index\\)/);
  assert.match(platform, /data-skp-lesson-progress-ring/);
  assert.match(platform, /LESSON_PROGRESS\\.toggle\\(id, index, lesson\\.sections\\.length\\)/);
  assert.match(platform, /data-skp-route-progress/);
  assert.match(platform, /progressRing\\.style\\.setProperty/);
});

test('visual cockpit keeps each model control local and does not promote progress to mastery', () => {
  assert.match(platform, /仅统计学习者标记完成的章节，不代表知识掌握或课程认证/);
  assert.match(platform, /data-dv-field/);
  assert.match(dynamicEngine, /addEventListener\\('input'/);
  assert.match(dynamicEngine, /LOCAL MODEL/);
  assert.match(platform, /data-skp-lesson-section-toggle/);
});

test('course cockpit is responsive, touch friendly and respects reduced motion', () => {
  assert.match(css, /\\.skp-course-visual-deck__grid/);
  assert.match(css, /\\.skp-subject-command__visual/);
  assert.match(css, /\\.skp-lesson-progress-ring/);
  assert.match(css, /\\.skp-lesson-toc li\\.is-current/);
  assert.match(css, /@media\\(max-width:980px\\)/);
  assert.match(css, /@media\\(max-width:620px\\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
});

test('course cockpit stylesheet is versioned and included in the offline PWA shell', () => {
  const asset = './assets/css/science-course-cockpit-v1.css?v=20261217-course-cockpit-v1';
  assert.ok(html.includes(asset));
  assert.ok(worker.includes("'" + asset + "'"));
  assert.ok(validator.includes("'" + asset + "'"));
  assert.match(worker, /penny-study-shell-v109/);
  assert.match(validator, /cacheVersion >= 109/);
});
