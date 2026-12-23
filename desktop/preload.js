const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tajDesk', { print: o => ipcRenderer.invoke('print', o), printers: () => ipcRenderer.invoke('printers'), update: () => ipcRenderer.invoke('update'), apply: () => ipcRenderer.send('apply'), ok: () => ipcRenderer.send('ui-ok') });
