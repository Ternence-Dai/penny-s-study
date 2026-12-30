import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../assets/js/science-lesson-progress-v1.js', import.meta.url), 'utf8');

function createStorage(initial) {
  let value = initial === undefined ? null : String(initial);
  return {
    getItem(key) { assert.equal(key, 'penny-science-lesson-progress-v1'); return value; },
    setItem(key, next) { assert.equal(key, 'penny-science-lesson-progress-v1'); value = String(next); },
    raw() { return value; }
  };
}
function load(storage) {
  const sandbox = { window: {}, localStorage: storage };
  vm.runInNewContext(source, sandbox, { filename: 'science-lesson-progress-v1.js' });
  return sandbox.window.PennyScienceLessonProgress;
}

test('chapter progress persists, resumes and marks a lesson complete without claiming mastery', () => {
  const storage = createStorage();
  const api = load(storage);
  assert.equal(api.version, '1.0.0');
  assert.equal(api.get('mechanics', 3, storage).complete, false);
  const first = api.toggle('mechanics', 0, 3, storage);
  assert.deepEqual(Array.from(first.completedSections), [0]);
  assert.equal(first.complete, false);
  assert.equal(api.get('mechanics', 3, storage).lastSection, 0);
  api.toggle('mechanics', 2, 3, storage);
  const complete = api.toggle('mechanics', 1, 3, storage);
  assert.deepEqual(Array.from(complete.completedSections), [0, 1, 2]);
  assert.equal(complete.complete, true);
  assert.equal(api.get('mechanics', 3, storage).complete, true);
});
test('section completion is scoped to the exact lesson content revision', () => {
  const storage = createStorage();
  const api = load(storage);
  api.toggle('mechanics', 0, 3, storage, 'lesson-content-a');
  api.toggle('mechanics', 2, 3, storage, 'lesson-content-a');
  assert.deepEqual(Array.from(api.get('mechanics', 3, storage, 'lesson-content-a').completedSections), [0, 2]);

  const changed = api.get('mechanics', 3, storage, 'lesson-content-b');
  assert.deepEqual(Array.from(changed.completedSections), []);
  assert.equal(changed.complete, false);
  assert.equal(changed.revisionChanged, true);
  assert.match(changed.reason, /课程内容已更新/);
  assert.equal(changed.contentRevision, 'lesson-content-b');

  // Reading a newer course never rewrites or discards the older learner record.
  assert.equal(JSON.parse(storage.raw()).mechanics.contentRevision, 'lesson-content-a');

  const renewed = api.toggle('mechanics', 1, 3, storage, 'lesson-content-b');
  assert.deepEqual(Array.from(renewed.completedSections), [1]);
  assert.equal(api.get('mechanics', 3, storage, 'lesson-content-b').revisionChanged, false);
});

test('unversioned historical progress is preserved but not counted as completion for a versioned course', () => {
  const raw = JSON.stringify({
    mechanics: { completedSections: [0, 1, 2], lastSection: 2, complete: true, updatedAt: '2026-12-01T00:00:00.000Z' }
  });
  const storage = createStorage(raw);
  const api = load(storage);
  const current = api.get('mechanics', 3, storage, 'lesson-content-0123456789abcdef');

  assert.deepEqual(Array.from(current.completedSections), []);
  assert.equal(current.revisionChanged, true);
  assert.match(current.reason, /历史章节进度没有课程版本记录/);
  assert.equal(storage.raw(), raw);
});

test('normalization deduplicates valid indexes and ignores stale indexes from older course versions', () => {
  const api = load(createStorage());
  const result = api.normalize('mechanics', 3, { completedSections: [0, 1, 99, -2, 1, '2'], lastSection: 99 });
  assert.deepEqual(Array.from(result.completedSections), [0, 1]);
  assert.equal(result.complete, false);
  assert.equal(result.lastSection, 2);
});
test('corrupt local storage is write-protected and preserved byte-for-byte', () => {
  const raw = '{"mechanics":{"completedSections":"not-an-array"}}';
  const storage = createStorage(raw);
  const api = load(storage);
  const state = api.get('mechanics', 3, storage);
  assert.equal(state.locked, true);
  assert.match(state.reason, /保护/);
  assert.throws(() => api.toggle('mechanics', 0, 3, storage), /保护/);
  assert.equal(storage.raw(), raw);
});
test('storage write failure is reported instead of displaying unsaved progress as saved', () => {
  const storage = { getItem() { return null; }, setItem() { throw new Error('quota'); } };
  const api = load(storage);
  assert.throws(() => api.toggle('mechanics', 0, 3, storage), /无法保存/);
});
test('progress store is bounded and evicts the least recently touched topic', () => {
  const storage = createStorage();
  const api = load(storage);
  api.toggle('topic-0', 0, 2, storage);
  for (let index = 1; index < api.maxTopics; index += 1) api.toggle('topic-' + index, 0, 1, storage);
  api.toggle('topic-0', 1, 2, storage);
  api.toggle('topic-overflow', 0, 1, storage);
  assert.equal(api.get('topic-0', 2, storage).complete, true);
  assert.equal(api.get('topic-1', 1, storage).complete, false);
  assert.equal(api.get('topic-overflow', 1, storage).complete, true);
  assert.equal(Object.keys(JSON.parse(storage.raw())).length, api.maxTopics);
});
test('lesson progress UI and PWA shell are wired to real chapter controls', () => {
  const ui = fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const worker = fs.readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
  assert.match(ui, /LESSON_PROGRESS\.get\(topicId,totalSections,undefined,contentRevision\)/);
  assert.match(ui, /data-skp-lesson-section-toggle/);
  assert.match(ui, /data-skp-lesson-next/);
  assert.match(ui, /data-skp-course-progress/);
  assert.match(html, /science-lesson-progress-v1\.js\?v=20261230-progress-revision-v2/);
  assert.match(worker, /science-lesson-progress-v1\.js\?v=20261230-progress-revision-v2/);
  const cacheVersion = Number((worker.match(/const CACHE_NAME = 'penny-study-shell-v(\d+)'/) || [])[1]);
  assert.ok(Number.isInteger(cacheVersion) && cacheVersion >= 94, 'PWA shell cache must advance beyond the previous lesson-progress baseline');
});