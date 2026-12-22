'use strict';
/* 星赛通 desktop shell (Electron).
 * The web app loads ES modules via relative URLs, which fails under file://,
 * so the shell serves the bundled web/ folder from a local HTTP origin.
 * The port is kept stable (17365, see app.json) so the app's localStorage
 * data persists across launches (same local origin every time).
 * App name, zip name and port live in app.json next to this file.
 */
const { app, BrowserWindow, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, 'app.json'), 'utf8'));
const SLUG = CONFIG.zipName.replace(/-Windows-x64\.zip$/, '');
const WEB_ROOT = path.join(__dirname, 'web');
const PREFERRED_PORT = CONFIG.port;
const PORT_TRIES = 10;
const SMOKE_NAME = SLUG.toUpperCase().replace(/[^A-Z0-9]/g, '_');
function smokeArg(name) {
  const prefix = '--' + name + '=';
  const match = process.argv.find(value => value.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
}
function smokePath(kind) {
  const envName = SMOKE_NAME + '_SMOKE' + (kind === 'log' ? '_LOG' : '');
  return process.env[envName] || smokeArg('starrace-smoke' + (kind === 'log' ? '-log' : ''));
}
function smokeLog(message) {
  const target = smokePath('log');
  if (!target) return;
  try { fs.appendFileSync(target, new Date().toISOString() + ' ' + message + '\n'); }
  catch {}
}

// Keep this app's data in its own userData folder (named after the slug),
// separate from the browser version and from the other desktop shells.
app.setPath('userData', path.join(app.getPath('appData'), SLUG));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8'
};

function startServer(port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const url = new URL(req.url, 'http://127.0.0.1');
        smokeLog('HTTP ' + req.method + ' ' + url.pathname);
        let filePath = path.join(WEB_ROOT, decodeURIComponent(url.pathname));
        if (!filePath.startsWith(WEB_ROOT)) { res.writeHead(403); res.end(); return; }
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }
        smokeLog('HTTP resolve ' + filePath + ' exists=' + fs.existsSync(filePath));
        let data;
        try {
          // The packaged shell serves a finite set of local assets. Synchronous
          // reads avoid libuv thread-pool starvation when Chromium requests many
          // stylesheets and scripts at once during its first render.
          data = fs.readFileSync(filePath);
        } catch (err) {
          smokeLog('HTTP 404 ' + filePath + ' ' + err.code);
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        smokeLog('HTTP 200 ' + filePath + ' bytes=' + data.length);
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        res.end(data);
      } catch {
        res.writeHead(400); res.end();
      }
    });
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

async function listenOnStablePort() {
  for (let i = 0; i < PORT_TRIES; i++) {
    try { return await startServer(PREFERRED_PORT + i); }
    catch (err) { if (err.code !== 'EADDRINUSE') throw err; }
  }
  throw new Error('No free local port for ' + CONFIG.appName + ' desktop shell');
}

let mainWindow = null;
let localServer = null;

