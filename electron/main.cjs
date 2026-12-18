const { app, BrowserWindow, dialog, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

let serverHandle = null;
let mainWindow = null;

function ensurePersistentSecret(userDataDir) {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  const secretPath = path.join(userDataDir, 'session.secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
    // regenerate below
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.writeFileSync(secretPath, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function createAppWindow() {
  const userDataDir = app.getPath('userData');
  const dbPath = process.env.SQLITE_DB_PATH || path.join(userDataDir, 'data', 'clinica.db');
  const staticDir = path.join(app.getAppPath(), 'dist');

  process.env.NODE_ENV = 'production';
  process.env.SESSION_SECRET = ensurePersistentSecret(userDataDir);
  process.env.SQLITE_DB_PATH = dbPath;

  const { startDesktopServer } = require(path.join(app.getAppPath(), 'dist-server', 'server.cjs'));
  serverHandle = await startDesktopServer({
    staticDir,
    dbPath,
    preferredPort: 3000,
  });

  const iconCandidate = path.join(app.getAppPath(), 'build', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'Clínica Integrada',
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconCandidate) ? iconCandidate : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(serverHandle.url) && isSafeExternalUrl(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(serverHandle.url);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createAppWindow().catch((err) => {
      dialog.showErrorBox(
        'Clínica Integrada — Erro ao iniciar',
        `Não foi possível iniciar o servidor local da clínica.\n\n${err?.message || String(err)}`,
      );
      app.quit();
    });
  });

  app.on('before-quit', async (event) => {
    if (serverHandle) {
      event.preventDefault();
      const handle = serverHandle;
      serverHandle = null;
      try {
        await handle.close();
      } catch {
        // ignore close error
      }
      app.exit(0);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
