'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('raidApp', { durum: () => ipcRenderer.invoke('durum'), dosyaSec: () => ipcRenderer.invoke('dosyaSec'), denetle: () => ipcRenderer.invoke('denetle'), hazir: () => ipcRenderer.send('hazir'),
  oyun: { durum: () => ipcRenderer.invoke('oyun', 'durum'), ayar: o => ipcRenderer.invoke('oyun', 'ayar', o), sec: () => ipcRenderer.invoke('oyun', 'sec'), gecmis: () => ipcRenderer.invoke('oyun', 'gecmis'), yakit: () => ipcRenderer.invoke('oyun', 'yakit'), sonuc: r => ipcRenderer.send('oyun-sonuc', r), tik: v => ipcRenderer.send('oyun-tik', !!v), dinle: f => { ipcRenderer.on('oyun', (e, x) => f(x)); } } });
