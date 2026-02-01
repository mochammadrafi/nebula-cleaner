const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  scanCache: () => ipcRenderer.invoke('scan-cache'),
  deleteCache: (selectedItems) => ipcRenderer.invoke('delete-cache', selectedItems),
  onScanProgress: (callback) => ipcRenderer.on('scan-progress', (_, progress) => callback(progress)),
  openSecurityPreferences: () => ipcRenderer.invoke('open-security-preferences'),
  scanApplications: () => ipcRenderer.invoke('scan-applications'),
  deleteApplicationData: (payload) => ipcRenderer.invoke('delete-application-data', payload),
  getTotalDeleted: () => ipcRenderer.invoke('get-total-deleted'),
  getScanHistory: (limit) => ipcRenderer.invoke('get-scan-history', limit),
  getLastCacheScan: () => ipcRenderer.invoke('get-last-cache-scan'),
  saveLastCacheScan: (data) => ipcRenderer.invoke('save-last-cache-scan', data),
  clearLastCacheScan: () => ipcRenderer.invoke('clear-last-cache-scan'),
  // Window control
  closeWindow: () => ipcRenderer.send('window-close'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize')
});