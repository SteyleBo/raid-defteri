'use strict';
// Programın Windows tarafı. main.js (açılış) çağırır; güncellemeyle değişebilir.
const { app, BrowserWindow, protocol, shell, Menu, ipcMain, dialog, net } = require('electron');
const path = require('path'), fs = require('fs/promises'), fss = require('fs');
module.exports = boot => {
const ORIGIN = 'raid://app', up = boot.up;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
protocol.registerSchemesAsPrivileged([{ scheme: 'raid', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null, wd = 0, oy = null;
const get = async u => { const x = await net.fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(120000) }); if (!x.ok) throw new Error(x.status); const b = Buffer.from(await x.arrayBuffer()); if (b.length > 80 * 1024 * 1024) throw new Error('büyük'); return b; };
// Güncellenen sayfa açılmazsa bir önceki sürüme döner
const watch = () => { clearTimeout(wd); wd = setTimeout(() => { if (win && up.rollback()) { if (boot.degisti()) { boot.yeniden(); return; } win.webContents.reloadIgnoringCache(); dialog.showMessageBox(win, { type: 'warning', title: 'Raid Defteri', message: 'Son güncelleme açılmadı, önceki sürüme dönüldü. İlerlemen duruyor.' }); } }, 25000); };
const fromUs = e => e.senderFrame && e.senderFrame.url.startsWith(ORIGIN + '/');
const outside = url => { if (/^https:\/\//i.test(url)) shell.openExternal(url); };
const stateFile = () => path.join(app.getPath('userData'), 'pencere.json');
// Yeni sürüme geçer: Windows tarafı da değiştiyse program kapanıp açılır, değilse sayfa yenilenir
const gec = () => { if (!win) return; if (boot.degisti()) { boot.yeniden(); return; } up.use(); win.webContents.reloadIgnoringCache(); };
const sor = async s => { if (!win) return; const a = await dialog.showMessageBox(win, { type: 'info', title: 'Raid Defteri', message: `Yeni sürüm indi: ${s.surum}`, detail: boot.degisti() ? 'Şimdi geçersen program kapanıp kendisi açılır. İlerlemen silinmez.' : 'Şimdi geçmek bir saniye sürer. İlerlemen silinmez.', buttons: ['Şimdi geç', 'Sonraki açılışta'], cancelId: 1 }); if (a.response === 0) gec(); };
const simge = () => { const f = up.file('/logo.png'); return f && fss.existsSync(f) ? f : boot.icon; };
const create = () => {
  let s = {}; try { s = JSON.parse(fss.readFileSync(stateFile(), 'utf8')); } catch (e) {}
  win = new BrowserWindow({ width: Math.max(800, s.width || 1360), height: Math.max(560, s.height || 860), minWidth: 420, minHeight: 560, title: 'Raid Defteri', icon: simge(), backgroundColor: '#1c69ab', show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') } });
  if (s.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { try { const b = win.getNormalBounds(); fss.writeFileSync(stateFile(), JSON.stringify({ width: b.width, height: b.height, max: win.isMaximized() })); } catch (e) {} });
  win.on('closed', () => { win = null; if (oy) oy.kapat(); });
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); outside(url); } });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return; const w = win.webContents;
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === 'F5') { w.reload(); e.preventDefault(); }
    else if (i.control && (i.key === '+' || i.key === '=')) { w.setZoomLevel(Math.min(4, w.getZoomLevel() + 0.5)); e.preventDefault(); }
    else if (i.control && i.key === '-') { w.setZoomLevel(Math.max(-3, w.getZoomLevel() - 0.5)); e.preventDefault(); }
    else if (i.control && i.key === '0') { w.setZoomLevel(0); e.preventDefault(); }
  });
  win.webContents.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) watch(); });
  win.loadURL(ORIGIN + '/index.html');
};
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('com.raiddefteri.app');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    ipcMain.on('hazir', e => { if (fromUs(e)) { clearTimeout(wd); boot.hazir(); } });
    ipcMain.handle('durum', e => fromUs(e) ? up.state() : null);
    ipcMain.handle('denetle', async e => { if (!fromUs(e)) return null; const s = await up.check(get); if (s.yeni) setTimeout(() => sor(s), 200); return s; });
    ipcMain.handle('dosyaSec', async e => {
      if (!fromUs(e)) return null;
      const d = await dialog.showOpenDialog(win, { title: 'Güncelleme dosyasını seç', buttonLabel: 'Güncelle', properties: ['openFile'], filters: [{ name: 'Raid Defteri güncellemesi', extensions: ['raid'] }] });
      if (d.canceled || !d.filePaths[0]) return {};
      let b; try { if ((await fs.stat(d.filePaths[0])).size > 80 * 1024 * 1024) throw 0; b = await fs.readFile(d.filePaths[0]); } catch (x) { return { hata: 'Dosya okunamadı.' }; }
      const s = up.install(b, await up.resmi(b, get)); if (s.yeni) setTimeout(gec, 300); return s;
    });
    protocol.handle('raid', async req => {
      try {
        const f = up.file(decodeURIComponent(new URL(req.url).pathname));
        if (!f) return new Response('', { status: 403 });
        return new Response(await fs.readFile(f), { headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
      } catch (e) { return new Response('', { status: 404 }); }
    });
    create();
    oy = require('./pencere')({ main: () => win, fromUs, origin: ORIGIN });
    const auto = async () => { if (!up.source()) return; const s = await up.check(get); if (s.yeni) sor(s); };
    setTimeout(auto, 5000); setInterval(auto, 6 * 3600 * 1000);
  });
  app.on('window-all-closed', () => app.quit());
}
};
