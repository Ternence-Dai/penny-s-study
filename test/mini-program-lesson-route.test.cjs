const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function loadLessonPage() {
  let definition;
  const calls = { writes: [], toasts: [], navigations: [] };
  const lesson = {
    id: "functions",
    quiz: { questions: [{ prompt: "test" }] },
    source: { url: "https://openstax.org/books/precalculus-2e/pages/preface" }
  };
  const content = {
    lessons: { functions: lesson },
    getLesson(id) { return id === "functions" ? lesson : null; },
    getQuestionCardIds() { return ["functions:0"]; }
  };
  const progress = {
    normalizeProgressState() { return { completedTopics: [] }; },
    markLessonVisited(state, lessonId, visitedAt) {
      return { ...state, lastLessonId: lessonId, lastLessonVisitedAt: visitedAt };
    }
  };
  const wx = {
    getStorageSync() { return null; },
    setStorageSync(key, value) { calls.writes.push({ key, value }); },
    showToast(value) { calls.toasts.push(value); },
    navigateTo(value) { calls.navigations.push(value); },
    setClipboardData() {}
  };
  const source = fs.readFileSync(path.join(root, "miniprogram/pages/lesson/index.js"), "utf8");
  vm.runInNewContext(source, {
    Page(value) { definition = value; },
    require(name) {
      if (name === "../../utils/content") return content;
      if (name === "../../utils/progress") return progress;
      throw new Error("Unexpected lesson-page dependency: " + name);
    },
    wx,
    Date,
    Set,
    Number,
    String,
    encodeURIComponent
  }, { filename: "miniprogram/pages/lesson/index.js", timeout: 1000 });
  const page = {
    ...definition,
    data: { ...definition.data },
    setData(patch) { this.data = { ...this.data, ...patch }; }
  };
  return { page, calls };
}

test("missing, empty and non-string lesson IDs never open an unrelated default lesson", () => {
  for (const options of [undefined, null, {}, { id: "" }, { id: 17 }]) {
    const { page, calls } = loadLessonPage();
    page.onLoad(options);
    assert.equal(page.data.lesson, null);
    assert.equal(page.data.completed, false);
    assert.equal(calls.writes.length, 0);
    assert.match(calls.toasts.at(-1).title, /课程不存在/);
  }
});

test("unknown lesson IDs are rejected without recording a recent visit", () => {
  const { page, calls } = loadLessonPage();
  page.onLoad({ id: "not-a-real-lesson" });
  assert.equal(page.data.lesson, null);
  assert.equal(calls.writes.length, 0);
  assert.match(calls.toasts.at(-1).title, /课程不存在/);
});

test("valid lesson IDs still open, record the visit and navigate to practice", () => {
  const { page, calls } = loadLessonPage();
  page.onLoad({ id: "functions" });
  assert.equal(page.data.lesson.id, "functions");
  assert.equal(calls.writes.length, 1);
  assert.equal(calls.writes[0].value.lastLessonId, "functions");
  page.openPractice();
  assert.equal(calls.navigations[0].url, "/pages/practice/index?id=functions");
});

test("practice route IDs are URI-encoded", () => {
  const { page, calls } = loadLessonPage();
  page.data.lesson = {
    id: "course/id with space",
    quiz: { questions: [] }
  };
  page.openPractice();
  assert.equal(
    calls.navigations[0].url,
    "/pages/practice/index?id=course%2Fid%20with%20space"
  );
});