async function createWindow() {
  const smokeOutput = smokePath('output');
  smokeLog('createWindow: starting local server; smoke=' + String(!!smokeOutput));
  localServer = await listenOnStablePort();
  const port = localServer.address().port;
  smokeLog('local server listening on 127.0.0.1:' + port + '; root=' + WEB_ROOT);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    title: CONFIG.appName,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  smokeLog('BrowserWindow created');
  mainWindow.webContents.on('did-start-loading', () => smokeLog('webContents did-start-loading'));
  mainWindow.webContents.on('dom-ready', () => smokeLog('webContents dom-ready'));
  mainWindow.webContents.on('did-finish-load', () => smokeLog('webContents did-finish-load'));
  mainWindow.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) =>
    smokeLog('webContents did-fail-load main=' + isMainFrame + ' code=' + code + ' description=' + description + ' url=' + url));
  mainWindow.webContents.on('render-process-gone', (_event, details) => smokeLog('render-process-gone ' + JSON.stringify(details)));
  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) =>
    smokeLog('renderer console level=' + level + ' line=' + line + ' source=' + sourceId + ': ' + message));
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith('http://127.0.0.1')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  // The renderer can produce its first frame before all DOMContentLoaded
  // handlers finish synchronous course assembly. Treat a visible, non-empty
  // first frame as the desktop startup boundary; browser regression separately
  // verifies interaction and route behavior.
  let startupReadySource = null;
  const ready = new Promise((resolve, reject) => {
    let settled = false;
    const timeout = setTimeout(() => finish(new Error('Timed out waiting for the desktop first render')), 60000);
    function finish(error, source) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      mainWindow.webContents.removeListener('did-finish-load', onDidFinishLoad);
      if (error) reject(error);
      else {
        startupReadySource = source;
        resolve(source);
      }
    }
    function onDidFinishLoad() {
      smokeLog('webContents did-finish-load; waiting for route activation');
      finish(null, 'did-finish-load');
    }
    // ready-to-show can fire after the first paint but before the document's
    // synchronous scripts and DOMContentLoaded handlers finish. Do not run
    // renderer smoke commands until the full document load event has completed.
    mainWindow.webContents.once('did-finish-load', onDidFinishLoad);
    smokeLog('loadURL start');
    mainWindow.loadURL('http://127.0.0.1:' + port + '/').catch(error => {
      smokeLog('loadURL rejected: ' + error.stack);
      finish(error);
    });
  });
  await ready;
  smokeLog('desktop startup boundary=' + startupReadySource);
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) mainWindow.show();

  // Desktop smoke is complete only when the science learning home has
  // actually activated and built its unified navigation. A generic first paint
  // can still show the legacy astronomy shell while synchronous initialization
  // is running, so it is not a sufficient product acceptance signal.
  if (smokeOutput) {
    smokeLog('waiting for science workspace readiness; first-render=' + startupReadySource);
    let timeoutHandle;
    const workspaceReady = await Promise.race([
      mainWindow.webContents.executeJavaScript(`new Promise(resolve => {
        const started = Date.now();
        const inspect = () => {
          const root = document.querySelector('#view .science-knowledge-platform');
          const nav = document.getElementById('tabbar');
          const hub = window.PennyScienceHub;
          const scienceEntry = nav?.querySelector('button[data-tab="science"]');
          // The real initial route is Astronomy. For a desktop science-home
          // smoke, exercise the actual navigation entry before checking the
          // science workspace rather than waiting for an activation that was
          // never requested.
          if (!window.__starraceSmokeScienceActivationRequested &&
              scienceEntry && hub && typeof hub.activate === 'function') {
            window.__starraceSmokeScienceActivationRequested = true;
            scienceEntry.click();
          }
          const activeRoot = document.querySelector('#view .science-knowledge-platform');
          const snapshot = {
            title: document.title,
            pageTitle: document.getElementById('navTitle')?.textContent || '',
            scienceApi: !!(hub && typeof hub.isActive === 'function'),
            scienceActive: !!(hub && typeof hub.isActive === 'function' && hub.isActive()),
            scienceRoot: !!activeRoot,
            scienceHeading: activeRoot?.querySelector('.skp-hero h2')?.textContent?.trim() || '',
            unifiedNavigation: nav?.dataset.unifiedNavigation || '',
            scienceNavigation: !!nav?.querySelector('button[data-tab="science"]'),
            childMode: !!(window.state && window.state.childMode)
          };
          if (snapshot.scienceActive && snapshot.scienceRoot &&
              snapshot.unifiedNavigation === 'v1' && snapshot.scienceNavigation) {
            resolve({ ready: true, elapsedMs: Date.now() - started, ...snapshot });
          } else if (Date.now() - started >= 45000) {
            resolve({ ready: false, elapsedMs: Date.now() - started, ...snapshot });
          }
        };
        const timer = setInterval(inspect, 250);
        inspect();
      })` , true),
      new Promise((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('Timed out waiting for science workspace readiness in the renderer')), 50000);
      })
    ]).finally(() => clearTimeout(timeoutHandle));
    smokeLog('science workspace readiness: ' + JSON.stringify(workspaceReady));
    if (!workspaceReady.ready) {
      throw new Error('Desktop smoke did not reach the science learning home: ' + JSON.stringify(workspaceReady));
    }
    await mainWindow.webContents.executeJavaScript(
      'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))'
    );
    smokeLog('capturePage start; ready=' + startupReadySource);
    const image = await mainWindow.capturePage();
    if (!image || image.isEmpty()) throw new Error('Desktop smoke capture returned an empty image');
    fs.mkdirSync(path.dirname(smokeOutput), { recursive: true });
    fs.writeFileSync(smokeOutput, image.toPNG());
    smokeLog('screenshot written bytes=' + fs.statSync(smokeOutput).size);
    app.quit();
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  smokeLog('single-instance lock unavailable; quitting');
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  app.whenReady().then(createWindow).catch(err => {
    smokeLog('createWindow failed: ' + (err && err.stack || err));
    console.error(err);
    app.quit();
  });
  app.on('before-quit', () => {
    smokeLog('before-quit');
    // Tear down Chromium first, then the local server and any keep-alive sockets.
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy();
    if (localServer?.listening) {
      localServer.closeAllConnections?.();
      localServer.close();
      smokeLog('local HTTP server closed');
    }
  });
  app.on('window-all-closed', () => app.quit());
}
