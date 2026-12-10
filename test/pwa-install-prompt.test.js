// PWA install prompt (2026-12-09): the banner is a parent-page-only,
// once-per-session invitation. It must never appear in child mode
// (`state.childMode` in legacy-app.js, re-checked live at show time),
// never when the app already runs installed (standalone), never twice in
// one session, and never claim the app is installed.
//
// The real module (assets/js/pwa-install-prompt.js, classic script) is
// loaded in a vm against a minimal fake DOM, mirroring the vm-segment
// pattern of test/fsrs-shadow.test.js. The pure gate is exercised
// directly; the banner lifecycle is exercised through the captured
// `beforeinstallprompt` listener and the captured MutationObserver.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const promptSource = fs.readFileSync(
  new URL('../assets/js/pwa-install-prompt.js', import.meta.url), 'utf8');
const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const workerSource = fs.readFileSync(
  new URL('../service-worker.js', import.meta.url), 'utf8');

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.style = {};
    this.parentNode = null;
    this.textContent = '';
    this.id = '';
    this.type = '';
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const at = this.children.indexOf(child);
    if (at >= 0) this.children.splice(at, 1);
    child.parentNode = null;
    return child;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }
  click() { for (const fn of this.listeners.get('click') || []) fn(); }
  querySelector(selector) {
    if (selector.startsWith('#') && this.id === selector.slice(1)) return this;
    const label = /^\[aria-label="([^"]+)"\]$/.exec(selector);
    if (label && this.getAttribute('aria-label') === label[1]) return this;
    for (const child of this.children) {
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
  querySelectorAll(selector) {
    const out = [];
    const matches = (el) => {
      if (selector.startsWith('#')) return el.id === selector.slice(1);
      const label = /^\[aria-label="([^"]+)"\]$/.exec(selector);
      if (label) return el.getAttribute('aria-label') === label[1];
      return false;
    };
    if (matches(this)) out.push(this);
    for (const child of this.children) out.push(...child.querySelectorAll(selector));
    return out;
  }
}

function mapStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); }
  };
}

