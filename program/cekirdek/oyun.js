'use strict';
// Oyunun kendi yazdığı kayıt dosyalarını ve ekran görüntüsü adlarını okur. Oyunun belleğine ya da dosyalarına dokunmaz.
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const HEAD = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3})(?: [+-]\d{2}:\d{2})?\|(.*)$/;
const MODE = m => /^(PvpSeason|Seasonal|SZN)$/i.test(m) ? 's' : /^Pve$/i.test(m) ? 'p' : /^(Regular|Pvp)$/i.test(m) ? 'r' : '';
const MAP = { factory4_day: 'factory', factory4_night: 'night-factory', bigmap: 'customs', woods: 'woods', lighthouse: 'lighthouse', shoreline: 'shoreline', rezervbase: 'reserve', interchange: 'interchange', tarkovstreets: 'streets-of-tarkov', laboratory: 'the-lab', laboratory_dark: 'the-lab', sandbox: 'ground-zero', sandbox_high: 'ground-zero', sandbox_start: 'ground-zero', terminal: 'terminal', labyrinth: 'the-labyrinth', icebreaker: 'icebreaker', end_of_line: 'end-of-the-line' };
const SCENE = { factory_day_preset: 'factory', factory_night_preset: 'night-factory', customs_preset: 'customs', woods_preset: 'woods', lighthouse_preset: 'lighthouse', shoreline_preset: 'shoreline', rezerv_base_preset: 'reserve', shopping_mall: 'interchange', city_preset: 'streets-of-tarkov', laboratory_preset: 'the-lab', laboratory_dark_preset: 'the-lab', sandbox_preset: 'ground-zero', sandbox_high_preset: 'ground-zero', sandbox_start_preset: 'ground-zero', terminal_preset: 'terminal', labyrinth_preset: 'the-labyrinth', icebreaker: 'icebreaker', end_of_line_preset: 'end-of-the-line' };
// Metni olaylara çevirir: mod, harita, basla, bitti (raid), gorev. Yarım kalan son kaydı "kalan" olarak döner.
const parse = text => {
  const E = [], L = text.split(/\r?\n/); let i = 0, rest = '';
  while (i < L.length) {
    const h = HEAD.exec(L[i]); if (!h) { i++; continue; }
    const at = i, t = h[1], m = h[2]; let js = null, open = false; i++;
    if (L[i] === '{') { let j = i + 1; while (j < L.length && L[j] !== '}') j++; if (j < L.length) { js = L.slice(i, j + 1).join('\n'); i = j + 1; } else open = true; }
    if (open || (i >= L.length && /Got notification/.test(m) && !js)) { rest = L.slice(at).join('\n'); break; }
    let r;
    if ((r = /Session mode: ([^\s|]+)/.exec(m))) E.push({ t, k: 'mod', v: MODE(r[1]) });
    else if ((r = /scene preset path:maps\/(\w+)\.bundle/.exec(m))) { if (SCENE[r[1]]) E.push({ t, k: 'harita', v: SCENE[r[1]] }); }
    else if (/TRACE-NetworkGameCreate profileStatus/.test(m)) { if ((r = /Location: ([^,]+)/.exec(m)) && MAP[r[1].toLowerCase()]) { const q = /Profileid: ([0-9a-f]{24})/i.exec(m); E.push({ t, k: 'harita', v: MAP[r[1].toLowerCase()], pid: q ? q[1] : '' }); } }
    else if (/\|application\|GameStarted/.test(m)) E.push({ t, k: 'basla' });
    else if (/\|application\|(Prepare|Complete)SelectedProfile/.test(m)) { const q = /ProfileId:([0-9a-f]{24})/i.exec(m); E.push({ t, k: 'menu', pid: q ? q[1] : '' }); }
    else if (/Got notification \| UserMatchOver/.test(m)) E.push({ t, k: 'bitti' });
    else if (js && /Got notification \| ChatMessageReceived/.test(m)) { try { const x = JSON.parse(js).message || {}; if (x.type >= 10 && x.type <= 12) E.push({ t, k: 'gorev', v: String(x.templateId || '').split(' ')[0], s: { 10: 'aldi', 11: 'kaybetti', 12: 'bitirdi' }[x.type] }); } catch (e) {} }
  }
  return { E, rest };
};
// Ekran görüntüsünün adındaki konum
const shot = n => { const m = /\]_?(-?\d+\.\d+), (-?\d+\.\d+), (-?\d+\.\d+)_(-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)/.exec(n); if (!m) return null; const [x, y, z, a, b, c, d] = m.slice(1).map(Number); return { x, y, z, yon: Math.atan2(2 * (d * b + a * c), 1 - 2 * (a * a + b * b)) * 180 / Math.PI }; };
const reg = (k, v) => new Promise(ok => execFile('reg', ['query', k, '/v', v], { windowsHide: true, timeout: 5000 }, (e, o) => { const m = e ? null : new RegExp(v + '\\s+REG_\\w+\\s+(.+)', 'i').exec(o); ok(m ? m[1].trim() : ''); }));
const exists = p => { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } };
const logsOf = d => [path.join(d, 'build', 'Logs'), path.join(d, 'Logs')].find(exists) || '';
const find = async () => {
  if (process.platform !== 'win32') return '';
  const U = '\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\';
  for (const r of ['HKLM\\SOFTWARE', 'HKLM\\SOFTWARE\\WOW6432Node', 'HKCU\\SOFTWARE']) for (const n of ['EscapeFromTarkov', 'Steam App 3932890']) { const d = await reg(r + U + n, 'InstallLocation'), l = d && logsOf(d); if (l) return l; }
  const st = await reg('HKCU\\SOFTWARE\\Valve\\Steam', 'SteamPath') || 'C:\\Program Files (x86)\\Steam', libs = [st];
  try { for (const m of fs.readFileSync(path.join(st, 'steamapps', 'libraryfolders.vdf'), 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) libs.push(m[1].replace(/\\\\/g, '\\')); } catch (e) {}
  for (const l of libs) { const x = logsOf(path.join(l, 'steamapps', 'common', 'Escape from Tarkov')); if (x) return x; }
  for (const d of ['C:', 'D:', 'E:']) { const x = logsOf(d + '\\Battlestate Games\\Escape from Tarkov') || logsOf(d + '\\Battlestate Games\\EFT'); if (x) return x; }
  return '';
};
const stamp = n => { const m = /log_(\d+)\.(\d+)\.(\d+)_(\d+)-(\d+)-(\d+)/.exec(n); return m ? m.slice(1).map(x => x.padStart(2, '0')).join('') : ''; };
const folders = d => { try { return fs.readdirSync(d).filter(stamp).sort((a, b) => stamp(a) < stamp(b) ? -1 : 1); } catch (e) { return []; } };
const files = d => { try { return fs.readdirSync(d).filter(f => /(application|notifications)(_\d+)?\.log$/i.test(f)).map(f => path.join(d, f)); } catch (e) { return []; } };
module.exports = { parse, shot, find, folders, files, exists,
  // Geçmiş: her görev için son durum. Sezon moduna yalnız sezon başından sonrası girer.
  past: async (dir, season = '2026-12-26') => {
    const G = { s: {}, r: {}, p: {} }; let n = 0, mode = '';
    for (const f of folders(dir)) {
      const E = []; for (const x of files(path.join(dir, f))) { try { E.push(...parse(await fs.promises.readFile(x, 'utf8')).E); } catch (e) {} }
      E.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0); mode = ''; n++;
      for (const e of E) { if (e.k === 'mod') mode = e.v; else if (e.k === 'gorev' && mode && (mode !== 's' || e.t >= season)) G[mode][e.v] = e.s; }
    }
    return { n, G };
  },
  // Canlı izleme: en yeni kayıt klasörünün sonuna eklenenleri okur
  watch: (dir, shots, cb) => {
    let cur = '', pos = {}, rest = {}, mode = '', stop = false, seen = null, raid = false;
    // Menüye dönüş, raiddeyken raid sonu sayılır
    let pmc = '';
    // Scav raidi: raide giren profil, menüde seçili PMC profilinden farklıdır. Kimlikler dışarı verilmez.
    const ver = (e, x) => { if (e.k === 'menu' && e.pid) pmc = e.pid; if (e.k === 'harita') { const { pid, ...y } = e; e = Object.assign(x ? e : y, { sc: !!(pid && pmc && pid !== pmc) }); } if (e.k === 'mod') mode = e.v; if (e.k === 'basla') raid = true; if (e.k === 'menu' || e.k === 'bitti') { if (!raid) return; raid = false; e = { ...e, k: 'bitti' }; } if (!x) { const { pid, ...y } = e; cb({ ...y, m: mode }); } };
    const tick = async () => {
      if (stop) return;
      try {
        const F = folders(dir), last = F[F.length - 1];
        if (last && last !== cur) { const first = !cur; cur = last; pos = {}; rest = {}; mode = ''; pmc = ''; if (first) {
          // Program raid sürerken ya da yüklenirken açıldıysa son harita ve raid durumu kayıttan bulunur
          const A = []; for (const x of files(path.join(dir, cur))) { const b = await fs.promises.readFile(x), c = b.lastIndexOf(10) + 1; pos[x] = c; if (/application/i.test(path.basename(x))) A.push(...parse(b.toString('utf8', 0, c)).E); }
          A.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0); let h = null, son = null, tb = ''; for (const e of A) { if (e.k === 'gorev') continue; ver(e, true); if (e.k === 'harita') h = e; if (e.k === 'harita' || e.k === 'menu' || e.k === 'bitti') son = e; if (e.k === 'basla') { son = e; tb = e.t; } }
          const taze = files(path.join(dir, cur)).some(x => Date.now() - fs.statSync(x).mtimeMs < 90 * 60000);
          if (h && taze && son && (son.k === 'harita' || son.k === 'basla')) { { const { pid, ...y } = h; cb({ ...y, m: mode, eski: 1 }); } if (raid) cb({ k: 'basla', t: tb, m: mode, eski: 1 }); } else raid = false;
        } }
        const E = [];
        if (cur) for (const x of files(path.join(dir, cur))) {
          const s = (await fs.promises.stat(x)).size, p = pos[x] || 0; if (s <= p) continue;
          const h = await fs.promises.open(x, 'r'), b = Buffer.alloc(Math.min(s - p, 8 << 20)); let r; try { r = await h.read(b, 0, b.length, p); } finally { await h.close(); }
          let cut = b.lastIndexOf(10, r.bytesRead - 1) + 1; if (!cut) continue; pos[x] = p + cut;
          const o = parse((rest[x] || '') + b.toString('utf8', 0, cut)); rest[x] = o.rest ? o.rest + (o.rest.endsWith('\n') ? '' : '\n') : ''; if (rest[x].length > 4e6) rest[x] = ''; E.push(...o.E);
        }
        E.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
        for (const e of E) ver(e);
      } catch (e) {}
      try { const N = exists(shots) ? fs.readdirSync(shots).filter(f => /\.png$/i.test(f)) : []; if (seen) for (const f of N) if (!seen.has(f)) { const p = shot(f); cb(p ? { k: 'yer', v: p } : { k: 'ss', f: path.join(shots, f) }); } seen = new Set(N); } catch (e) {}
      if (!stop) setTimeout(tick, 2000);
    };
    tick(); return () => { stop = true; };
  } };
