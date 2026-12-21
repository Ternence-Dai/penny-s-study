/* Penny Science Lab — unified application navigation.
 * Science becomes the default workspace. Legacy astronomy routes remain intact
 * but are presented as one grouped destination instead of peer-level windows.
 */
(function () {
  'use strict';

  const ASTRONOMY_ROUTES = [
    { id: 'learn', label: '知识地图', icon: '✧' },
    { id: 'practice', label: '专项练习', icon: '⌁' },
    { id: 'exam', label: '竞赛模拟', icon: '◷' },
    { id: 'wrong', label: '错题复习', icon: '↻' },
    { id: 'ai', label: '知识助教', icon: '⌘' },
    { id: 'news', label: '读报与观测', icon: '◎' }
  ];
  const ASTRONOMY_PAGES = new Set(['home', 'learn', 'learnDetail', 'practice', 'exam', 'result', 'wrong', 'ai', 'news']);
  let observer = null;

  function buttonFor(nav, id, label, icon) {
    let button = nav.querySelector('button[data-tab="' + id + '"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.dataset.tab = id;
    }
    button.className = '';
    button.innerHTML = '<span class="ico" aria-hidden="true">' + icon + '</span><span class="unified-nav-label">' + label + '</span>';
    return button;
  }

  function buildNavigation() {
    const nav = document.getElementById('tabbar');
    if (!nav || nav.dataset.unifiedNavigation === 'v1') return;
    const science = buttonFor(nav, 'science', '科学探索', '✺');
    const home = buttonFor(nav, 'home', '天文专项', '🪐');
    const profile = buttonFor(nav, 'profile', '学习档案', '◉');

    const group = document.createElement('section');
    group.className = 'unified-astronomy-group';
    group.setAttribute('aria-label', '天文专项功能');
    const heading = document.createElement('div');
    heading.className = 'unified-astronomy-heading';
    heading.appendChild(home);
    const children = document.createElement('div');
    children.className = 'unified-astronomy-children';
    children.setAttribute('aria-label', '天文专项二级导航');

    ASTRONOMY_ROUTES.forEach(item => {
      const routeButton = buttonFor(nav, item.id, item.label, item.icon);
      routeButton.classList.add('unified-astronomy-route');
      routeButton.dataset.unifiedAstronomyRoute = item.id;
      children.appendChild(routeButton);
    });

    nav.replaceChildren(science, group, profile);
    group.append(heading, children);
    nav.dataset.unifiedNavigation = 'v1';
    nav.classList.add('unified-primary-navigation');

    // Do not mutate the legacy TABS list: the legacy renderer recognizes this
    // route group through PennyUnifiedWorkspace and keeps the old resume flow.
    if (window.TITLES) {
      Object.assign(window.TITLES, {
        home: '天文专项工作台',
        learn: '天文知识地图',
        practice: '天文专项练习',
        exam: '天文竞赛模拟',
        wrong: '错题复习中心',
        ai: '天文知识助教',
        news: '天文读报与观测',
        profile: '学习档案'
      });
    }
    nav.addEventListener('click', event => {
      const routeButton = event.target.closest('[data-unified-astronomy-route]');
      if (!routeButton) return;
      // The legacy tabbar handler continues to own the actual route transition.
      // This listener only supplies nested-navigation state and never duplicates it.
      group.dataset.lastSelectedRoute = routeButton.dataset.unifiedAstronomyRoute;
    });
  }

  function contextNav(page) {
    const activeRoute = page === 'learnDetail' ? 'learn' : page === 'result' ? 'exam' : page;
    const nav = document.createElement('nav');
    nav.className = 'unified-context-nav';
    nav.setAttribute('aria-label', '天文专项页面导航');
    nav.innerHTML = ASTRONOMY_ROUTES.map(item => {
      const active = activeRoute === item.id;
      return '<button type="button" data-unified-route="' + item.id + '"' +
        (active ? ' class="is-active" aria-current="page"' : '') +
        '><span aria-hidden="true">' + item.icon + '</span><b>' + item.label + '</b></button>';
    }).join('');
    return nav;
  }

  function sync() {
    const nav = document.getElementById('tabbar');
    const view = document.getElementById('view');
    if (!nav || !view || nav.dataset.unifiedNavigation !== 'v1') return;
    const scienceActive = !!(window.PennyScienceHub &&
      typeof window.PennyScienceHub.isActive === 'function' &&
      window.PennyScienceHub.isActive());
    const page = window.state && typeof window.state.page === 'string' ? window.state.page : 'home';
    const science = nav.querySelector('[data-tab="science"]');
    const home = nav.querySelector('[data-tab="home"]');
    const profile = nav.querySelector('[data-tab="profile"]');
    const group = nav.querySelector('.unified-astronomy-group');
    // 严格孩子模式：隐藏科学探索入口（activate 另有守卫）。
    if (science) science.hidden = !!(window.state && window.state.childMode);
    science?.classList.toggle('active', scienceActive);
    home?.classList.toggle('active', !scienceActive && ASTRONOMY_PAGES.has(page));
    profile?.classList.toggle('active', !scienceActive && page === 'profile');
    [science, home, profile].forEach(button => {
      if (!button) return;
      if (button.classList.contains('active')) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    group?.classList.toggle('is-current', !scienceActive && ASTRONOMY_PAGES.has(page));
    group?.querySelectorAll('[data-unified-astronomy-route]').forEach(button => {
      const active = !scienceActive && button.dataset.unifiedAstronomyRoute === page;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });

    const existing = view.querySelector(':scope > .unified-context-nav');
    const showContext = !scienceActive && ASTRONOMY_PAGES.has(page);
    if (showContext) {
      if (!existing || existing.dataset.route !== page) {
        existing?.remove();
        const bar = contextNav(page);
        bar.dataset.route = page;
        view.insertBefore(bar, view.firstChild);
      }
    } else if (existing) {
      existing.remove();
    }
  }

  function bindContextRoutes() {
    const view = document.getElementById('view');
    if (!view || view.dataset.unifiedRouteHandler === 'v1') return;
    view.dataset.unifiedRouteHandler = 'v1';
    view.addEventListener('click', event => {
      const button = event.target.closest('[data-unified-route]');
      if (!button || !view.contains(button)) return;
      const route = button.dataset.unifiedRoute;
      if (!ASTRONOMY_ROUTES.some(item => item.id === route) || typeof window.go !== 'function') return;
      event.preventDefault();
      event.stopPropagation();
      window.setTimeout(() => {
        if (button.isConnected) window.go(route);
      }, 200);
    });
    observer = new MutationObserver(() => sync());
    observer.observe(view, { childList: true, subtree: false });
  }

  function init() {
    buildNavigation();
    bindContextRoutes();
    sync();
    // Make the eight-domain science platform the actual first landing surface,
    // rather than requiring users to discover it beside the astronomy app.
    if (window.PennyScienceHub && typeof window.PennyScienceHub.activate === 'function' &&
        typeof window.PennyScienceHub.isActive === 'function' &&
        !window.PennyScienceHub.isActive()) {
      window.PennyScienceHub.activate();
    }
    sync();
    window.PennyUnifiedWorkspace = Object.freeze({
      version: '1.0.0',
      astronomyRoutes: ASTRONOMY_ROUTES.map(item => item.id),
      isAstronomyRoute: page => ASTRONOMY_PAGES.has(page),
      sync
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else init();
})();
