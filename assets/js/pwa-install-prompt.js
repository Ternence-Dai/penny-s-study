'use strict';
/* PWA install prompt (penny-s-study, 2026-12-09).
 *
 * Light, dismissible, `beforeinstallprompt`-based install invitation.
 * The listener is registered at load because the event fires once and is
 * lost if missed; the banner itself is only ever shown when every gate
 * below passes:
 *   - the browser fired `beforeinstallprompt` (a deferred prompt exists);
 *   - the app is NOT already running installed
 *     (`display-mode: standalone` or iOS `navigator.standalone`);
 *   - the app is NOT in child mode. Child mode is the in-memory
 *     `state.childMode` flag owned by legacy-app.js (`enterChildMode` /
 *     `exitChildMode` / `startChildPractice` / `startAstronomyIntro`); it
 *     is re-checked at show time (not at load) because the user can enter
 *     or leave child mode after this script loads. The rendered
 *     "孩子模式状态" section is a second signal for the same state.
 *   - the prompt has not already been shown, dismissed or accepted in
 *     this session (sessionStorage flag, once per session, never nagging).
 *
 * Wording is an invitation to install, never a claim that the app is
 * already installed. The banner is a small card, never a blocking modal.
 * Nothing here touches the child question pool, FSRS scheduling or any
 * child-facing content: when child mode is active the banner stays hidden
 * and is removed if it was already visible.
 *
 * Defensive by design: every browser API is feature-checked and every
 * storage access is wrapped, so this file is a no-op (never a page error)
 * in environments without `beforeinstallprompt`, `matchMedia`,
 * `sessionStorage` or `MutationObserver` (for example the jsdom-based
 * a11y / DOM-snapshot harnesses).
 */
