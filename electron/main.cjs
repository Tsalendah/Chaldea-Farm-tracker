'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const {
  app,
  BrowserWindow,
  ipcMain,
  net,
  protocol,
  shell,
} = require('electron');
const { autoUpdater } = require('electron-updater');

const APP_SCHEME = 'app';
const APP_HOST = 'chaldea';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const OUT_DIR = path.resolve(__dirname, '..', 'out');
const ICON_PATH = path.resolve(__dirname, '..', 'build', 'icon.png');

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

let mainWindow = null;
let currentStatus = {
  state: app.isPackaged ? 'idle' : 'dev',
  message: app.isPackaged
    ? undefined
    : 'In-app updates run inside the packaged desktop app.',
};

function sendUpdateStatus(next) {
  currentStatus = {
    ...next,
    checkedAt: next.checkedAt ?? currentStatus.checkedAt,
  };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', currentStatus);
  }
}

function stripReleaseNotes(notes) {
  if (!notes) return undefined;
  if (typeof notes === 'string') {
    return notes.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (Array.isArray(notes)) {
    return notes
      .map((item) => (typeof item?.note === 'string' ? item.note : ''))
      .join(' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return undefined;
}

function formatUpdateError(err) {
  const raw = err instanceof Error ? err.message : String(err || 'Update error');
  if (/404|Cannot find latest\.yml|no published versions/i.test(raw)) {
    return 'No published release was found on GitHub yet.';
  }
  if (/ERR_INTERNET_DISCONNECTED|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i.test(raw)) {
    return 'Could not reach GitHub. Check your internet connection.';
  }
  return raw;
}

function resolveStaticFile(requestUrl) {
  const parsed = new URL(requestUrl);
  let pathname = decodeURIComponent(parsed.pathname);
  if (pathname === '/' || pathname === '') {
    pathname = '/index.html';
  }

  const relativePath = pathname.replace(/^\/+/, '');
  let candidate = path.resolve(OUT_DIR, relativePath);

  if (candidate !== OUT_DIR && !candidate.startsWith(OUT_DIR + path.sep)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  } else if (!path.extname(candidate) && fs.existsSync(`${candidate}.html`)) {
    candidate = `${candidate}.html`;
  } else if (!fs.existsSync(candidate) && !path.extname(candidate)) {
    candidate = path.join(OUT_DIR, 'index.html');
  }

  if (!fs.existsSync(candidate)) {
    return null;
  }
  return candidate;
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    const filePath = resolveStaticFile(request.url);
    if (!filePath) {
      return new Response('Not Found', { status: 404 });
    }
    const response = await net.fetch(pathToFileURL(filePath).toString());
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext];
    if (!contentType) {
      return response;
    }
    const headers = new Headers(response.headers);
    headers.set('content-type', contentType);
    return new Response(response.body, {
      status: response.status,
      headers,
    });
  });
}

function configureAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({
      state: 'checking',
      message: 'Checking GitHub Releases for updates...',
      checkedAt: new Date().toISOString(),
    });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      state: 'available',
      version: info.version,
      releaseNotes: stripReleaseNotes(info.releaseNotes),
      message: `Version ${info.version} is ready to download.`,
      checkedAt: new Date().toISOString(),
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateStatus({
      state: 'not-available',
      version: info?.version || app.getVersion(),
      message: 'You are on the latest version.',
      checkedAt: new Date().toISOString(),
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      state: 'downloading',
      version: currentStatus.version,
      percent: Math.round(progress.percent),
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total,
      message: `Downloading update (${Math.round(progress.percent)}%)...`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      state: 'downloaded',
      version: info.version,
      releaseNotes: stripReleaseNotes(info.releaseNotes),
      percent: 100,
      message: `Version ${info.version} downloaded. Restart to install.`,
    });
  });

  autoUpdater.on('error', (err) => {
    sendUpdateStatus({
      state: 'error',
      message: formatUpdateError(err),
      checkedAt: new Date().toISOString(),
    });
  });
}

function registerIpcHandlers() {
  ipcMain.handle('app:getInfo', () => ({
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    platform: process.platform,
  }));

  ipcMain.handle('updater:check', async () => {
    if (!app.isPackaged) {
      const devStatus = {
        state: 'dev',
        message: 'In-app updates run inside the packaged desktop app.',
        checkedAt: new Date().toISOString(),
      };
      sendUpdateStatus(devStatus);
      return devStatus;
    }

    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      sendUpdateStatus({
        state: 'error',
        message: formatUpdateError(err),
        checkedAt: new Date().toISOString(),
      });
    }
    return currentStatus;
  });

  ipcMain.handle('updater:download', async () => {
    if (!app.isPackaged) {
      return currentStatus;
    }
    try {
      sendUpdateStatus({
        state: 'downloading',
        version: currentStatus.version,
        percent: 0,
        message: 'Starting download...',
      });
      await autoUpdater.downloadUpdate();
    } catch (err) {
      sendUpdateStatus({
        state: 'error',
        message: formatUpdateError(err),
        checkedAt: new Date().toISOString(),
      });
    }
    return currentStatus;
  });

  ipcMain.handle('updater:install', () => {
    if (!app.isPackaged) return;
    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#000000',
    title: 'Chaldea Farm Tracker',
    autoHideMenuBar: true,
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch {
      // Ignore malformed external URLs
    }
    return { action: 'deny' };
  });

  mainWindow.loadURL(`${APP_ORIGIN}/`);

  mainWindow.once('ready-to-show', () => {
    if (app.isPackaged) {
      setTimeout(() => {
        autoUpdater.checkForUpdates().catch(() => {});
      }, 4000);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    registerAppProtocol();
    configureAutoUpdater();
    registerIpcHandlers();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
