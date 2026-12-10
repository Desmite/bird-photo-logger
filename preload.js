const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('birdStore', {
  isNative: true,
  getState: () => ipcRenderer.invoke('store:get-state'),
  saveState: state => ipcRenderer.invoke('store:save-state', state),
  putOriginal: payload => ipcRenderer.invoke('store:put-original', payload),
  getOriginal: id => ipcRenderer.invoke('store:get-original', id),
  deleteOriginal: id => ipcRenderer.invoke('store:delete-original', id),
  replaceOriginals: entries => ipcRenderer.invoke('store:replace-originals', entries),
  openLibrary: () => ipcRenderer.invoke('store:open-library'),
  libraryPath: () => ipcRenderer.invoke('store:library-path'),
});
