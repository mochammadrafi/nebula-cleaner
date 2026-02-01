import { app, BrowserWindow, ipcMain, screen, shell, dialog, nativeImage, session } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV === 'development';

const paths = {
  icon: isDev ? path.join(__dirname, '../resources/icons/icon.png') : path.join(process.resourcesPath, 'resources', 'icons', 'icon.png'),
  database: isDev ? path.join(__dirname, '../resources/storages/directories.json') : path.join(process.resourcesPath, 'resources', 'storages', 'directories.json'),
  totalDeleted: path.join(app.getPath('userData'), 'totalDeleted.json'),
  scanHistory: path.join(app.getPath('userData'), 'scanHistory.json'),
  lastCacheScan: path.join(app.getPath('userData'), 'lastCacheScan.json'),
};

const libraryDirs = () => {
  const home = os.homedir();
  return [
    path.join(home, 'Library', 'Application Support'),
    path.join(home, 'Library', 'Caches'),
    path.join(home, 'Library', 'Containers'),
    path.join(home, 'Library', 'Preferences'),
    path.join(home, 'Library', 'Logs'),
    path.join(home, 'Library', 'Saved Application State'),
    path.join(home, 'Library', 'Group Containers'),
  ];
};

const emptyBreakdown = () => ({
  applicationSupport: 0, caches: 0, containers: 0, preferences: 0,
  logs: 0, savedState: 0, groupContainers: 0,
});

function readJson(filePath, defaultValue = null) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (_) {}
  return defaultValue;
}

function writeJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('writeJson', filePath, err);
  }
}

async function requireDiskAccess(showDialog = true) {
  if (process.platform !== 'darwin') return { ok: true };
  try {
    const testPath = path.join(os.homedir(), 'Library', 'Application Support');
    await fs.promises.access(testPath, fs.constants.R_OK);
    await fs.promises.readdir(testPath, { withFileTypes: true });
    return { ok: true };
  } catch (e) {
    if (e.code === 'EACCES' || e.code === 'EPERM') {
      if (showDialog) {
        const { response } = await dialog.showMessageBox({
          type: 'warning',
          title: 'Full Disk Access Required',
          message: 'Nebula needs Full Disk Access to scan and clean directories.',
          detail: 'System Settings → Privacy & Security → Full Disk Access → enable Nebula.',
          buttons: ['Open System Settings', 'Cancel'],
          defaultId: 0,
          cancelId: 1,
        });
        if (response === 0) shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles');
      }
      return { ok: false };
    }
    return { ok: true };
  }
}

function isProtected(name) {
  return name.startsWith('com.apple.') || name === 'FamilyCircle';
}

async function getDirSize(dirPath) {
  if (isProtected(path.basename(path.normalize(dirPath)))) return 0;
  try {
    const st = await fs.promises.lstat(dirPath);
    if (st.isSymbolicLink()) return 0;
    if (!st.isDirectory()) return st.size;
    const names = await fs.promises.readdir(dirPath);
    const sizes = await Promise.all(
      names.map((name) => {
        const full = path.join(dirPath, name);
        if (isProtected(path.basename(full))) return 0;
        return getDirSize(full).catch(() => 0);
      })
    );
    return sizes.reduce((a, b) => a + b, 0);
  } catch (err) {
    if (err.code === 'EACCES' || err.code === 'EPERM') return 0;
    return 0;
  }
}

const rmDir = (p) => new Promise((resolve) => fs.rm(p, { recursive: true, force: true }, resolve));

async function scanDirectories() {
  const db = readJson(paths.database, { items: [] });
  const items = [];
  const total = db.items.length;
  let n = 0;

  for (const item of db.items) {
    n++;
    const win = BrowserWindow.getAllWindows()[0];
    if (win?.webContents) win.webContents.send('scan-progress', { current: n, total, item: item.name });

    const dirs = [];
    for (const loc of item.locations || []) {
      const full = loc.startsWith('~') ? path.join(os.homedir(), loc.slice(1)) : loc;
      try {
        await fs.promises.access(full, fs.constants.R_OK);
        const size = await getDirSize(full);
        dirs.push({ path: full, exists: true, size });
      } catch (_) {}
    }
    if (dirs.length) items.push({ ...item, directories: dirs });
  }
  return items;
}

