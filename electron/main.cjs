const { app, BrowserWindow, ipcMain, dialog, shell, Menu, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const { DownloadManager } = require('./downloader.cjs');

const isDev = process.argv.includes('--dev');
let mainWindow = null;
let settings = { clipboardWatch: true, speedLimit: 0 };
let ignoreClipboardUntil = 0;
let lastClipboard = '';
let quitting = false;

function libraryFile() {
  return path.join(app.getPath('userData'), 'library.json');
}

function readLibrary() {
  try {
    const raw = fs.readFileSync(libraryFile(), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeLibrary(data) {
  const file = libraryFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data));
  fs.renameSync(temp, file);
  if (data && data.settings) settings = { ...settings, ...data.settings };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1100,
    minHeight: 720,
    title: 'FetchIt 2.0',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#F3FAF6',
    frame: false,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  const sendState = (maximized) => {
    if (!mainWindow.isDestroyed()) mainWindow.webContents.send('win:state', maximized);
  };
  mainWindow.on('maximize', () => sendState(true));
  mainWindow.on('unmaximize', () => sendState(false));

  if (isDev) {
    const devUrl = 'http://127.0.0.1:5173';
    const load = () => mainWindow.loadURL(devUrl);
    load();
    mainWindow.webContents.on('did-fail-load', () => setTimeout(load, 400));
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

const manager = new DownloadManager(
  () => mainWindow,
  () => Number(settings.speedLimit) || 0,
);

ipcMain.handle('library:load', () => {
  const data = readLibrary();
  if (data?.settings) settings = { ...settings, ...data.settings };
  return { data, downloadsPath: app.getPath('downloads') };
});

ipcMain.handle('library:save', (_event, data) => {
  writeLibrary(data);
  return true;
});

ipcMain.on('library:saveSync', (_event, data) => {
  try {
    writeLibrary(data);
    _event.returnValue = true;
  } catch (error) {
    _event.returnValue = false;
    console.error(error);
  }
});

ipcMain.handle('download:start', (_event, item) => manager.start(item));
ipcMain.handle('download:pause', (_event, id) => manager.pause(id));
ipcMain.handle('download:remove', (_event, payload) =>
  manager.remove(payload.id, payload.filePath, payload.deleteFile),
);

ipcMain.handle('dialog:folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});

ipcMain.handle('shell:open', async (_event, target) => {
  const error = await shell.openPath(target);
  return { ok: !error, error: error || null };
});

ipcMain.handle('shell:show', (_event, target) => {
  shell.showItemInFolder(target);
  return { ok: true };
});

function readClipboard() {
  try {
    const value = clipboard.readText();
    return typeof value === 'string' ? value.trim() : '';
  } catch {
    return '';
  }
}

ipcMain.on('clipboard:ignore', () => {
  ignoreClipboardUntil = Date.now() + 2500;
  lastClipboard = readClipboard();
});

ipcMain.on('win:min', () => mainWindow?.minimize());
ipcMain.on('win:max', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('win:close', () => mainWindow?.close());

function watchClipboard() {
  lastClipboard = readClipboard();
  setInterval(() => {
    if (!settings.clipboardWatch || !mainWindow || mainWindow.isDestroyed()) return;
    const text = readClipboard();
    if (!text || text === lastClipboard) return;
    lastClipboard = text;
    if (Date.now() < ignoreClipboardUntil) return;
    if (/^https?:\/\/\S+$/i.test(text) && text.length < 2000) {
      mainWindow.webContents.send('clipboard:url', text);
    }
  }, 1200);
}

if (process.platform === 'win32') app.setAppUserModelId('com.ccodersteam.fetchit');

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const existing = readLibrary();
  if (existing?.settings) settings = { ...settings, ...existing.settings };
  createWindow();
  watchClipboard();
});

app.on('before-quit', (event) => {
  if (quitting) return;
  event.preventDefault();
  quitting = true;
  manager.stopAll().finally(() => app.quit());
});

app.on('window-all-closed', () => {
  app.quit();
});
