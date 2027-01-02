'use strict';
// Oyun bağlantısı: ayarlar, kayıt izleme, oyun üstü pencere, kısayollar, ekrandan fiyat
const { app, BrowserWindow, globalShortcut, screen, desktopCapturer, ipcMain, dialog } = require('electron');
const fs = require('fs'), path = require('path'), oyun = require('./oyun');
module.exports = ({ main, fromUs, origin, ony }) => {
  const file = path.join(app.getPath('userData'), 'oyun.json'), DEF = { acik: false, dir: '', ust: false, oto: true, fiyat: false, otofiyat: true, saydam: 85, kis: { ust: 'Alt+M', tut: 'Alt+Shift+M', fiyat: 'Alt+F', stash: 'F8', isle: 'F7' }, yer: null, kose: 'sagust' };
  let s = { ...DEF }, bul = '', stop = null, ust = null, fy = null, kot = [], tut = false, map = null, busy = false, ft = 0;
  try { const o = JSON.parse(fs.readFileSync(file, 'utf8')); s = { ...DEF, ...o, kis: { ...DEF.kis, ...o.kis } }; if (!s.kv && s.kose === 'solust') { s.kose = 'sagust'; s.yer = null; } } catch (e) {} s.kv = 1;
  const yaz = () => { try { fs.writeFileSync(file, JSON.stringify(s)); } catch (e) {} }, dir = () => s.dir && oyun.exists(s.dir) ? s.dir : bul;
  const send = (w, x) => { if (w && !w.isDestroyed()) w.webContents.send('oyun', x); };
  const web = { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, preload: ony || path.join(__dirname, 'preload.js') };
  const kilit = w => { w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(origin + '/')) e.preventDefault(); }); w.setAlwaysOnTop(true, 'screen-saver'); };
  let goster = false, hazirU = false;
  const ustAc = gizli => {
    if (!gizli) goster = true;
    if (ust && !ust.isDestroyed()) { if (gizli) return; ust.setOpacity(s.saydam / 100); if (hazirU) ust.showInactive(); return; }
    hazirU = false;
    const a = screen.getPrimaryDisplay().workArea, y = s.yer && screen.getAllDisplays().some(d => s.yer.x < d.bounds.x + d.bounds.width - 60 && s.yer.x + s.yer.width > d.bounds.x + 60 && s.yer.y >= d.bounds.y - 20 && s.yer.y < d.bounds.y + d.bounds.height - 60) ? s.yer : yerHesap(a, 440, 560);
    ust = new BrowserWindow({ ...y, minWidth: 280, minHeight: 300, frame: false, transparent: true, resizable: true, skipTaskbar: true, focusable: false, show: false, hasShadow: false, fullscreenable: false, maximizable: false, title: 'Scavbook', webPreferences: web });
    kilit(ust); tikli = false; ust.setIgnoreMouseEvents(true); ust.setOpacity(s.saydam / 100); tut = false;
    const kay = () => { if (ust && !ust.isDestroyed()) { s.yer = ust.getBounds(); yaz(); } }; ust.on('moved', kay); ust.on('resized', kay); ust.on('closed', () => { ust = null; goster = false; });
    ust.webContents.on('did-finish-load', () => { if (map) send(ust, map); }); ust.loadURL(origin + '/index.html?ust=1#raid'); ust.once('ready-to-show', () => { hazirU = true; if (ust && !ust.isDestroyed() && goster) ust.showInactive(); });
  };
  // Sol üstte oyunun vücut sağlığı, sağ üstte çıkış listesi var; varsayılan sağ üst, kısayolla kapatılıp açılır
  const yerHesap = (a, width, height) => ({ width, height, x: s.kose === 'solust' ? a.x + 20 : a.x + a.width - width - 20, y: s.kose === 'sagorta' ? a.y + Math.round(a.height * .42) : a.y + 60 });
  // Fare pencerenin üstündeyse yerini sayfaya söyler. Kanca kullanmaz, fare oyunda kalır.
  let fe = '';
  let ft2 = 0; setInterval(() => {
    if (!fe && ++ft2 % 3) return; // fare pencerenin üstündeyken sık, değilken seyrek bakılır
    if (!ust || ust.isDestroyed() || !ust.isVisible() || tut) { if (fe) send(ust, { k: 'fare', v: null }); fe = ''; tikAyar(false); return; }
    const c = screen.getCursorScreenPoint(), b = ust.getBounds(), ic = c.x >= b.x && c.y >= b.y && c.x < b.x + b.width && c.y < b.y + b.height, n = ic ? (c.x - b.x) + ',' + (c.y - b.y) : '';
    if (n !== fe) { fe = n; if (!ic) tikAyar(false); send(ust, { k: 'fare', v: ic ? { x: c.x - b.x, y: c.y - b.y } : null }); }
  }, 33);
  // setFocusable/focus kullanma: Windows'ta görünür pencerenin odağını bırakması oyunu arkaya atar
  const birak = () => { if (ust && !ust.isDestroyed()) { if (tut) { ust.setIgnoreMouseEvents(true); send(ust, { k: 'tut', v: false }); } } tut = false; };
  const ustKapat = () => { goster = false; birak(); if (ust && !ust.isDestroyed()) ust.hide(); };
  const kisUst = () => { if (ust && !ust.isDestroyed() && ust.isVisible()) ustKapat(); else ustAc(); };
  const kisTut = () => { if (!ust || ust.isDestroyed() || !ust.isVisible()) ustAc(); if (tut) { birak(); return; } tikli = false; tut = true; ust.setIgnoreMouseEvents(false); send(ust, { k: 'tut', v: true }); };
  // Fiyat kartı
  // Kart aynı eşyada yerinde kalır; fare eşyadan uzaklaşınca kapanır
  let ka = null; const kartUzak = () => { const c = screen.getCursorScreenPoint(); return !ka || Math.abs(c.x - ka.p.x) > 46 || Math.abs(c.y - ka.p.y) > 46; }, kartKapat = () => { ka = null; if (fy && !fy.isDestroyed()) fy.hide(); };
  const kart = (v, p) => {
    if (ok && ka && v.ad && ka.ad === v.ad && fy && !fy.isDestroyed() && fy.isVisible()) { ka.t = Date.now(); return; }
    ka = { p, ad: v.ad, t: Date.now() };
    const go = async () => {
      send(fy, { k: 'fiyat', v }); let g = [330, 110]; try { g = await fy.webContents.executeJavaScript("new Promise(r => setTimeout(() => { const b = document.getElementById('k').getBoundingClientRect(); r([Math.ceil(b.width), Math.ceil(b.height)]); }, 25))"); } catch (e) {}
      if (!fy || fy.isDestroyed() || !ka || ka.p !== p) return; const d = screen.getDisplayNearestPoint(p).workArea, [w, h] = g;
      // Kart, oyunun fare yanında açtığı ad kutusunu ve eşyanın adını kapatmaz
      fy.setBounds({ x: Math.round(Math.min(p.x + 24, d.x + d.width - w - 4)), y: Math.round(p.y - 70 - h > d.y ? p.y - 70 - h : p.y + 46), width: Math.max(60, w), height: Math.max(30, h) }); fy.showInactive(); clearTimeout(ft); ft = setTimeout(() => { if (!ok || !v.ad) kartKapat(); }, v.bekle ? 20000 : 6000); };
    if (fy && !fy.isDestroyed()) { go(); return; }
    fy = new BrowserWindow({ width: 345, height: 180, frame: false, transparent: true, resizable: false, skipTaskbar: true, focusable: false, show: false, hasShadow: false, webPreferences: web }); kilit(fy); fy.setIgnoreMouseEvents(true); fy.on('closed', () => { fy = null; }); fy.webContents.once('did-finish-load', go); fy.loadURL(origin + '/fiyat.html');
  };
  // Fare pencerede tıklanacak bir yerin üstündeyse tıklamayı pencere alır, çekilince yine oyun
  let tikli = false; const tikAyar = v => { if (tikli === v || tut || !ust || ust.isDestroyed()) return; tikli = v; ust.setIgnoreMouseEvents(!v); if (v) ust.moveTop(); };
  ipcMain.on('oyun-tik', (e, v) => { if (fromUs(e) && ust && !ust.isDestroyed() && e.sender === ust.webContents) tikAyar(!!v && ust.isVisible() && !!fe); });
  let verdi = false, kp = null, ok = false, kt = 0, bt = 0, sonImg = null;
  // Son denemeler yalnız bu bilgisayarda durur; sorun çıkınca bakmak için
  const kf = path.join(app.getPath('userData'), 'fiyat-kayit.json'); let KY = []; try { KY = JSON.parse(fs.readFileSync(kf, 'utf8')); if (!Array.isArray(KY)) KY = []; } catch (e) {}
  const kayit = x => { KY.push({ t: new Date().toISOString(), oto: ok, ms: Date.now() - kt, ...x }); KY = KY.slice(-40); fs.writeFile(kf, JSON.stringify(KY, null, 1), () => {}); };
  const uzak = () => { const c = screen.getCursorScreenPoint(); return !kp || Math.hypot(c.x - kp.x, c.y - kp.y) > 24; };
  // Oyun önde mi? Pencere listesi önden arkaya gelir.
  const onde = async () => {
    if (process.platform !== 'win32') return true;
    const L = await Promise.race([desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } }), new Promise((a, no) => setTimeout(() => no(new Error('sure')), 4000))]), biz = new Set(BrowserWindow.getAllWindows().map(w => w.getMediaSourceId().split(':')[1])), M = L.filter(x => !biz.has(x.id.split(':')[1]) && !/overlay|game bar|oyun çubuğu|input experience|giriş deneyimi/i.test(x.name)), i = M.findIndex(x => /^escape ?from ?tarkov$/i.test(x.name.trim()));
    return i === 0 ? true : i;
  };
  let sp = null, st = 0, sd = true, arka = 0, tekrar = 0;
  setInterval(async () => {
    if (!s.fiyat || !s.otofiyat) return; const c = screen.getCursorScreenPoint(), now = Date.now();
    if (!sp || Math.hypot(c.x - sp.x, c.y - sp.y) > 3) { sp = c; st = now; sd = false; tekrar = 0; if (ok && ka && kartUzak()) kartKapat(); return; }
    // Kart açık dururken arada bir yeniden bakılır; envanter kapandıysa kart da kapanır
    if (ok && ka && ka.ad && sd && !busy && now - ka.t > 5000) { ka.t = now; sd = false; tekrar = 0; }
    if (sd || busy || now - st < 350 || now < arka || BrowserWindow.getFocusedWindow()) return; sd = true;
    if (ust && !ust.isDestroyed() && ust.isVisible()) { const b = ust.getBounds(); if (c.x >= b.x && c.y >= b.y && c.x < b.x + b.width && c.y < b.y + b.height) return; }
    busy = true; let o; try { o = await onde(); } catch (e) { o = 'hata'; } busy = false;
    if (o !== true) { arka = Date.now() + 1500; if (ok && ka) kartKapat(); return; }
    kisFiyat(true);
  }, 120);
  const kisFiyat = async oto => {
    const w = main(); if (!w) return; if (busy) { if (!oto && ok) { ok = false; kart({ bekle: 'Okunuyor…' }, screen.getCursorScreenPoint()); } return; } busy = true; ok = !!oto; kt = Date.now(); clearTimeout(bt); bt = setTimeout(() => { busy = false; kayit({ adim: 'cevap gelmedi' }); }, 25000); kp = screen.getCursorScreenPoint();
    try {
      if (!ok || (ka && kartUzak())) kartKapat();
      const d = screen.getDisplayNearestPoint(kp), k = d.scaleFactor, W = Math.round(d.size.width * k), H = Math.round(d.size.height * k), L = await Promise.race([desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: W, height: H } }), new Promise((ok, no) => setTimeout(() => no(new Error('sure')), 8000))]), src = L.find(x => x.display_id === String(d.id)) || L[0], im = src.thumbnail, z = im.getSize(), f = z.width / d.size.width;
      if (im.isEmpty()) throw 0; const cx = (kp.x - d.bounds.x) * f, cy = (kp.y - d.bounds.y) * f, w2 = Math.round(Math.min(z.width, 1000 * f)), h2 = Math.round(Math.min(z.height, 300 * f)), x = Math.round(Math.max(0, Math.min(z.width - w2, cx - w2 / 2))), y = Math.round(Math.max(0, Math.min(z.height - h2, cy - h2 / 2)));
      sonImg = im.crop({ x, y, width: w2, height: h2 }); send(w, { k: 'oku', sx: cx / z.width, oto: ok, url: sonImg.toDataURL(), cx: cx - x, cy: cy - y, sf: f }); if (!ok) kart({ bekle: 'Okunuyor…' }, kp);
    } catch (e) { busy = false; clearTimeout(bt); kayit({ adim: 'ekran alınamadı', hata: String(e && e.message || e) }); if (!ok) kart({ hata: 'Ekran okunamadı. Oyun Kenarlıksız modda mı?' }, kp); }
  };
  ipcMain.on('oyun-sonuc', (e, r) => { if (!fromUs(e)) return; if (r && r.sure) { sureDur(); return; } if (!kp) return; if (r && r.stash) { ok = false; kart({ ad: String(r.ad || '').slice(0, 120), s: String(r.s || '').slice(0, 200) }, kp); return; } if (!busy) return; busy = false; clearTimeout(bt); r = r && typeof r === 'object' ? r : { hata: 'Okunamadı' };
    kayit({ adim: 'okundu', ad: r.ad, hata: r.hata, yazi: r.txt }); if (sonImg) fs.writeFile(path.join(app.getPath('userData'), 'fiyat-son.png'), sonImg.toPNG(), () => {});
    if (ok && r.hata && !uzak() && !tekrar) { tekrar = 1; setTimeout(() => { if (tekrar === 1) sd = false; }, 500); } else if (ok && r.hata) tekrar = 2;
    if (ok && r.hata) { if (ka && !uzak() && (tekrar !== 1 || r.hata === 'Envanter yok')) kartKapat(); return; }
    if (ok && uzak()) return; kart(r, kp); });
  // Kısayola basınca ekranın tamamı okunur; kendi pencerelerimiz görüntüye girmez
  let sb = false;
  const kisStash = async () => {
    const w = main(); if (!w || sb) return; sb = true; kp = screen.getCursorScreenPoint(); ok = false; const gz = ust && !ust.isDestroyed() && ust.isVisible();
    try {
      kartKapat(); if (gz) ust.setOpacity(0); await new Promise(r => setTimeout(r, 160));
      const d = screen.getDisplayNearestPoint(kp), k = d.scaleFactor, L = await Promise.race([desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(d.size.width * k), height: Math.round(d.size.height * k) } }), new Promise((a, no) => setTimeout(() => no(new Error('sure')), 8000))]), im = (L.find(x => x.display_id === String(d.id)) || L[0]).thumbnail;
      if (im.isEmpty()) throw 0; send(w, { k: 'stash', png: im.toPNG() }); kart({ bekle: 'Stash…' }, kp);
    } catch (e) { kart({ hata: 'Ekran okunamadı. Oyun Kenarlıksız modda mı?' }, kp); }
    if (gz && ust && !ust.isDestroyed()) ust.setOpacity(s.saydam / 100); setTimeout(() => { sb = false; }, 600);
  };
  // Raid başında oyunun çıkış listesindeki kalan süre: okunana kadar ekranın sağ üstüne birkaç kez bakılır
  let su = null; const sureDur = () => { clearTimeout(su); su = null; }, SUT = [1200, 1800, 2000, 2500, 3000, 4000, 6000, 8000, 12000, 20000];
  const sureBak = i => { su = setTimeout(async () => {
    const bu = su, w = main(), gz = i > 3 && ust && !ust.isDestroyed() && ust.isVisible(); if (!w) return; try {
      if (gz) { ust.setOpacity(0); await new Promise(r => setTimeout(r, 120)); }
      const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), k = d.scaleFactor, L = await Promise.race([desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(d.size.width * k), height: Math.round(d.size.height * k) } }), new Promise((a, no) => setTimeout(() => no(new Error('sure')), 6000))]), t = Date.now(), im = (L.find(x => x.display_id === String(d.id)) || L[0]).thumbnail, z = im.getSize();
      if (!im.isEmpty() && su === bu) send(w, { k: 'sure', z: t, H: z.height, png: im.crop({ x: Math.floor(z.width / 2), y: 0, width: Math.floor(z.width / 2), height: Math.floor(z.height / 2) }).toPNG() });
    } catch (e) {} if (gz && ust && !ust.isDestroyed()) ust.setOpacity(s.saydam / 100); if (su === bu && i + 1 < SUT.length) sureBak(i + 1);
  }, SUT[i]); };
  // Oyunun kendi ekran görüntüsü tuşuyla menüde çekilen resim
  const ssOku = async f => { try { let n = -1; for (let i = 0; i < 20; i++) { const z = (await fs.promises.stat(f)).size; if (z && z === n) break; n = z; await new Promise(r => setTimeout(r, 300)); } if (n > 0 && n < 6e7) send(main(), { k: 'stash', dosya: true, png: await fs.promises.readFile(f) }); } catch (e) {} };
  const kur = ac => {
    globalShortcut.unregisterAll(); kot = []; const R = (k, f) => { try { if (!globalShortcut.register(s.kis[k], f)) kot.push(k); } catch (e) { kot.push(k); } };
    if (s.ust) { R('ust', kisUst); R('tut', kisTut); } if (s.ust || s.fiyat) R('isle', () => { const c = screen.getCursorScreenPoint(), b = ust && !ust.isDestroyed() && ust.isVisible() && ust.getBounds(), ic = b && c.x >= b.x && c.y >= b.y && c.x < b.x + b.width && c.y < b.y + b.height; if (ic && !(fy && !fy.isDestroyed() && fy.isVisible() && ka && ka.ad && !kartUzak())) send(ust, { k: 'isle' }); else if (fy && !fy.isDestroyed() && fy.isVisible() && ka && ka.ad) send(main(), { k: 'bulundu' }); }); if (s.fiyat) R('fiyat', () => { kisFiyat(); }); if (s.acik || s.ust || s.fiyat) R('stash', () => { kisStash(); });
    if (!s.ust && ust && !ust.isDestroyed()) ust.close(); if (ust && !ust.isDestroyed()) ust.setOpacity(s.saydam / 100);
    if (stop) { stop(); stop = null; }
    if (s.acik && dir()) stop = oyun.watch(dir(), path.join(app.getPath('documents'), 'Escape From Tarkov', 'Screenshots'), e => {
      if (e.k === 'ss') { ssOku(e.f); return; }
      if (e.k === 'harita') map = e; if (e.eski && ac === false && e.k === 'basla') return; if (!e.eski || ac === undefined) send(main(), e); if (e.k === 'harita' || e.k === 'yer') send(ust, e);
      if (e.k === 'harita' || e.k === 'bitti') sureDur(); if (e.k === 'basla' && !e.eski && (s.ust || s.fiyat)) { sureDur(); sureBak(0); }
      if (s.ust && s.oto && e.k === 'basla') ustAc(); if (s.ust && s.oto && e.k === 'bitti') ustKapat();
    });
  };
  const state = () => ({ ...s, dir: dir(), kot });
  ipcMain.handle('oyun', async (e, op, o) => {
    if (!fromUs(e)) return null;
    if (op === 'yakit') return require('./yakit').al(require('electron').net);
    if (op === 'durum' && !dir()) bul = await oyun.find();
    if (op === 'durum' && main() && e.sender === main().webContents && !verdi) { verdi = true; if (map) setTimeout(() => send(main(), map), 800); }
    if (op === 'ayar' && o && typeof o === 'object') { for (const k of ['acik', 'ust', 'oto', 'fiyat', 'otofiyat']) if (typeof o[k] === 'boolean') s[k] = o[k]; if (o.saydam >= 30 && o.saydam <= 100) s.saydam = o.saydam; if (['solust', 'sagust', 'sagorta'].includes(o.kose)) { s.kose = o.kose; s.yer = null; if (ust && !ust.isDestroyed()) { const b = ust.getBounds(); ust.setBounds(yerHesap(screen.getPrimaryDisplay().workArea, b.width, b.height)); s.yer = null; } } if (o.kis) for (const k in DEF.kis) if (typeof o.kis[k] === 'string' && /^[\w+]{1,30}$/.test(o.kis[k])) s.kis[k] = o.kis[k]; yaz(); kur(o.ust === true || o.acik === true); }
    if (op === 'sec') { const d = await dialog.showOpenDialog(main(), { title: 'Oyunun Logs klasörünü seç', properties: ['openDirectory'], defaultPath: dir() || undefined }); const p = d.filePaths && d.filePaths[0]; if (p) { s.dir = [p, path.join(p, 'build', 'Logs'), path.join(p, 'Logs')].find(x => oyun.folders(x).length) || ''; yaz(); kur(true); } }
    if (op === 'gecmis') { if (!dir()) return { hata: 1 }; try { return await oyun.past(dir()); } catch (x) { return { hata: 1 }; } }
    return state();
  });
  (async () => { if (!dir()) bul = await oyun.find(); kur(); setTimeout(() => { if (s.ust && !ust) ustAc(true); }, 4000); })();
  app.on('will-quit', () => globalShortcut.unregisterAll());
  return { kapat: () => { for (const w of [ust, fy]) if (w && !w.isDestroyed()) w.destroy(); if (stop) stop(); } };
};
