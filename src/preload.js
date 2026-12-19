const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jg', {
  petMode: v=>ipcRenderer.send('pet-mode',!!v),
  petWalk: ()=>ipcRenderer.send('pet-walk'),
  petHold: v=>ipcRenderer.send('pet-hold',!!v),
  bounds: () => ipcRenderer.invoke('bounds'),
  screen: () => ipcRenderer.invoke('screen'),
  info: () => ipcRenderer.invoke('info'),
  move: (x, y) => ipcRenderer.send('move', { x, y }),
  moved: () => ipcRenderer.send('moved'),
  place: p => ipcRenderer.send('place', p),
  mode: m => ipcRenderer.send('mode', m),
  state: s => ipcRenderer.send('state', s),
  notify: body => ipcRenderer.send('notify', body),
  alert: () => ipcRenderer.send('alert'),
  fireworks: o => ipcRenderer.send('fireworks', o),
  backup: json => ipcRenderer.send('backup', json),
  backupInfo: () => ipcRenderer.invoke('backup-info'),
  backupMenu: () => ipcRenderer.send('backup-menu'),
  menu: () => ipcRenderer.send('menu'),
  autostart: on => ipcRenderer.send('autostart', on),
  on: (ch, fn) => { if (['pet-mode','pet-pointer','pet-step','done', 'expand', 'focus-input', 'import-data', 'toast'].includes(ch)) ipcRenderer.on(ch, (_e, v) => fn(v)); }
});