(function () {
  var STORAGE_KEY = 'penny-install-prompt-v1';
  var BANNER_ID = 'penny-install-prompt';
  var CHILD_MODE_MARKER = '[aria-label="孩子模式状态"]';

  var deferredPrompt = null;
  var banner = null;
  var observer = null;
  var readyListenerAttached = false;

  function safeSessionStorage() {
    try {
      return (typeof globalThis !== 'undefined' && globalThis.sessionStorage) || null;
    } catch (e) {
      return null;
    }
  }

  function hasSeenThisSession() {
    try {
      var storage = safeSessionStorage();
      return !!storage && storage.getItem(STORAGE_KEY) !== null;
    } catch (e) {
      return false;
    }
  }

  function markSeen(value) {
    try {
      var storage = safeSessionStorage();
      if (storage) storage.setItem(STORAGE_KEY, value || 'shown');
    } catch (e) {
      /* Storage unavailable: the in-memory banner state still prevents
         a second show in this page lifetime. */
    }
  }

  function isStandalone() {
    try {
      if (globalThis.navigator && globalThis.navigator.standalone === true) return true;
    } catch (e) {
      /* fall through to matchMedia */
    }
    try {
      if (typeof globalThis.matchMedia === 'function' &&
          globalThis.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (e) {
      /* matchMedia unavailable: not standalone */
    }
    return false;
  }

  /* Child mode lives in legacy-app.js as the in-memory `state.childMode`
     flag (classic script, so `window.state`). It is not persisted, so it
     must be read live at show time. The rendered child-mode section is
     checked as well, so the gate also holds if the flag ever moves. */
  function isChildMode() {
    try {
      if (globalThis.state && globalThis.state.childMode === true) return true;
    } catch (e) {
      /* fall through to the DOM marker */
    }
    try {
      var doc = globalThis.document;
      if (doc && typeof doc.querySelector === 'function' && doc.querySelector(CHILD_MODE_MARKER)) return true;
    } catch (e) {
      /* document unavailable: no DOM signal */
    }
    return false;
  }

  /* Pure gate: every condition is an explicit input so the rule can be
     unit-tested without a browser. */
  function shouldShowInstallPrompt(input) {
    input = input || {};
    if (!input.hasDeferredPrompt) return false;
    if (input.childMode) return false;
    if (input.standalone) return false;
    if (input.seenThisSession) return false;
    return true;
  }

  function canShowNow() {
    return shouldShowInstallPrompt({
      hasDeferredPrompt: !!deferredPrompt,
      childMode: isChildMode(),
      standalone: isStandalone(),
      seenThisSession: hasSeenThisSession()
    });
  }

  function hideBanner() {
    if (!banner) return;
    try {
      if (typeof banner.remove === 'function') banner.remove();
      else if (banner.parentNode) banner.parentNode.removeChild(banner);
    } catch (e) {
      /* already detached */
    }
    banner = null;
  }

  function buildBanner() {
    var doc = globalThis.document;
    var card = doc.createElement('div');
    card.id = BANNER_ID;
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', '安装星赛通到手机的提示');
    card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom, 0px));' +
      'z-index:9000;max-width:520px;margin:0 auto;padding:14px 16px;border:1px solid #cbd5e1;border-radius:14px;' +
      'background:#ffffff;color:#14202b;box-shadow:0 8px 28px rgba(0,0,0,.28);font:14px/1.6 system-ui,sans-serif;';
    var title = doc.createElement('div');
    title.textContent = '把星赛通装到手机上？';
    title.style.cssText = 'font-weight:700;font-size:15px;';
    var body = doc.createElement('div');
    body.textContent = '安装后可像 App 一样从主屏幕打开，离线也能继续学习。';
    body.style.cssText = 'margin-top:4px;color:#475569;font-size:13px;';
    var row = doc.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px;';
    var installButton = doc.createElement('button');
    installButton.type = 'button';
    installButton.textContent = '安装';
    installButton.style.cssText = 'min-height:44px;padding:8px 18px;border:0;border-radius:9px;' +
      'background:#1d4ed8;color:#ffffff;font-weight:700;font-size:14px;cursor:pointer;';
    installButton.addEventListener('click', function () {
      markSeen('installed');
      hideBanner();
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      if (promptEvent && typeof promptEvent.prompt === 'function') {
        try {
          var result = promptEvent.prompt();
          if (result && typeof result.catch === 'function') result.catch(function () {});
          if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
            promptEvent.userChoice.catch(function () {});
          }
        } catch (e) {
          /* The prompt may already have been consumed; dismissal stands. */
        }
      }
    });
    var dismissButton = doc.createElement('button');
    dismissButton.type = 'button';
    dismissButton.textContent = '以后再说';
    dismissButton.setAttribute('aria-label', '关闭安装提示');
    dismissButton.style.cssText = 'min-height:44px;padding:8px 14px;border:1px solid #cbd5e1;border-radius:9px;' +
      'background:#ffffff;color:#334155;font-size:14px;cursor:pointer;';
    dismissButton.addEventListener('click', function () {
      markSeen('dismissed');
      hideBanner();
    });
    row.appendChild(dismissButton);
    row.appendChild(installButton);
    card.appendChild(title);
    card.appendChild(body);
    card.appendChild(row);
    return card;
  }

  function showBanner() {
    if (banner) return false;
    if (!canShowNow()) return false;
    var doc = globalThis.document;
    if (!doc || !doc.body || typeof doc.createElement !== 'function') return false;
    try {
      banner = buildBanner();
      doc.body.appendChild(banner);
      markSeen('shown');
      return true;
    } catch (e) {
      banner = null;
      return false;
    }
  }

  /* Re-check the gates whenever the app re-renders (child mode is
     entered/exited by re-rendering #view): hide a visible banner the
     moment child mode appears, and offer the held deferred prompt once
     the user is back on a parent page. */
  function watchForChildModeChanges() {
    if (observer) return;
    try {
      var doc = globalThis.document;
      if (!doc || !doc.body || typeof MutationObserver !== 'function') return;
      observer = new MutationObserver(function () {
        if (banner && isChildMode()) hideBanner();
        else if (!banner) showBanner();
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    } catch (e) {
      observer = null;
    }
  }

  function maybeShowWhenReady() {
    var doc = globalThis.document;
    if (doc && doc.readyState === 'loading' && !readyListenerAttached) {
      readyListenerAttached = true;
      try {
        doc.addEventListener('DOMContentLoaded', function onReady() {
          try { doc.removeEventListener('DOMContentLoaded', onReady); } catch (e) {}
          showBanner();
          watchForChildModeChanges();
        });
        return;
      } catch (e) {
        /* fall through and try immediately */
      }
    }
    showBanner();
    watchForChildModeChanges();
  }

  function handleBeforeInstallPrompt(event) {
    try {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
    } catch (e) {
      /* preventDefault is best-effort */
    }
    deferredPrompt = event;
    maybeShowWhenReady();
  }

  function init() {
    try {
      if (typeof globalThis.addEventListener === 'function') {
        globalThis.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        globalThis.addEventListener('appinstalled', function () {
          markSeen('installed');
          hideBanner();
          deferredPrompt = null;
        });
      }
    } catch (e) {
      /* Install prompting is an enhancement; never break the page. */
    }
  }

  init();

  /* Test seam: the pure gate plus the live detectors, and the minimal
     hooks the vm tests drive (event capture, show/hide). */
  try {
    globalThis.PennyInstallPrompt = {
      STORAGE_KEY: STORAGE_KEY,
      BANNER_ID: BANNER_ID,
      shouldShowInstallPrompt: shouldShowInstallPrompt,
      isChildMode: isChildMode,
      isStandalone: isStandalone,
      hasSeenThisSession: hasSeenThisSession,
      handleBeforeInstallPrompt: handleBeforeInstallPrompt,
      showBanner: showBanner,
      hideBanner: hideBanner,
      hasDeferredPrompt: function () { return !!deferredPrompt; },
      bannerVisible: function () { return !!banner; }
    };
  } catch (e) {
    /* API exposure is test-only; the prompt still works without it. */
  }
})();