async function scanAppData(appName, bundleId) {
  const lib = libraryDirs();
  const breakdown = emptyBreakdown();
  let total = 0;
  const terms = bundleId ? [bundleId, appName] : [appName];

  const addSize = async (p, key, isDir) => {
    if (!fs.existsSync(p)) return;
    try {
      const size = isDir ? await getDirSize(p) : (await fs.promises.stat(p)).size;
      breakdown[key] += size;
      total += size;
    } catch (e) {
      if (e.code !== 'EACCES' && e.code !== 'EPERM') console.error(e);
    }
  };

  for (const term of terms) {
    if (!term) continue;
    await addSize(path.join(lib[0], term), 'applicationSupport', true);
    await addSize(path.join(lib[1], term), 'caches', true);
    if (bundleId) {
      await addSize(path.join(lib[2], bundleId), 'containers', true);
      await addSize(path.join(lib[3], `${bundleId}.plist`), 'preferences', false);
      await addSize(path.join(lib[5], `${bundleId}.savedState`), 'savedState', true);
    }
    await addSize(path.join(lib[4], term), 'logs', true);
    if (bundleId && fs.existsSync(lib[6])) {
      try {
        const entries = await fs.promises.readdir(lib[6], { withFileTypes: true });
        for (const e of entries) {
          if (e.isDirectory() && e.name.includes(bundleId)) {
            await addSize(path.join(lib[6], e.name), 'groupContainers', true);
          }
        }
      } catch (e) {
        if (e.code !== 'EACCES' && e.code !== 'EPERM') console.error(e);
      }
    }
  }
  return { totalDataSize: total, dataBreakdown: breakdown };
}

async function deleteAppData(appName, bundleId) {
  const lib = libraryDirs();
  const breakdown = emptyBreakdown();
  let total = 0;
  const terms = bundleId ? [bundleId, appName] : [appName];

  const removeAndCount = async (p, key, isDir) => {
    if (!fs.existsSync(p)) return;
    try {
      const size = isDir ? await getDirSize(p) : (await fs.promises.stat(p)).size;
      if (isDir) await rmDir(p);
      else await fs.promises.unlink(p);
      breakdown[key] += size;
      total += size;
    } catch (e) {
      if (e.code !== 'EACCES' && e.code !== 'EPERM') console.error(e);
    }
  };

  for (const term of terms) {
    if (!term) continue;
    await removeAndCount(path.join(lib[0], term), 'applicationSupport', true);
    await removeAndCount(path.join(lib[1], term), 'caches', true);
    if (bundleId) {
      await removeAndCount(path.join(lib[2], bundleId), 'containers', true);
      await removeAndCount(path.join(lib[3], `${bundleId}.plist`), 'preferences', false);
      await removeAndCount(path.join(lib[5], `${bundleId}.savedState`), 'savedState', true);
    }
    await removeAndCount(path.join(lib[4], term), 'logs', true);
    if (bundleId && fs.existsSync(lib[6])) {
      try {
        const entries = await fs.promises.readdir(lib[6], { withFileTypes: true });
        for (const e of entries) {
          if (e.isDirectory() && e.name.includes(bundleId)) {
            await removeAndCount(path.join(lib[6], e.name), 'groupContainers', true);
          }
        }
      } catch (e) {
        if (e.code !== 'EACCES' && e.code !== 'EPERM') console.error(e);
      }
    }
  }
  return { totalDeletedData: total, deletedBreakdown: breakdown };
}

function parsePlist(plistPath, defaultName) {
  let bundleId = null;
  let version = null;
  try {
    const raw = fs.readFileSync(plistPath, 'utf-8');
    const n = raw.match(/<key>CFBundleName<\/key>\s*<string>(.*?)<\/string>/);
    const b = raw.match(/<key>CFBundleIdentifier<\/key>\s*<string>(.*?)<\/string>/);
    const v = raw.match(/<key>CFBundleShortVersionString<\/key>\s*<string>(.*?)<\/string>/);
    return {
      name: n ? n[1] : defaultName,
      bundleId: b ? b[1] : null,
      version: v ? v[1] : null,
    };
  } catch (_) {
    return { name: defaultName, bundleId, version };
  }
}

