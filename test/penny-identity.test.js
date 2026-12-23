import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const js = fs.readFileSync('assets/js/penny-identity-v1.js', 'utf8');
const platform = fs.readFileSync('assets/js/science-knowledge-platform-v1.js', 'utf8');
const legacy = fs.readFileSync('assets/js/legacy-app.js', 'utf8');
const unified = fs.readFileSync('assets/js/unified-science-workspace-v1.js', 'utf8');
const css = fs.readFileSync('assets/css/penny-identity-v1.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('service-worker.js', 'utf8');
test('identity: today desk, cabin nav, strict child preserved', () => {
  assert.match(js, /今日复习台/);
  for (const label of ['今日', '题库', '星赛通', '记录']) assert.ok(js.includes(label), label);
  assert.match(js, /var hideScience = childMode\(\)/);
  assert.match(js, /if \(b\.hidden !== hideScience\) b\.hidden = hideScience/,
    'the nav observer must not rewrite an unchanged hidden attribute and retrigger itself');
  assert.match(js, /isChildSafeQuestion/);
  assert.match(js, /FSRS 仅影子对照/);
  assert.match(js, /近似/);
  assert.ok(legacy.includes("var scienceOwnsCurrentView = !!(window.PennyScienceHub &&"),
    'same-page navigation must still route when the science workspace owns the current view');
  assert.ok(legacy.includes('if (!t || (t === state.page && !scienceOwnsCurrentView)) return;'),
    'the legacy home tab must not ignore a click merely because state.page remained home beneath the science workspace');
  assert.ok(platform.includes('const originalGo = window.go;'),
    'science/legacy handoff must be installed at the router boundary rather than on pointer handlers');
  assert.ok(platform.includes("if (page === 'science')"),
    'the router must treat science as a workspace destination');
  const routerBodyStart = platform.indexOf('const wrappedGo = function (page, ...options) {');
  const legacyHandoffStart = platform.indexOf('if (scienceViewActive) {', routerBodyStart);
  const legacyHandoffEnd = platform.indexOf('return originalGo.apply', legacyHandoffStart);
  assert.ok(legacyHandoffStart >= 0 && legacyHandoffEnd > legacyHandoffStart,
    'router must expose a bounded legacy handoff branch');
  assert.equal(platform.slice(legacyHandoffStart, legacyHandoffEnd).includes('scienceViewActive = false;'), false,
    'keep science view ownership until the deferred restore callback, protecting the legacy shell mount guard');
  assert.ok(platform.includes('pendingLegacyNavigation = window.setTimeout(() => {'),
    'legacy route rendering must be deferred until after the native click');
  assert.ok(platform.includes('restoreTab(page, null, originalGo, routeContext, options);'),
    'the scheduled handoff must retain the original router and destination');
  assert.ok(platform.includes('}, 600);'),
    'the handoff must wait for native click completion and remain within the navigation timeout');
  assert.ok(platform.includes('window.go = wrappedGo;'),
    'the global router must own workspace handoff');
  assert.ok(platform.includes("const router = typeof originalGo === 'function' ? originalGo : window.go;"),
    'route restoration must use the captured original router when the handoff timer fires');
  assert.ok(platform.includes('const navigationResult = router.apply(routeContext || window, [page, ...options]);'),
    'legacy route restoration must preserve the original call context and route options');
  assert.ok(platform.includes("astronomyClassroomMounted: !!document.querySelector('#view .astronomy-classroom')"),
    'route handoff must record whether the target classroom mounted after render');
  assert.ok(platform.includes('if (portfolioOpen.isConnected) renderPortfolioPage();'),
    'portfolio navigation must wait for the native click before replacing the main view');
  assert.ok(platform.includes('if (portfolioBack.isConnected) activate();'),
    'portfolio back navigation must wait for the native click before restoring the workspace');
  assert.ok(platform.includes('if (button.isConnected) showTopic(topicId);'),
    'opening a course modal must be deferred until the native click completes');
  assert.ok(unified.includes('if (button.isConnected) window.go(route);'),
    'astronomy context route navigation must not replace the view during pointer click completion');
  assert.equal(platform.includes("nav.querySelectorAll('button[data-tab]').forEach(button => {"), false,
    'legacy route buttons must not install pointer-intercepting listeners');
  assert.equal(platform.includes("window.addEventListener('click', event => {"), false,
    'navigation must not replace the view from a window-capture handler');

  assert.match(css, /penny-cabin-nav/);
  assert.match(js, /querySelectorAll\('\.unified-astronomy-children'\)\.forEach/,
    'fold only nested astronomy routes so the parent Today/Astronomy destination remains visible');
  assert.doesNotMatch(js, /querySelectorAll\('\.unified-astronomy-group,\.unified-astronomy-children'\)/,
    'never hide the group that contains the primary Today/Astronomy button');
  assert.match(html, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(html, /penny-identity-v1\.js\?v=20261221-identity-v3/);
  assert.match(sw, /penny-study-shell-v147/);
  assert.match(sw, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(sw, /penny-identity-v1\.js\?v=20261221-identity-v3/);
});
