const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function loadMiniProgramCommonJs(relativePath, extra = {}) {
  const moduleRecord = { exports: {} };
  const source = fs.readFileSync(path.join(root, relativePath), "utf8");
  vm.runInNewContext(source, {
    module: moduleRecord,
    exports: moduleRecord.exports,
    Object,
    Array,
    Number,
    String,
    Math,
    Date,
    Set,
    Map,
    URL,
    ...extra
  }, { filename: relativePath, timeout: 1000 });
  return moduleRecord.exports;
}

const content = loadMiniProgramCommonJs("miniprogram/utils/content.js");
const visualModule = loadMiniProgramCommonJs("miniprogram/utils/visual-lessons.js");

function parseXmlTagBalance(svg) {
  const stack = [];
  const tags = svg.match(/<\/?[A-Za-z][^<>]*>/g) || [];
  for (const token of tags) {
    const closing = /^<\//.test(token);
    const selfClosing = /\/>$/.test(token);
    const name = token.match(/^<\/?([A-Za-z][\w:-]*)/)[1];
    if (closing) assert.equal(stack.pop(), name, "SVG closing tag must match " + name);
    else if (!selfClosing) stack.push(name);
  }
  assert.deepEqual(stack, [], "SVG tags must all close");
}

test("all 25 courses have a local standalone SVG and exactly three guided stages", () => {
  const ids = Object.keys(content.lessons);
  assert.equal(ids.length, 25);
  assert.equal(visualModule.getVisualLessonIds().length, ids.length);
  for (const id of ids) {
    const visual = visualModule.getVisualLesson(id);
    assert.ok(visual, id + " visual must exist");
    assert.equal(visual.steps.length, 3);
    assert.ok(visual.steps.every(step => step.title.length > 1 && step.note.length > 20));
    const assetPath = path.resolve(root, "miniprogram/pages/lesson", visual.asset);
    assert.equal(assetPath, path.resolve(root, "miniprogram/assets/visuals", id + ".svg"));
    assert.ok(fs.existsSync(assetPath), id + " local SVG must be bundled");
    const svg = fs.readFileSync(assetPath, "utf8");
    assert.match(svg, /^<svg[^>]+width="760"[^>]+height="340"[^>]+viewBox="0 0 760 340"/);
    assert.match(svg, /<title>/);
    assert.match(svg, /<desc>/);
    assert.doesNotMatch(svg, /<style\b|<script\b|<foreignObject\b|(?:href|src)\s*=\s*["']https?:\/\//i);
    parseXmlTagBalance(svg);
  }
});

test("galvanic and electrolysis figures are subject-specific and do not conflate the systems", () => {
  const galvanic = visualModule.getVisualLesson("galvanic");
  const electrolysis = visualModule.getVisualLesson("electrolysis");
  assert.match(galvanic.title, /铜—银原电池/);
  assert.match(galvanic.alt, /铜阳极/);
  assert.match(galvanic.alt, /银阴极/);
  assert.match(galvanic.steps[0].note, /Cu\(s\)/);
  assert.match(galvanic.steps[2].note, /Ag⁺/);
  assert.match(electrolysis.title, /熔融氯化钠电解/);
  assert.match(electrolysis.caption, /不代表 NaCl 水溶液/);
  assert.match(electrolysis.steps[1].note, /没有水参与/);
  assert.match(electrolysis.steps[2].note, /Cl₂\(g\)/);
});

test("unknown course IDs never return an unrelated visual lesson", () => {
  assert.equal(visualModule.getVisualLesson("not-a-course"), null);
  assert.equal(visualModule.getVisualLesson(undefined), null);
});

function loadPage() {
  let definition;
  const calls = { toasts: [], writes: [] };
  const progress = {
    markLessonVisited(state, id, visitedAt) { return { ...state, lastLessonId: id, lastLessonVisitedAt: visitedAt }; },
    normalizeProgressState() { return { completedTopics: [] }; }
  };
  const wx = {
    getStorageSync() { return null; },
    setStorageSync(key, value) { calls.writes.push({ key, value }); },
    showToast(value) { calls.toasts.push(value); },
    navigateTo() {},
    setClipboardData() {}
  };
  const source = fs.readFileSync(path.join(root, "miniprogram/pages/lesson/index.js"), "utf8");
  vm.runInNewContext(source, {
    Page(value) { definition = value; },
    require(name) {
      if (name === "../../utils/content") return content;
      if (name === "../../utils/progress") return progress;
      if (name === "../../utils/visual-lessons") return visualModule;
      throw new Error("Unexpected dependency: " + name);
    },
    wx,
    Date,
    Set,
    Number,
    String,
    encodeURIComponent
  }, { filename: "miniprogram/pages/lesson/index.js", timeout: 1000 });
  return {
    page: { ...definition, data: { ...definition.data }, setData(patch) { this.data = { ...this.data, ...patch }; } },
    calls
  };
}

test("lesson page switches visual learning stages without changing course or progress data", () => {
  const { page, calls } = loadPage();
  page.onLoad({ id: "galvanic" });
  assert.equal(page.data.lesson.id, "galvanic");
  assert.equal(page.data.visualLesson.title, "铜—银原电池：氧化、电子流与盐桥");
  assert.equal(page.data.visualStepIndex, 0);
  page.selectVisualStep({ currentTarget: { dataset: { index: "2" } } });
  assert.equal(page.data.visualStepIndex, 2);
  assert.equal(page.data.visualStep.title, "阴极还原与盐桥");
  page.selectVisualStep({ currentTarget: { dataset: { index: "99" } } });
  assert.equal(page.data.visualStepIndex, 2);
  assert.match(calls.toasts.at(-1).title, /图解步骤无效/);
  assert.equal(calls.writes.length, 1);
  page.onLoad({ id: "electrolysis" });
  assert.equal(page.data.lesson.id, "electrolysis");
  assert.equal(page.data.visualLesson.steps.length, 3);
  assert.equal(page.data.visualStepIndex, 0);
});
