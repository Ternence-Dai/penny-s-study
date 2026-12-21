// 严格孩子模式（2026-12-21 Dai 裁决）四件回归锁：
// ①科学工作区孩子模式不可达（入口隐藏 + activate 守卫）；
// ②错题复盘已答对卡片孩子模式不渲染（非 hidden）；
// ③证据面板聚合计数孩子模式不渲染；④age-encryption.js 离线 precache。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("science workspace unreachable in child mode", () => {
  const platform = read("assets/js/science-knowledge-platform-v1.js");
  assert.match(platform, /function activate\(\) \{[^}]*if \(isChildMode\(\)\) return false;/s);
  const unified = read("assets/js/unified-science-workspace-v1.js");
  assert.match(unified, /science\.hidden = !!\(window\.state && window\.state\.childMode\)/);
  const legacy = read("assets/js/legacy-app.js");
  assert.match(legacy, /PennyScienceHub\.deactivate/);
});

test("corrected wrong-review cards not rendered in child mode", () => {
  const platform = read("assets/js/science-knowledge-platform-v1.js");
  assert.match(platform, /visibleItems=isChildMode\(\)\?summary\.items\.filter\(item=>!item\.resolved\)/);
  assert.match(platform, /!isChildMode\(\)&&summary\.correctedCount/);
});

test("evidence aggregates and NASA panel not rendered in child mode", () => {
  const astro = read("assets/js/astronomy-classroom-v3.js");
  assert.match(astro, /const evidencePanel = isChildMode \? '' :/);
  assert.match(astro, /isChildMode \? '' : '<section class="nasa-exoplanet-explorer"/);
  assert.match(astro, /isChildMode \? '' : '<section class="classroom-inspector-card"><span class="classroom-kicker">QUESTION BANK/);
});

test("age-encryption precached for offline first install", () => {
  const worker = read("service-worker.js");
  assert.match(worker, /penny-study-shell-v141/);
  assert.ok(worker.includes("'./assets/js/vendor/age-encryption.js'"));
  assert.ok(fs.existsSync(new URL("../assets/js/vendor/age-encryption.js", import.meta.url)));
});