function makeContext({ childMode = false, standaloneMatch = false, iosStandalone = false } = {}) {
  const listeners = {};
  const body = new FakeElement('body');
  const documentListeners = {};
  const document = {
    readyState: 'complete',
    body,
    createElement: (tag) => new FakeElement(tag),
    querySelector: (selector) => body.querySelector(selector),
    addEventListener: (type, fn) => { documentListeners[type] = fn; },
    removeEventListener: (type) => { delete documentListeners[type]; }
  };
  const observers = [];
  class FakeMutationObserver {
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe() {}
    disconnect() {}
  }
  const sessionStorage = mapStorage();
  const sandbox = {
    console: { warn() {}, error() {} },
    document,
    navigator: iosStandalone ? { standalone: true } : {},
    sessionStorage,
    matchMedia: () => ({ matches: standaloneMatch }),
    MutationObserver: FakeMutationObserver,
    addEventListener: (type, fn) => { listeners[type] = fn; },
    state: { childMode }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(promptSource, sandbox);
  const api = sandbox.PennyInstallPrompt;
  assert.ok(api, 'module must expose PennyInstallPrompt');
  return {
    api, sandbox, listeners, document, body, sessionStorage, observers,
    fireObservers() { for (const observer of [...observers]) observer.callback([], observer); },
    dispatchBeforeInstallPrompt() {
      const event = {
        defaultPrevented: false,
        promptCalled: false,
        preventDefault() { this.defaultPrevented = true; },
        prompt() { this.promptCalled = true; return Promise.resolve(); },
        userChoice: Promise.resolve({ outcome: 'accepted' })
      };
      assert.ok(listeners.beforeinstallprompt, 'beforeinstallprompt listener must be registered at load');
      listeners.beforeinstallprompt(event);
      return event;
    },
    banner() { return body.querySelector('#penny-install-prompt'); }
  };
}

function bannerButtons(ctx) {
  const banner = ctx.banner();
  assert.ok(banner, 'banner must be present');
  const buttons = [];
  const walk = (el) => {
    if (el.tagName === 'BUTTON') buttons.push(el);
    for (const child of el.children) walk(child);
  };
  walk(banner);
  return buttons;
}

// ---- wiring: index.html loads the module early, service worker untouched ----

test('pwa install prompt: index wires the module before the app scripts', () => {
  assert.ok(indexHtml.includes('<script src="./assets/js/pwa-install-prompt.js"></script>'),
    'index.html must load pwa-install-prompt.js');
  const promptAt = indexHtml.indexOf('pwa-install-prompt.js');
  const legacyAt = indexHtml.indexOf('assets/js/legacy-app.js');
  assert.ok(promptAt >= 0 && legacyAt > promptAt,
    'the install-prompt listener must register before legacy-app.js loads');
  assert.ok(workerSource.includes("'./assets/js/pwa-install-prompt.js'"),
    'the install-prompt module must be included in the install-time offline shell');
  assert.match(workerSource, /const CACHE_NAME = 'penny-study-shell-v43'/,
    'precache changes must invalidate the previous offline shell cache');
  assert.match(indexHtml, /readability-accessibility-v10\.css[^"']*["'][^>]*>\s*<\/head>/s,
    'the prompt script must not sit after the readability stylesheet: validate-readability requires it to close the head');
});

test('pwa install prompt: wording invites installation, never claims it', () => {
  assert.ok(!promptSource.includes('已安装') && !promptSource.includes('已经安装'),
    'wording must never claim the app is installed');
  assert.match(promptSource, /把星赛通装到手机上？/);
  assert.match(promptSource, /安装后可像 App 一样从主屏幕打开/);
});

// ---- pure gate ----

test('pwa install prompt: gate needs a deferred prompt, parent mode, browser, fresh session', () => {
  const ctx = makeContext();
  const gate = ctx.api.shouldShowInstallPrompt;
  assert.equal(gate({ hasDeferredPrompt: true, childMode: false, standalone: false, seenThisSession: false }), true);
  assert.equal(gate({ hasDeferredPrompt: false, childMode: false, standalone: false, seenThisSession: false }), false,
    'no deferred prompt, no banner');
  assert.equal(gate({ hasDeferredPrompt: true, childMode: true, standalone: false, seenThisSession: false }), false,
    'child mode must never see the banner');
  assert.equal(gate({ hasDeferredPrompt: true, childMode: false, standalone: true, seenThisSession: false }), false,
    'already-installed (standalone) must never see the banner');
  assert.equal(gate({ hasDeferredPrompt: true, childMode: false, standalone: false, seenThisSession: true }), false,
    'once per session: no second show after show/dismiss/install');
});

// ---- live lifecycle in the vm ----

test('pwa install prompt: parent page shows the banner once when the event fires', () => {
  const ctx = makeContext();
  const event = ctx.dispatchBeforeInstallPrompt();
  assert.equal(event.defaultPrevented, true, 'the browser mini-infobar must be suppressed');
  assert.ok(ctx.banner(), 'banner appears on a parent page');
  assert.equal(ctx.sessionStorage.getItem('penny-install-prompt-v1'), 'shown');
  assert.ok(ctx.api.hasDeferredPrompt(), 'the deferred prompt is held for the install button');
  ctx.dispatchBeforeInstallPrompt();
  assert.equal(ctx.body.querySelectorAll('#penny-install-prompt').length, 1,
    'a second event in the same session must not stack a second banner');
});

test('pwa install prompt: standalone suppresses the banner (matchMedia and iOS)', () => {
  const viaMatchMedia = makeContext({ standaloneMatch: true });
  viaMatchMedia.dispatchBeforeInstallPrompt();
  assert.equal(viaMatchMedia.banner(), null, 'display-mode: standalone must suppress the banner');
  const viaIos = makeContext({ iosStandalone: true });
  viaIos.dispatchBeforeInstallPrompt();
  assert.equal(viaIos.banner(), null, 'navigator.standalone must suppress the banner');
});

test('pwa install prompt: child mode suppresses, leaving child mode re-offers the held prompt', () => {
  const ctx = makeContext({ childMode: true });
  ctx.dispatchBeforeInstallPrompt();
  assert.equal(ctx.banner(), null, 'child mode must never see the banner');
  assert.ok(ctx.api.hasDeferredPrompt(), 'the deferred prompt is held, not consumed, while in child mode');
  ctx.sandbox.state.childMode = false;
  ctx.fireObservers();
  assert.ok(ctx.banner(), 'returning to a parent page re-offers the held prompt');
});

test('pwa install prompt: the rendered child-mode section also gates the banner', () => {
  const ctx = makeContext();
  const marker = new FakeElement('section');
  marker.setAttribute('aria-label', '孩子模式状态');
  ctx.body.appendChild(marker);
  ctx.dispatchBeforeInstallPrompt();
  assert.equal(ctx.banner(), null, 'the child-mode DOM marker must gate the banner even without the state flag');
});

test('pwa install prompt: entering child mode hides a visible banner', () => {
  const ctx = makeContext();
  ctx.dispatchBeforeInstallPrompt();
  assert.ok(ctx.banner(), 'banner visible on the parent page');
  ctx.sandbox.state.childMode = true;
  ctx.fireObservers();
  assert.equal(ctx.banner(), null, 'entering child mode must hide the banner');
});

test('pwa install prompt: dismiss removes the banner and blocks re-show this session', () => {
  const ctx = makeContext();
  ctx.dispatchBeforeInstallPrompt();
  const buttons = bannerButtons(ctx);
  assert.equal(buttons.length, 2);
  const dismiss = buttons.find((button) => button.textContent === '以后再说');
  assert.ok(dismiss, 'a visible dismiss button is required');
  dismiss.click();
  assert.equal(ctx.banner(), null, 'dismiss removes the banner');
  assert.equal(ctx.sessionStorage.getItem('penny-install-prompt-v1'), 'dismissed');
  ctx.fireObservers();
  ctx.dispatchBeforeInstallPrompt();
  assert.equal(ctx.banner(), null, 'dismissed in this session: never re-shown');
});

test('pwa install prompt: install calls the deferred prompt and marks the session', () => {
  const ctx = makeContext();
  const event = ctx.dispatchBeforeInstallPrompt();
  const buttons = bannerButtons(ctx);
  const install = buttons.find((button) => button.textContent === '安装');
  assert.ok(install, 'an install button is required');
  assert.match(install.style.cssText, /min-height:44px/, 'install target meets the 44px touch minimum');
  install.click();
  assert.equal(event.promptCalled, true, 'install must invoke the held deferred prompt');
  assert.equal(ctx.banner(), null, 'install removes the banner');
  assert.equal(ctx.sessionStorage.getItem('penny-install-prompt-v1'), 'installed');
  assert.equal(ctx.api.hasDeferredPrompt(), false, 'the consumed prompt is cleared');
  ctx.dispatchBeforeInstallPrompt();
  assert.equal(ctx.banner(), null, 'installed in this session: never re-shown');
});
