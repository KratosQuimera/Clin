const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('clinicaDesktop', {
  isDesktop: true,
  platform: process.platform,
});
