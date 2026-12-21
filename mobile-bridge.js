// Mobile fallback for the Electron-only window.jg bridge.
// Electron preload replaces this object in the desktop build.
if (!window.jg) {
  const listeners = new Map();
  window.jg = {
    petMode: () => {},
    petWalk: () => {},
    petHold: () => {},
    bounds: async () => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }),
    screen: async () => ({ width: window.innerWidth, height: window.innerHeight }),
    info: async () => ({ autostart: false, mobile: true }),
    move: () => {},
    moved: () => {},
    place: () => {},
    mode: () => {},
    state: () => {},
    notify: ({ body } = {}) => {
      if ('Notification' in window && Notification.permission === 'granted') new Notification('监工', { body });
    },
    alert: () => {},
    fireworks: () => {},
    backup: (json) => {
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '监工备份.json';
      a.click();
      URL.revokeObjectURL(a.href);
    },
    backupInfo: async () => null,
    backupMenu: () => {},
    menu: () => {},
    autostart: () => {},
    on: (channel, fn) => { listeners.set(channel, fn); }
  };
}
