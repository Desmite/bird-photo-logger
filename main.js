const { app, BrowserWindow, ipcMain, shell, Menu, screen } = require('electron');
const path = require('node:path');
const { createLibrary } = require('./library');

if (process.env.BIRD_DEBUG_PORT) {
  app.commandLine.appendSwitch('remote-debugging-port', String(process.env.BIRD_DEBUG_PORT));
}

const TEST_MODE = !!process.env.BIRD_TEST;
let library = null;
let mainWindow = null;

function registerIpc(lib) {
  ipcMain.handle('store:get-state', () => lib.getState());
  ipcMain.handle('store:save-state', (event, state) => lib.saveState(state));
  ipcMain.handle('store:put-original', (event, payload) => lib.putOriginal(payload));
  ipcMain.handle('store:get-original', (event, id) => lib.getOriginal(id));
  ipcMain.handle('store:delete-original', (event, id) => lib.deleteOriginal(id));
  ipcMain.handle('store:replace-originals', (event, entries) => lib.replaceOriginals(entries));
  ipcMain.handle('store:open-library', () => shell.openPath(lib.rootDir));
  ipcMain.handle('store:library-path', () => lib.rootDir);
}

function createWindow() {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;
  mainWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 760,
    minHeight: 520,
    show: !TEST_MODE,
    backgroundColor: '#f3eee3',
    title: 'Bird Collection',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadFile('index.html');
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  return mainWindow;
}

function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        { label: 'Open library folder', click: () => shell.openPath(library.rootDir) },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
  ]);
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
    const rootDir = process.env.BIRD_LIBRARY_DIR || path.join(app.getPath('pictures'), 'Bird Collection');
    library = createLibrary(rootDir);
    library.ensure();
    registerIpc(library);
    Menu.setApplicationMenu(buildMenu());
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
