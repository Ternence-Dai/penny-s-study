/* Penny Science Lab — navigation companion for workbench layout v3. */
(function () {
  'use strict';

  const NAV_ITEMS = [
    { id: 'skp-daily-plan', label: '今日学习', icon: '◷' },
    { id: 'skp-subjects', label: '学科探索', icon: '✺' },
    { id: 'skp-visual-atlas', label: '图解实验', icon: '◈' },
    { id: 'skp-knowledge-graph', label: '知识网络', icon: '⌘' },
    { id: 'skp-open-data-lab', label: '科研数据', icon: '⌁' },
    { id: 'skp-experiment-lab', label: '实验档案', icon: '⌬' },
    { id: 'skp-wrong-answer-review', label: '错题复盘', icon: '↻' }
  ];

  let viewObserver = null;
  let activeNavObserver = null;
  let bound = false;

  function ensureSidebarLinks() {
    const nav = document.getElementById('tabbar');
    if (!nav || nav.querySelector('.studio-sidebar-links')) return;
    const science = nav.querySelector('[data-tab="science"]');
    if (!science) return;

    const links = document.createElement('section');
    links.className = 'studio-sidebar-links';
    links.setAttribute('aria-label', '科学学习工作区');
    links.innerHTML = '<div class="studio-sidebar-heading">SCIENCE WORKSPACE</div>' +
      NAV_ITEMS.map(item =>
        '<button type="button" class="studio-side-link" data-studio-scroll-to="' + item.id + '">' +
        '<span class="studio-side-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span></button>'
      ).join('');
    science.after(links);

    nav.addEventListener('click', event => {
      const button = event.target.closest('[data-studio-scroll-to]');
      if (!button || !nav.contains(button)) return;
      const id = button.dataset.studioScrollTo;
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      nav.querySelectorAll('[data-studio-scroll-to]').forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        if (active) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      });
    });
  }

  function decorateRoot() {
    const root = document.querySelector('#view .science-knowledge-platform');
    if (!root) return;
    if (window.PennyScienceStudio && typeof window.PennyScienceStudio.decorate === 'function') {
      window.PennyScienceStudio.decorate();
    }
    root.classList.add('science-studio-v1', 'studio-workbench-v3');
    root.dataset.workbenchLayout = 'v3';
  }

  function syncNavigation() {
    const view = document.getElementById('view');
    const nav = document.getElementById('tabbar');
    if (!view || !nav) return;
    ensureSidebarLinks();
    const scienceActive = !!view.querySelector('.science-knowledge-platform');

    // The science workspace owns the shared navigation while its root is
    // mounted. A legacy route or an earlier DOMContentLoaded callback can
    // leave the nav/group/home button hidden after the hub's first activation.
    // Reconcile those states after unified navigation has been constructed,
    // while letting CSS continue to choose desktop sidebar vs mobile tabs.
    if (scienceActive) {
      nav.hidden = false;
      nav.classList.remove('hidden');
      nav.removeAttribute('aria-hidden');
      nav.removeAttribute('inert');
      nav.style.removeProperty('display');

      const astronomyGroup = nav.querySelector('.unified-astronomy-group');
      if (astronomyGroup) {
        astronomyGroup.hidden = false;
        astronomyGroup.classList.remove('hidden');
        astronomyGroup.removeAttribute('aria-hidden');
        astronomyGroup.style.removeProperty('display');
      }
      const astronomyHeading = astronomyGroup?.querySelector('.unified-astronomy-heading');
      if (astronomyHeading) {
        astronomyHeading.hidden = false;
        astronomyHeading.classList.remove('hidden');
        astronomyHeading.removeAttribute('aria-hidden');
        astronomyHeading.style.removeProperty('display');
      }
      const astronomyHome = astronomyGroup?.querySelector('button[data-tab="home"]');
      if (astronomyHome) {
        astronomyHome.hidden = false;
        astronomyHome.classList.remove('hidden');
        astronomyHome.removeAttribute('aria-hidden');
        astronomyHome.style.removeProperty('display');
      }
    }

    nav.classList.toggle('science-nav-active', scienceActive);
    document.body.classList.toggle('science-workbench-active', scienceActive);
    const links = nav.querySelector('.studio-sidebar-links');
    if (links) links.setAttribute('aria-hidden', String(!scienceActive));
  }

  function observe() {
    const view = document.getElementById('view');
    if (!view) return;

    if (viewObserver) viewObserver.disconnect();
    viewObserver = new MutationObserver(() => {
      const root = view.querySelector('.science-knowledge-platform');
      if (root) decorateRoot();
      syncNavigation();
    });
    viewObserver.observe(view, { childList: true, subtree: true });

    decorateRoot();
    syncNavigation();
  }

  function init() {
    ensureSidebarLinks();
    observe();
    if (!bound) {
      bound = true;
      window.addEventListener('scroll', () => {
        const nav = document.getElementById('tabbar');
        const view = document.getElementById('view');
        if (!nav || !view || !view.querySelector('.science-knowledge-platform')) return;
        const visible = NAV_ITEMS.map(item => ({
          button: nav.querySelector('[data-studio-scroll-to="' + item.id + '"]'),
          section: document.getElementById(item.id)
        })).filter(item => item.button && item.section);
        let current = null;
        for (const item of visible) {
          if (item.section.getBoundingClientRect().top <= 150) current = item;
        }
        visible.forEach(item => {
          const active = item === current;
          item.button.classList.toggle('is-active', active);
          if (active) item.button.setAttribute('aria-current', 'location');
          else item.button.removeAttribute('aria-current');
        });
      }, { passive: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else init();

  window.PennyScienceWorkbenchLayout = Object.freeze({
    version: '3.0.0',
    decorate: decorateRoot,
    syncNavigation
  });
})();