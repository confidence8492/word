const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const fs = require('fs').promises;
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 600,
    height: 800,
    title: 'Simple Word Processor',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      devTools: true,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.on('context-menu', (e, params) => {
    const menu = Menu.buildFromTemplate([
      { label: 'Inspect', click: () => win.webContents.openDevTools() },
    ]);
    menu.popup({ window: win, x: params.x, y: params.y });
  });

  win.webContents.on('before-input-event', (event, input) => {
    if (input.control && input.shift && input.key.toLowerCase() === 'i') {
      win.webContents.openDevTools();
      event.preventDefault();
    }
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Handle file save
ipcMain.handle('save-file', async (event, content, filePath) => {
  try {
    if (filePath) {
      // 直接覆蓋現有檔案
      await fs.writeFile(filePath, content);
      return { success: true, filePath };
    } else {
      // 顯示儲存對話框
      const { filePath } = await dialog.showSaveDialog({
        title: 'Save Document',
        defaultPath: 'document.txt',
        filters: [{ name: 'Text Files', extensions: ['txt'] }],
      });

      if (filePath) {
        await fs.writeFile(filePath, content);
        return { success: true, filePath };
      }
      return { success: false, message: 'Save cancelled' };
    }
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// Handle file open
ipcMain.handle('open-file', async () => {
  try {
    const { filePaths } = await dialog.showOpenDialog({
      title: 'Open Document',
      filters: [{ name: 'Text Files', extensions: ['txt'] }],
      properties: ['openFile'],
    });

    if (filePaths && filePaths.length > 0) {
      const content = await fs.readFile(filePaths[0], 'utf-8');
      return { success: true, content, filePath: filePaths[0] };
    }
    return { success: false, message: 'Open cancelled' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});