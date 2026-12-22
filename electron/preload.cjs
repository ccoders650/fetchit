const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fetchit', {
  load: () => ipcRenderer.invoke('library:load'),
  save: (data) => ipcRenderer.invoke('library:save', data),
  saveSync: (data) => ipcRenderer.sendSync('library:saveSync', data),
  start: (item) => ipcRenderer.invoke('download:start', item),
  pause: (id) => ipcRenderer.invoke('download:pause', id),
  remove: (payload) => ipcRenderer.invoke('download:remove', payload),
  pickFolder: () => ipcRenderer.invoke('dialog:folder'),
  openPath: (target) => ipcRenderer.invoke('shell:open', target),
  showItem: (target) => ipcRenderer.invoke('shell:show', target),
  ignoreClipboard: () => ipcRenderer.send('clipboard:ignore'),
  onDownload: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('download:event', listener);
    return () => ipcRenderer.removeListener('download:event', listener);
  },
  onClipboard: (callback) => {
    const listener = (_event, url) => callback(url);
    ipcRenderer.on('clipboard:url', listener);
    return () => ipcRenderer.removeListener('clipboard:url', listener);
  },
  window: {
    minimize: () => ipcRenderer.send('win:min'),
    maximize: () => ipcRenderer.send('win:max'),
    close: () => ipcRenderer.send('win:close'),
    onState: (callback) => {
      const listener = (_event, maximized) => callback(maximized);
      ipcRenderer.on('win:state', listener);
      return () => ipcRenderer.removeListener('win:state', listener);
    },
  },
});
