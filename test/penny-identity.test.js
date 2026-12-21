import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const js = fs.readFileSync('assets/js/penny-identity-v1.js', 'utf8');
const platform = fs.readFileSync('assets/js/science-knowledge-platform-v1.js', 'utf8');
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
  assert.ok(platform.includes("nav.querySelectorAll('button[data-tab]').forEach(button => {"),
    'legacy route navigation must be bound to each persistent tab button instead of window capture');
  assert.ok(platform.includes('event.stopImmediatePropagation();\n        // Complete the browser\'s native pointer/click sequence before replacing #view.\n        window.setTimeout(() => {\n          if (button.isConnected) restoreTab(button);\n        }, 200);'),
    'legacy route rendering must be deferred until the native click action completes');
  assert.ok(platform.includes('const workspace = window.PennyScienceHub;\n    const activeBeforeDeactivate = !!(workspace && typeof workspace.isActive === \'function\' && workspace.isActive());\n    if (workspace && typeof workspace.deactivate === \'function\') workspace.deactivate();'),
    'route restoration must deactivate the published science workspace before calling the legacy router');
  assert.ok(platform.includes('const navigationResult = window.go(page);'),
    'legacy route restoration must use the captured destination independently of button connection');
  assert.ok(platform.includes('astronomyClassroomMounted: !!document.querySelector(\'#view .astronomy-classroom\')'),
    'route handoff must record whether the target classroom mounted after render');
  assert.ok(platform.includes('if (portfolioOpen.isConnected) renderPortfolioPage();'),
    'portfolio navigation must wait for the native click before replacing the main view');
  assert.ok(platform.includes('if (portfolioBack.isConnected) activate();'),
    'portfolio back navigation must wait for the native click before restoring the workspace');
  assert.ok(platform.includes('if (button.isConnected) showTopic(topicId);'),
    'opening a course modal must be deferred until the native click completes');
  assert.ok(unified.includes('if (button.isConnected) window.go(route);'),
    'astronomy context route navigation must not replace the view during pointer click completion');
  assert.ok(platform.includes('if (scienceViewActive) return;\n      window.setTimeout(() => {\n        if (button.isConnected && !scienceViewActive) activate();\n      }, 200);'),
    'clicking the already-active science tab must not re-render the view; entering science is deferred');
  assert.equal(platform.includes("window.addEventListener('click', event => {"), false,
    'navigation must not replace the view from a window-capture handler');

  assert.match(css, /penny-cabin-nav/);
  assert.match(js, /querySelectorAll\('\.unified-astronomy-children'\)\.forEach/,
    'fold only nested astronomy routes so the parent Today/Astronomy destination remains visible');
  assert.doesNotMatch(js, /querySelectorAll\('\.unified-astronomy-group,\.unified-astronomy-children'\)/,
    'never hide the group that contains the primary Today/Astronomy button');
  assert.match(html, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(html, /penny-identity-v1\.js\?v=20261221-identity-v3/);
  assert.match(sw, /penny-study-shell-v142/);
  assert.match(sw, /penny-identity-v1\.css\?v=20261221-identity-v1/);
  assert.match(sw, /penny-identity-v1\.js\?v=20261221-identity-v3/);
});
