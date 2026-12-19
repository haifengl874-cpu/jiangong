const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain, globalShortcut, screen, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

app.setAppUserModelId('com.jiangong.todo');
if (!app.requestSingleInstanceLock()) { app.quit(); }

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { mode: 'normal', normal: null, sprite: null };
try { settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch {}
const saveSettings = () => { try { fs.writeFileSync(settingsFile(), JSON.stringify(settings)); } catch {} };

let win = null, tray = null, quitting = false, lastState = { left: [], total: 0 };
const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png'));

// 桌面精灵只在小窗时巡游。移动只保留内存坐标，停步时写入设置。
let patrol=null, timer=null, lastPoint='', cooldown=0, grabbing=false, popup=false;
const moving=()=>settings.motion==='dynamic';
function stopWalk(){
 if(patrol && win && !win.isDestroyed() && win.getBounds().width<=140){
   settings.sprite=win.getBounds();saveSettings();
   win.webContents.send('pet-step',null);
 }
 patrol=null;
}
function motionChanged(value){
 stopWalk();settings.motion=value===true?'dynamic':'static';saveSettings();
 win?.webContents.send('pet-mode',moving());updateTray();resetPet();
}
function petMenu(){return ['静态模式','动态模式'].map((label,i)=>({label,type:'radio',checked:moving()===!!i,click:()=>motionChanged(!!i)}))}
function resetPet(){
 clearInterval(timer);timer=null;patrol=null;lastPoint='';grabbing=false;popup=false;cooldown=Date.now()+7000;
 if(moving()&&settings.mode==='sprite')timer=setInterval(stepPet,42)
}
function stepPet(){
 if(!win||win.isDestroyed()||!win.isVisible()||win.isMinimized()||grabbing||popup||!moving()||settings.mode!=='sprite')return;
 const b=win.getBounds();if(b.width>140||b.height>155)return;
 const p=screen.getCursorScreenPoint(),x=p.x-b.x,y=p.y-b.y,now=Date.now();
 const close=x>=-16&&x<b.width+16&&y>=-14&&y<b.height+14;
 const point=x>=-175&&x<b.width+175&&y>=-95&&y<b.height+95?[x,y]:null;
 const key=String(point);
 if(key!==lastPoint){lastPoint=key;win.webContents.send('pet-pointer',point)}
 if(close){cooldown=now+4600;stopWalk();return}
 if(!patrol)return;
 const elapsed=Math.max(0,now-patrol.start),q=Math.min(1,elapsed/patrol.duration);
 const nx=Math.round(patrol.x+patrol.distance*q);
 if(nx!==b.x)win.setBounds({x:nx,y:b.y,width:120,height:132},false);
 win.webContents.send('pet-step',{dir:Math.sign(patrol.distance),phase:elapsed/1000});
 if(q>=1){stopWalk();cooldown=now+10000}
}
ipcMain.on('pet-mode',(e,value)=>{if(e.sender===win?.webContents)motionChanged(value)});
ipcMain.on('pet-hold',(e,on)=>{if(e.sender!==win?.webContents)return;stopWalk();grabbing=!!on;cooldown=Date.now()+5000});
ipcMain.on('pet-walk',e=>{
 if(!win||e.sender!==win.webContents||!moving()||settings.mode!=='sprite'||patrol||popup||grabbing||Date.now()<cooldown)return;
 const b=win.getBounds(); if(b.width>140||b.height>155||!win.isVisible())return;
 const wa=screen.getDisplayMatching(b).workArea;
 const left=b.x-wa.x,right=wa.x+wa.width-122-b.x;
 const sign=left<145?1:right<145?-1:Math.random()<.5?-1:1;
 const len=Math.min(sign>0?right:left,Math.round(155+Math.random()*135));
 if(len<60)return;
 patrol={x:b.x,distance:sign*len,start:Date.now(),duration:len/83*1000};
});
screenReady();
function screenReady(){app.whenReady().then(()=>{for(const event of ['display-removed','display-metrics-changed'])screen.on(event,()=>{
 if(!win||settings.mode!=='sprite'||!moving())return;stopWalk();const b=onScreen(win.getBounds());win.setPosition(b.x,b.y)
})})}


function onScreen(b) {
  if (!b) return null;
  const wa = screen.getDisplayMatching(b).workArea;
  const x = Math.min(Math.max(b.x, wa.x), wa.x + wa.width - Math.min(b.width, wa.width));
  const y = Math.min(Math.max(b.y, wa.y), wa.y + wa.height - Math.min(b.height, wa.height));
  return { ...b, x, y };
}

function createWindow() {
  resetPet();const sprite = settings.mode === 'sprite';
  const saved = onScreen(sprite ? settings.sprite : settings.normal);
  const opts = sprite
    ? { width: 120, height: 132, frame: false, transparent: true, alwaysOnTop: true, hasShadow: false, resizable: false,
        skipTaskbar: true, minWidth: 96, minHeight: 96, backgroundColor: '#00000000' }
    : { width: 440, height: 720, minWidth: 340, minHeight: 480, backgroundColor: '#f2f2f7', autoHideMenuBar: true };
  if (saved) { opts.x = saved.x; opts.y = saved.y; if (!sprite) { opts.width = saved.width; opts.height = saved.height; } }
  win = new BrowserWindow({
    ...opts, title: '监工', icon, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false,
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  if (sprite) win.setAlwaysOnTop(true, 'floating');
  win.setMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'), { query: { mode: settings.mode, pet:moving()?"dynamic":"static" } });
  const owner=win;owner.once('ready-to-show',()=>{if(win===owner)owner.show()});
  const remember = () => {
    if (!win || win!==owner || patrol || grabbing || win.isMinimized()) return;
    const b = win.getBounds();
    if (settings.mode === 'sprite') { if (b.width <= 140) settings.sprite = b; } else settings.normal = b;
    saveSettings();
  };
  win.on('moved', remember); win.on('resized', remember);
  win.on('close', e => { if (!quitting) { e.preventDefault(); remember(); if (settings.mode === 'sprite') return; win.hide(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) require('electron').shell.openExternal(url); return { action: 'deny' }; });
}

function showWin() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

function trayIcon() {
  return nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
}
function updateTray() {
  if (!tray) return;
  const { left, total } = lastState;
  tray.setToolTip(left.length ? `监工：今天还剩 ${left.length} 项` : total ? '监工：今天都做完了' : '监工：今天还没有事项');
  const items = left.slice(0, 10).map(x => ({ label: '☐ ' + (x.time ? x.time + ' ' : '') + x.text.slice(0, 30), click: () => win?.webContents.send('done', x.id) }));
  tray.setContextMenu(Menu.buildFromTemplate([
    ...items, ...(items.length ? [{ type: 'separator' }] : []),
    { label: '打开清单', click: ()=>{showWin();win?.webContents.send('expand')} },
    { label: settings.mode === 'sprite' ? '变回普通窗口' : '变成桌面精灵', click: () => setMode(settings.mode === 'sprite' ? 'normal' : 'sprite') },
    ...petMenu(),{ type:'separator' },{ label: '开机自动启动', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: m => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { type: 'separator' },
    { label: '退出监工', click: () => { quitting = true; app.quit(); } }
  ]));
}

function setMode(mode) {
  if (mode === settings.mode) return;
  stopWalk();settings.mode = mode; saveSettings();
  const old = win; win = null;
  createWindow();
  if (old) { old.removeAllListeners('close'); old.destroy(); }
  updateTray();
}

// pin a corner while resizing (used when the sprite opens into the list)
function place({ pin = 'top_left', width, height }) {
  if (!win) return;
  stopWalk();cooldown=Date.now()+5000;const b = win.getBounds();
  const wa = screen.getDisplayMatching(b).workArea;
  width = Math.min(width, wa.width); height = Math.min(height, wa.height);
  let x = pin.endsWith('right') ? b.x + b.width - width : b.x;
  let y = pin.startsWith('bottom') ? b.y + b.height - height : b.y;
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - width);
  y = Math.min(Math.max(y, wa.y), wa.y + wa.height - height);
  win.setResizable(true);
  win.setBounds({ x, y, width, height });
  win.setResizable(false);
}

ipcMain.handle('bounds', () => win?.getBounds());
ipcMain.handle('screen', () => win ? screen.getDisplayMatching(win.getBounds()).workArea : null);
ipcMain.on('move', (_e, { x, y }) => { if (win && settings.mode==="sprite" && win.getBounds().width<=140) win.setBounds({x:Math.round(x),y:Math.round(y),width:120,height:132},false); });
ipcMain.on('moved', () => { if (win && settings.mode === 'sprite') { const b = win.getBounds(); if (b.width <= 140) { settings.sprite = b; saveSettings(); } } });
ipcMain.on('place', (_e, p) => place(p));
ipcMain.on('mode', (_e, m) => setMode(m === 'sprite' ? 'sprite' : 'normal'));
ipcMain.on('state', (_e, s) => { lastState = s; updateTray(); });
ipcMain.on('notify', (_e, m) => {
  if (!Notification.isSupported()) return;
  const o = typeof m === 'object' && m ? m : { body: m };
  const n = new Notification({ title: '监工提醒', body: String(o.body).slice(0, 300), icon, silent: !!o.silent });
  n.on('click', showWin); n.show();
});
// 提醒弹窗：把窗口叫到最前面，闪烁任务栏
ipcMain.on('alert', () => {
  if (!win) return;
  showWin();
  win.setAlwaysOnTop(true, 'screen-saver');
  win.flashFrame(true);
  setTimeout(() => { if (!win) return; win.flashFrame(false); if (settings.mode !== 'sprite') win.setAlwaysOnTop(false); else win.setAlwaysOnTop(true, 'floating'); }, 8000);
});
ipcMain.on('menu', () => {stopWalk();popup=true;
  Menu.buildFromTemplate([
    { label: '展开清单', click: () => win?.webContents.send('expand') },
    { type: 'separator' },
    ...petMenu(),{type:'separator'},{ label: '变回普通窗口', click: () => setMode('normal') },
    { label: '退出监工', click: () => { quitting = true; app.quit(); } }
  ]).popup({window:win,callback:()=>{popup=false;cooldown=Date.now()+4500}});
});
// ---- 自动备份：文档\监工备份\（卸载、清空 AppData 都不影响）----
const backupDir = () => process.env.JIANGONG_BACKUP_DIR || path.join(app.getPath('documents'), '监工备份');
const KEEP_DAYS = 60;
let lastBackup = null;   // { json, count, at }
const dayStamp = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// 所有记录都算：每日事项、周目标、奖励、兑换记录
const countOf = tasks => Object.values(tasks || {}).filter(x => x && typeof x === 'object').length;
function wrap(tasks) { return JSON.stringify({ app: 'jiangong', version: app.getVersion(), savedAt: new Date().toISOString(), tasks }, null, 1); }
function writeSafe(file, text) { const tmp = file + '.tmp'; fs.writeFileSync(tmp, text, 'utf8'); fs.renameSync(tmp, file); }
function readBackup(file) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const tasks = d && d.app === 'jiangong' && d.tasks && typeof d.tasks === 'object' ? d.tasks : null;
  if (!tasks) throw new Error('不是监工的备份文件');
  return { tasks, savedAt: d.savedAt };
}
ipcMain.on('backup', (_e, json) => {
  try {
    const tasks = JSON.parse(json);
    const n = countOf(tasks);
    // 数据突然变空时不覆盖已有备份，防止把好的备份冲掉
    if (n === 0 && lastBackup && lastBackup.count > 0) return;
    const dir = backupDir(); fs.mkdirSync(dir, { recursive: true });
    const text = wrap(tasks);
    if (n > 0 || !fs.existsSync(path.join(dir, 'latest.json'))) writeSafe(path.join(dir, 'latest.json'), text);
    if (n > 0) writeSafe(path.join(dir, '监工-' + dayStamp(new Date()) + '.json'), text);
    lastBackup = { json, count: n, at: Date.now() };
    const old = fs.readdirSync(dir).filter(f => /^监工-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    for (const f of old.slice(0, Math.max(0, old.length - KEEP_DAYS))) fs.unlinkSync(path.join(dir, f));
  } catch {}
});
ipcMain.handle('backup-info', () => {
  try { const b = readBackup(path.join(backupDir(), 'latest.json')); return { count: countOf(b.tasks), savedAt: b.savedAt, json: JSON.stringify(b.tasks) }; }
  catch { return null; }
});
async function exportBackup() {
  if (!lastBackup) return;
  const r = await dialog.showSaveDialog(win, { title: '导出监工记录', defaultPath: path.join(app.getPath('desktop'), '监工记录-' + dayStamp(new Date()) + '.json'), filters: [{ name: '监工备份', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return;
  try { fs.writeFileSync(r.filePath, wrap(JSON.parse(lastBackup.json)), 'utf8'); win?.webContents.send('toast', '已导出到 ' + r.filePath); }
  catch (e) { dialog.showErrorBox('导出失败', String(e.message || e)); }
}
async function importBackup() {
  const r = await dialog.showOpenDialog(win, { title: '选择监工备份文件', defaultPath: backupDir(), properties: ['openFile'], filters: [{ name: '监工备份', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return;
  try { const b = readBackup(r.filePaths[0]); win?.webContents.send('import-data', JSON.stringify(b.tasks)); }
  catch (e) { dialog.showErrorBox('无法恢复', '这个文件读不出来：' + String(e.message || e)); }
}
ipcMain.on('backup-menu', () => {
  const when = lastBackup ? new Date(lastBackup.at).toLocaleString('zh-CN', { hour12: false }) : '还没有';
  Menu.buildFromTemplate([
    { label: '上次自动备份：' + when, enabled: false },
    { type: 'separator' },
    { label: '导出记录到文件…', click: exportBackup },
    { label: '从备份文件恢复…', click: importBackup },
    { label: '打开备份文件夹', click: () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); } }
  ]).popup({ window: win });
});

// ---- 桌面烟花：透明、鼠标可穿透的全屏窗口，放完自动关闭 ----
let fw = null;
ipcMain.on('fireworks', (_e, o = {}) => {
  if (fw && !fw.isDestroyed()) return;
  const disp = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const b = disp.bounds;
  fw = new BrowserWindow({ x: b.x, y: b.y, width: b.width, height: b.height, frame: false, transparent: true, backgroundColor: '#00000000',
    hasShadow: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  fw.setIgnoreMouseEvents(true);
  fw.setAlwaysOnTop(true, 'screen-saver');
  fw.loadFile(path.join(__dirname, 'fireworks.html'), { query: { sound: o.sound ? '1' : '0', text: String(o.text || '今天全部完成！').slice(0, 30) } });
  fw.once('ready-to-show', () => fw && !fw.isDestroyed() && fw.showInactive());
  const me = fw;
  setTimeout(() => { if (!me.isDestroyed()) me.destroy(); }, 12000);
  fw.on('closed', () => { if (fw === me) fw = null; });
});

ipcMain.handle('info', () => ({ mode: settings.mode, autostart: app.getLoginItemSettings().openAtLogin }));
ipcMain.on('autostart', (_e, on) => { app.setLoginItemSettings({ openAtLogin: !!on }); updateTray(); });

app.on('second-instance', showWin);
app.whenReady().then(() => {
  createWindow();
  tray = new Tray(trayIcon());
  tray.on('click', showWin);
  updateTray();
  globalShortcut.register('Alt+Shift+T', () => { showWin(); win?.webContents.send('focus-input'); });
});
app.on('before-quit', () => { clearInterval(timer);stopWalk();quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {});
