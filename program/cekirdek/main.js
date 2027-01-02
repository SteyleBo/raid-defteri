'use strict';
// Programın Windows tarafı. main.js (açılış) çağırır; güncellemeyle değişebilir.
const { app, BrowserWindow, protocol, shell, Menu, ipcMain, dialog, net } = require('electron');
const path = require('path'), fs = require('fs/promises'), fss = require('fs');
module.exports = boot => {
const ORIGIN = 'raid://app', up = boot.up;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
protocol.registerSchemesAsPrivileged([{ scheme: 'raid', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null, wd = 0, oy = null;
// Sayfayı programa bağlayan dosya kalıcı bir yerden açılır: program kapanmadan iki güncelleme gelince eski sürümün klasörü silinir
const ONY = (() => { const k = path.join(__dirname, 'preload.js'); try { const h = path.join(app.getPath('userData'), 'baglanti.js'), b = fss.readFileSync(k); let e = null; try { e = fss.readFileSync(h); } catch (x) {} if (!e || !e.equals(b)) fss.writeFileSync(h, b); return h; } catch (e) { return k; } })();
const al1 = async u => { const x = await net.fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(120000) }); if (!x.ok) throw new Error(x.status); const b = Buffer.from(await x.arrayBuffer()); if (b.length > 80 * 1024 * 1024) throw new Error('büyük'); return b; };
// GitHub'daki deponun adı değişirse: önce eski adres, olmazsa yenisi (ikisi de aynı hesabın)
const ESK = 'https://raw.githubusercontent.com/SteyleBo/raid-defteri/', YENI = 'https://raw.githubusercontent.com/SteyleBo/scavbook/';
const get = async u => { try { return await al1(u); } catch (e) { if (!u.startsWith(ESK)) throw e; try { return await al1(YENI + u.slice(ESK.length)); } catch (x) { throw e; } } };
// Güncellenen sayfa açılmazsa bir önceki sürüme döner
const watch = () => { clearTimeout(wd); wd = setTimeout(() => { if (win && up.rollback()) { if (boot.degisti()) { boot.yeniden(); return; } win.webContents.reloadIgnoringCache(); dialog.showMessageBox(win, { type: 'warning', title: 'Scavbook', message: 'Son güncelleme açılmadı, önceki sürüme dönüldü. İlerlemen duruyor.' }); } }, 25000); };
const fromUs = e => e.senderFrame && e.senderFrame.url.startsWith(ORIGIN + '/');
const outside = url => { if (/^https:\/\//i.test(url)) shell.openExternal(url); };
const stateFile = () => path.join(app.getPath('userData'), 'pencere.json');
// Yeni sürüme geçer: Windows tarafı da değiştiyse program kapanıp açılır, değilse sayfa yenilenir
const gec = () => { if (!win) return; if (boot.degisti()) { boot.yeniden(); return; } up.use(); win.webContents.reloadIgnoringCache(); };
const sor = async s => { if (!win) return; const a = await dialog.showMessageBox(win, { type: 'info', title: 'Scavbook', message: `Yeni sürüm indi: ${s.surum}`, detail: boot.degisti() ? 'Şimdi geçersen program kapanıp kendisi açılır. İlerlemen silinmez.' : 'Şimdi geçmek bir saniye sürer. İlerlemen silinmez.', buttons: ['Şimdi geç', 'Sonraki açılışta'], cancelId: 1 }); if (a.response === 0) gec(); };
const simge = () => { const f = up.file('/logo.png'); return f && fss.existsSync(f) ? f : boot.icon; };
// Windows görev çubuğu simgeyi kısayoldan alır. Logo değişince programın kendi kısayollarındaki simge de yenilenir.
const ico = L => { const P = L.map(([n, b]) => b), h = Buffer.alloc(6 + 16 * L.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(L.length, 4); let o = h.length; L.forEach(([n, b], i) => { const k = 6 + 16 * i; h[k] = h[k + 1] = n > 255 ? 0 : n; h.writeUInt16LE(1, k + 4); h.writeUInt16LE(32, k + 6); h.writeUInt32LE(b.length, k + 8); h.writeUInt32LE(o, k + 12); o += b.length; }); return Buffer.concat([h, ...P]); };
const kisayol = () => {
  try {
    const B = up.file('/logo.png'), K = up.file('/logo-k.png'); if (!B || !K || !fss.existsSync(B) || !fss.existsSync(K)) return; const { nativeImage } = require('electron'), b = nativeImage.createFromPath(B), k = nativeImage.createFromPath(K);
    const d = ico([...[16, 20, 24].map(n => [n, k.resize({ width: n, height: n, quality: 'best' }).toPNG()]), ...[32, 40, 48, 64, 128].map(n => [n, b.resize({ width: n, height: n, quality: 'best' }).toPNG()]), [256, b.resize({ width: 256, height: 256 }).toPNG()]]), f = path.join(app.getPath('userData'), 'logo-' + require('crypto').createHash('sha256').update(d).digest('hex').slice(0, 8) + '.ico');
    if (process.platform !== 'win32') { if (process.env.RD_ICO) fss.writeFileSync(process.env.RD_ICO, d); return; }
    if (!fss.existsSync(f)) fss.writeFileSync(f, d); const A = app.getPath('appData');
    // yeni ad: masaüstü ve Başlat kısayolu yeniden adlandırılır (görev çubuğu sabitlemesi dosya adına bağlı, ona dokunulmaz)
    for (const y of [app.getPath('desktop'), path.join(A, 'Microsoft', 'Windows', 'Start Menu', 'Programs')]) { const e = path.join(y, 'Raid Defteri.lnk'), n = path.join(y, 'Scavbook.lnk'); try { if (fss.existsSync(e) && !fss.existsSync(n) && path.resolve(shell.readShortcutLink(e).target).toLowerCase() === process.execPath.toLowerCase()) fss.renameSync(e, n); } catch (x) {} }
    for (const ad of ['Scavbook.lnk', 'Raid Defteri.lnk']) for (const y of [app.getPath('desktop'), path.join(A, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), path.join(A, 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar')]) { const l = path.join(y, ad); try { if (!fss.existsSync(l)) continue; const o = shell.readShortcutLink(l); if (path.resolve(o.target).toLowerCase() !== process.execPath.toLowerCase() || o.icon === f) continue; shell.writeShortcutLink(l, 'update', { target: o.target, icon: f, iconIndex: 0, appUserModelId: 'com.raiddefteri.app' }); } catch (e) {} }
    // Windows simgeleri hafızada tutar: bir kez yeniletilir ve görev çubuğundaki düğme yeniden kurulur
    const im = f + '.tamam'; if (!fss.existsSync(im)) { fss.writeFileSync(im, '1'); require('child_process').execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'ie4uinit.exe'), ['-show'], { windowsHide: true, timeout: 15000 }, () => setTimeout(() => { if (win && !win.isDestroyed()) { win.setIcon(f); win.setSkipTaskbar(true); setTimeout(() => { if (win && !win.isDestroyed()) win.setSkipTaskbar(false); }, 400); } }, 800)); }
  } catch (e) {}
};
const create = () => {
  let s = {}; try { s = JSON.parse(fss.readFileSync(stateFile(), 'utf8')); } catch (e) {}
  win = new BrowserWindow({ width: Math.max(800, s.width || 1360), height: Math.max(560, s.height || 860), minWidth: 420, minHeight: 560, title: 'Scavbook', icon: simge(), backgroundColor: '#1c69ab', show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, preload: ONY } });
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
      const d = await dialog.showOpenDialog(win, { title: 'Güncelleme dosyasını seç', buttonLabel: 'Güncelle', properties: ['openFile'], filters: [{ name: 'Scavbook güncellemesi', extensions: ['raid'] }] });
      if (d.canceled || !d.filePaths[0]) return {};
      let b; try { if ((await fs.stat(d.filePaths[0])).size > 80 * 1024 * 1024) throw 0; b = await fs.readFile(d.filePaths[0]); } catch (x) { return { hata: 'Dosya okunamadı.' }; }
      const s = up.install(b, await up.resmi(b, get)); if (s.yeni) setTimeout(gec, 300); return s;
    });
    protocol.handle('raid', async req => {
      try {
        const f = up.file(decodeURIComponent(new URL(req.url).pathname));
        if (!f) return new Response('', { status: 403 });
        return new Response(await fs.readFile(f), { headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
      } catch (e) { return new Response('', { status: 404 }); }
    });
    create(); setTimeout(kisayol, 3000);
    oy = require('./pencere')({ main: () => win, fromUs, origin: ORIGIN, ony: ONY });
    const auto = async () => { if (!up.source()) return; const s = await up.check(get); if (s.yeni) sor(s); };
    setTimeout(auto, 5000); setInterval(auto, 6 * 3600 * 1000);
  });
  app.on('window-all-closed', () => app.quit());
}
};