async function scanApplications() {
  const appPaths = ['/Applications', path.join(os.homedir(), 'Applications')];
  const apps = [];

  for (const appPath of appPaths) {
    if (!fs.existsSync(appPath)) continue;
    let entries;
    try {
      entries = await fs.promises.readdir(appPath, { withFileTypes: true });
    } catch (_) {
      continue;
    }
    for (const e of entries) {
      if (!e.isDirectory() || !e.name.endsWith('.app')) continue;
      const appFull = path.join(appPath, e.name);
      try {
        const bundleSize = await getDirSize(appFull);
        const defaultName = e.name.replace('.app', '');
        const plistPath = path.join(appFull, 'Contents', 'Info.plist');
        const info = fs.existsSync(plistPath) ? parsePlist(plistPath, defaultName) : { name: defaultName, bundleId: null, version: null };
        const appData = await scanAppData(info.name, info.bundleId);
        const totalSize = bundleSize + appData.totalDataSize;
        let icon = null;
        try {
          icon = (await app.getFileIcon(appFull, { size: 'normal' })).toDataURL();
        } catch (_) {}
        apps.push({
          name: info.name,
          path: appFull,
          icon,
          bundleSize,
          dataSize: appData.totalDataSize,
          totalSize,
          bundleId: info.bundleId,
          version: info.version,
          location: appPath,
          dataBreakdown: appData.dataBreakdown,
        });
      } catch (err) {
        if (err.code !== 'EACCES' && err.code !== 'EPERM') console.error(err);
      }
    }
  }
  return apps.sort((a, b) => b.totalSize - a.totalSize);
}

function updateTotalDeleted(added) {
  const prev = readJson(paths.totalDeleted, { total: 0 }).total || 0;
  const total = prev + added;
  writeJson(paths.totalDeleted, { total });
  return total;
}

function getTotalDeleted() {
  return readJson(paths.totalDeleted, { total: 0 }).total || 0;
}

function saveHistory(type, data) {
  const history = readJson(paths.scanHistory, []);
  history.unshift({ id: Date.now().toString(), type, timestamp: new Date().toISOString(), data });
  writeJson(paths.scanHistory, history.slice(0, 50));
}

function getHistory(limit = 50) {
  const history = readJson(paths.scanHistory, []);
  return Array.isArray(history) ? history.slice(0, limit) : [];
}

function saveLastCacheScan(data) {
  if (data == null && fs.existsSync(paths.lastCacheScan)) fs.unlinkSync(paths.lastCacheScan);
  else if (data != null) writeJson(paths.lastCacheScan, data);
}

function getLastCacheScan() {
  return readJson(paths.lastCacheScan, null);
}

