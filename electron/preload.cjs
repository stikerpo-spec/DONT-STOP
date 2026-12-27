const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('DontStopElectronUpdater', {
  downloadAndInstall: (url) => ipcRenderer.invoke('dont-stop:download-and-install', url),
  onProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('dont-stop:update-progress', listener);
    return () => ipcRenderer.removeListener('dont-stop:update-progress', listener);
  }
});

contextBridge.exposeInMainWorld('DontStopElectronDiscord', {
  setActivity: (payload) => ipcRenderer.invoke('dont-stop:discord-update', payload),
  clearActivity: () => ipcRenderer.invoke('dont-stop:discord-clear')
});

contextBridge.exposeInMainWorld('DontStopDiscord', {
  update: (payload) => ipcRenderer.invoke('dont-stop:discord-update', payload),
  clear: () => ipcRenderer.invoke('dont-stop:discord-clear')
});

contextBridge.exposeInMainWorld('DontStopExternal', {
  openUrl: (url) => ipcRenderer.invoke('dont-stop:open-external', url)
});
