/* Penny identity v1 (2026-12-21): 今日复习台 + 单行练习舱导航.
 * Presentation only: scheduling stays with the existing domain scheduler,
 * FSRS remains shadow-only, child pool filtering is reused, never bypassed.
 * Borrowing裁决见 docs/OPEN_SOURCE_BENCHMARKS.md §8. */
(function () {
  'use strict';
  var NAV = [
    { tab: 'home', label: '今日', icon: '☀' },
    { tab: 'practice', label: '题库', icon: '▤' },
    { tab: 'science', label: '星赛通', icon: '✺' },
    { tab: 'profile', label: '记录', icon: '◉' }
  ];
  function childMode() { return !!(window.state && window.state.childMode); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* 本地月相近似（朔望月 29.530588853 天，参考新月 2000-01-06 18:14 UTC）：
     只作星图氛围与观测提示，标注近似，不冒充精密星历。 */
  function moonPhase(date) {
    var synodic = 29.530588853;
    var age = (((date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % synodic + synodic) % synodic;
    var names = ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
    var illum = Math.round((1 - Math.cos(2 * Math.PI * age / synodic)) / 2 * 100);
    return { age: age, name: names[Math.floor(age / synodic * 8 + 0.5) % 8], illumination: illum };
  }
  function dueQueue() {
    if (!window.Store || !window.Q || !window.state) return [];
    var now = Date.now(), byId = {};
    window.Q.forEach(function (q) { byId[q.id] = q; });
    var rows = [];
    try {
      window.Store.getWrong().forEach(function (r) {
        var q = byId[r.id];
        if (q && q.level === window.state.level && (!isFinite(r.nextReviewAt) || r.nextReviewAt <= now)) rows.push({ q: q, dueAt: isFinite(r.nextReviewAt) ? r.nextReviewAt : 0 });
      });
      window.Store.getGraduated().forEach(function (r) {
        var q = byId[r.id];
        if (q && q.level === window.state.level && r.nextReviewAt <= now) rows.push({ q: q, dueAt: r.nextReviewAt });
      });
    } catch (e) { return []; }
    /* 孩子模式只呈现孩子池内题目（复用既有硬过滤口径）。 */
    if (childMode() && typeof window.isChildSafeQuestion === 'function') {
      rows = rows.filter(function (r) { return window.isChildSafeQuestion(r.q); });
    }
    rows.sort(function (a, b) { return a.dueAt - b.dueAt; });
    return rows;
  }
  function todayPanel() {
    var due = dueQueue(), moon = moonPhase(new Date());
    var first = due.length ? due[0].q : null;
    var h = '<section class="penny-today" aria-label="今日复习台">' +
      '<div class="penny-today__sky" aria-hidden="true"></div>' +
      '<header class="penny-today__head"><div><span class="penny-today__eyebrow">今日复习台 · TODAY</span>' +
      '<h2>' + (due.length ? '到期 ' + due.length + ' 道，先清队列' : '今日无到期，开始新练习') + '</h2></div>' +
      '<div class="penny-today__moon" title="本地近似计算，非精密星历"><b>' + moon.name + '</b><span>月龄 ' + moon.age.toFixed(1) + ' 天 · 照亮约 ' + moon.illumination + '%（近似）</span></div></header>';
    if (first) {
      h += '<article class="penny-today__card"><span class="penny-today__cat">' + esc(first.category) + ' · 队列首题</span>' +
        '<p>' + esc(first.stem) + '</p>' +
        '<div class="penny-today__grades" aria-label="四档自评（仅呈现，调度不变）"><span>重来</span><span>困难</span><span>良好</span><span>简单</span></div>' +
        '<small>四档为自评呈现；现行间隔调度不变，FSRS 仅影子对照、不参与排期。</small></article>' +
        '<button type="button" class="penny-today__start" data-penny-today="due">开始今日复习（' + Math.min(due.length, 20) + ' 道）</button>';
    } else {
      h += '<article class="penny-today__card"><span class="penny-today__cat">队列已清空</span>' +
        '<p>没有到期错题。未到期题目不会提前混入；可以从题库开始一轮新练习。</p></article>' +
        '<button type="button" class="penny-today__start" data-penny-today="practice">开始今日练习</button>';
    }
    return h + '</section>';
  }
  function syncNav() {
    var nav = document.getElementById('tabbar');
    if (!nav) return;
    nav.classList.add('penny-cabin-nav');
    NAV.forEach(function (item) {
      var b = nav.querySelector('button[data-tab="' + item.tab + '"]');
      if (!b) return;
      b.classList.add('penny-cabin-nav__item');
      var label = b.querySelector('.unified-nav-label');
      if (label && label.textContent !== item.label) label.textContent = item.label;
      else if (!label) b.innerHTML = '<span class="ico" aria-hidden="true">' + item.icon + '</span><span class="unified-nav-label">' + item.label + '</span>';
      if (item.tab === 'science') {
        /* Avoid writing the observed hidden attribute on every MutationObserver pass. */
        var hideScience = childMode();
        if (b.hidden !== hideScience) b.hidden = hideScience;
      } /* 严格孩子模式不回退 */
    });
    /* 其余旧路由保留在 DOM（上下文导航与页内链接仍可达），主导航只留单行四项。 */
    nav.querySelectorAll('.unified-astronomy-children').forEach(function (el) { el.classList.add('penny-cabin-nav__folded'); });
    nav.querySelectorAll('button[data-tab]').forEach(function (b) {
      if (!NAV.some(function (i) { return i.tab === b.dataset.tab; })) b.classList.add('penny-cabin-nav__folded');
    });
  }
  function syncToday() {
    var view = document.getElementById('view');
    if (!view) return;
    var page = window.state && window.state.page;
    var existing = view.querySelector(':scope > .penny-today');
    if (page !== 'home') { if (existing) existing.remove(); return; }
    var html = todayPanel();
    if (existing && existing.dataset.sig === html.length + ':' + dueQueue().length + ':' + childMode()) return;
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    var panel = tmp.firstChild;
    panel.dataset.sig = html.length + ':' + dueQueue().length + ':' + childMode();
    if (existing) existing.replaceWith(panel); else view.insertBefore(panel, view.firstChild);
  }
  function sync() { syncNav(); syncToday(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-penny-today]');
    if (!b) return;
    if (b.dataset.pennyToday === 'due' && typeof window.startDueWrongReview === 'function') window.startDueWrongReview();
    else if (typeof window.startPractice === 'function' && window.state) window.startPractice(window.state.level, '');
  });
  function init() {
    sync();
    var view = document.getElementById('view');
    if (view) new MutationObserver(function () { sync(); }).observe(view, { childList: true, subtree: false });
    var nav = document.getElementById('tabbar');
    // Observe structural nav rebuilds, not class/hidden attributes.
    // syncNav() normalizes those same attributes; observing them here creates
    // a feedback loop with the router/workbench observers that own active state.
    if (nav) new MutationObserver(function () { syncNav(); }).observe(nav, { childList: true, subtree: true });
  }
  window.PennyIdentity = { moonPhase: moonPhase, dueQueue: dueQueue, nav: NAV };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