function createWindow() {
  const { workAreaSize } = screen.getPrimaryDisplay();
  const w = 950;
  const h = 850;
  const pad = 16;
  const icon = fs.existsSync(paths.icon) ? nativeImage.createFromPath(paths.icon) : null;

  const win = new BrowserWindow({
    titleBarStyle: 'hiddenInset',
    titleBarOverlay: { color: 'hsl(40, 18%, 97%)', symbolColor: '#000', height: 50 },
    icon: icon || undefined,
    width: w,
    height: h,
    x: workAreaSize.width - w - pad,
    y: pad,
    resizable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: true,
      contextIsolation: true,
      nodeIntegrationInWorker: true,
      devTools: isDev,
    },
  });

  win.once('ready-to-show', () => { win.show(); win.focus(); });
  if (!isDev) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      const headers = { ...details.responseHeaders };
      if (details.resourceType === 'mainDocument') {
        headers['Content-Security-Policy'] = ["default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self';"];
      }
      callback({ responseHeaders: headers });
    });
  }
  win.loadURL(isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '../dist/index.html')}`);
  if (isDev) win.webContents.openDevTools({ mode: 'detach' });
  return win;
}

function noPermissionResponse(scanType = 'cache') {
  if (scanType === 'cache') {
    return { error: 'NO_PERMISSION', lastScan: null, items: [] };
  }
  return {
    success: false,
    error: 'Full Disk Access is required. Please grant permission in System Settings.',
    applications: [],
    totalBundleSize: 0,
    totalDataSize: 0,
    totalSize: 0,
  };
}

app.whenReady().then(async () => {
  const storageDir = isDev ? path.join(__dirname, '../storage') : path.join(process.resourcesPath, 'storage');
  if (!fs.existsSync(storageDir)) fs.mkdirSync(storageDir, { recursive: true });
  const dbPath = path.join(storageDir, 'directories.json');
  if (!fs.existsSync(dbPath)) writeJson(dbPath, { version: 1, items: [] });

  const { ok } = await requireDiskAccess();
  if (!ok && process.platform === 'darwin') console.warn('Full Disk Access not granted');
  createWindow();

  ipcMain.handle('scan-cache', async () => {
    const { ok: hasAccess } = await requireDiskAccess();
    if (!hasAccess && process.platform === 'darwin') return noPermissionResponse('cache');
    const scanTime = new Date().toISOString();
    const items = await scanDirectories();
    const totalSize = items.reduce((s, i) => s + i.directories.reduce((d, dir) => d + dir.size, 0), 0);
    saveHistory('cache', { itemsCount: items.length, totalSize });
    return { lastScan: scanTime, items };
  });

  ipcMain.handle('delete-cache', async (_, itemsToDelete) => {
    let deleted = 0;
    for (const it of itemsToDelete) {
      await rmDir(it.path);
      deleted += it.size;
    }
    const total = updateTotalDeleted(deleted);
    saveLastCacheScan(null);
    saveHistory('cache-delete', { deletedSize: deleted, itemsCount: itemsToDelete.length });
    return { deletedSize: deleted, totalDeleted: total };
  });

  ipcMain.handle('open-security-preferences', () => {
    shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles');
  });

  ipcMain.handle('scan-applications', async () => {
    try {
      const { ok: hasAccess } = await requireDiskAccess();
      if (!hasAccess && process.platform === 'darwin') return noPermissionResponse('applications');
      const apps = await scanApplications();
      const scanTime = new Date().toISOString();
      const result = {
        success: true,
        applications: apps,
        totalBundleSize: apps.reduce((s, a) => s + a.bundleSize, 0),
        totalDataSize: apps.reduce((s, a) => s + a.dataSize, 0),
        totalSize: apps.reduce((s, a) => s + a.totalSize, 0),
        lastScan: scanTime,
      };
      saveHistory('applications', {
        applicationsCount: apps.length,
        totalSize: result.totalSize,
        totalBundleSize: result.totalBundleSize,
        totalDataSize: result.totalDataSize,
      });
      return result;
    } catch (err) {
      console.error(err);
      return noPermissionResponse('applications');
    }
  });

  ipcMain.handle('delete-application-data', async (_, payload) => {
    try {
      const { name, bundleId } = payload || {};
      if (!name && !bundleId) throw new Error('Application name or bundleId is required');
      const result = await deleteAppData(name, bundleId);
      const total = updateTotalDeleted(result.totalDeletedData);
      saveHistory('applications-delete', {
        appName: name,
        bundleId,
        deletedSize: result.totalDeletedData,
        deletedBreakdown: result.deletedBreakdown,
      });
      return { success: true, ...result, totalDeleted: total };
    } catch (err) {
      console.error(err);
      return {
        success: false,
        error: err.message,
        totalDeletedData: 0,
        deletedBreakdown: emptyBreakdown(),
      };
    }
  });

  ipcMain.handle('get-total-deleted', () => ({ totalDeleted: getTotalDeleted() }));
  ipcMain.handle('get-scan-history', (_, limit) => getHistory(limit));
  ipcMain.handle('get-last-cache-scan', () => getLastCacheScan());
  ipcMain.handle('save-last-cache-scan', (_, data) => saveLastCacheScan(data));
  ipcMain.handle('clear-last-cache-scan', () => saveLastCacheScan(null));

  const winCtrl = (action) => () => {
    const w = BrowserWindow.getFocusedWindow();
    if (!w) return;
    if (action === 'close') w.close();
    else if (action === 'minimize') w.minimize();
    else if (action === 'maximize') w.isMaximized() ? w.unmaximize() : w.maximize();
  };
  ipcMain.on('window-close', winCtrl('close'));
  ipcMain.on('window-minimize', winCtrl('minimize'));
  ipcMain.on('window-maximize', winCtrl('maximize'));

  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
