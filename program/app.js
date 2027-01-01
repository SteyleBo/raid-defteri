'use strict';
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let LANG = 'tr'; try { LANG = (JSON.parse(localStorage.getItem('raid-defteri-v1-ui')) || {}).lang === 'en' ? 'en' : 'tr'; } catch (e) {}
const IN = LANG === 'en', LOC = IN ? 'en-US' : 'tr-TR'; document.documentElement.lang = LANG;
const nf = n => Number(n).toLocaleString(LOC);
const KEY = 'raid-defteri-v1';
const MONEY = { '5449016a4bdc2d6f028b456f': '₽', '5696686a4bdc2da3298b456a': '$', '569668774bdc2da2298b4568': '€' };
const SK = IN ? { HideoutManagement: 'Hideout Management' } : { Attention: 'Dikkat', Endurance: 'Dayanıklılık', Health: 'Sağlık', HideoutManagement: 'Hideout Yönetimi', Metabolism: 'Metabolizma', Strength: 'Güç', Vitality: 'Canlılık' };
const MODE = { s: 'Sezon 2', r: 'PvP', p: 'PvE' };
const TABS = [['raid', 'Raid ve harita'], ['gorev', 'Görevler'], ['hikaye', 'Ana görevler'], ['esya', 'Malzemeler'], ['hideout', 'Hideout'], ['pazar', 'Pazar'], ['sezon', 'Sezon 2'], ['takim', 'Takım'], ['guncel', 'Güncelleme']];

/* ---------- durum ---------- */
const blank = () => ({ lv: 1, hid: { stash: 1 }, have: {}, done: {}, obj: {}, story: {}, pin: {}, un: {}, tr: {} });
let S = { v: 1, t: 0, mode: 's', name: '', team: [], perks: [], m: { s: blank(), r: blank(), p: blank() } };
const EDS = [['', 'Seçilmedi', 0], ['std', 'Standard', 1], ['lb', 'Left Behind', 2], ['pfe', 'Prepare for Escape', 3], ['eod', 'Edge of Darkness', 4], ['uh', 'The Unheard', 4]], edv = k => (EDS.find(e => e[0] === k) || EDS[0])[2];
const edKur = eski => { for (const st of Object.values(S.m)) { const a = st.hid.stash || 0, y = edv(S.ed); st.hid.stash = eski && a === edv(eski) ? Math.max(1, y) : Math.max(a, y); if (S.ed === 'uh') st.hid['cultist-circle'] = Math.max(1, st.hid['cultist-circle'] || 0); else if (eski === 'uh' && st.hid['cultist-circle'] === 1) delete st.hid['cultist-circle']; } };
const adopt = o => { if (!o || o.v !== 1 || !o.m) return false; S = { ...S, ...o, m: { s: { ...blank(), ...o.m.s }, r: { ...blank(), ...o.m.r }, p: { ...blank(), ...o.m.p } } }; return true; };
try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
let cloud = null, cloudT = 0, cloudOk = false, busy = false, again = false;
const pushCloud = async () => {
  if (!cloud) return;
  if (busy) { again = true; return; }
  busy = true;
  try { await cloud.set({ json: JSON.stringify(S), t: S.t }); cloudOk = true; } catch (e) { cloudOk = false; }
  busy = false; if (again) { again = false; pushCloud(); }
};
const save = () => { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} clearTimeout(cloudT); cloudT = setTimeout(pushCloud, 1500); clearTimeout(liveT); liveT = setTimeout(pushLive, 2500); };
const me = () => S.m[S.mode];
let undoState = null;
const mark = () => { undoState = JSON.stringify(S); };
let toastT;
const toast = (msg, undo) => { const el = $('#toast'); el.textContent = ''; const s = document.createElement('span'); s.textContent = msg; el.append(s); if (undo) { const b = document.createElement('button'); b.textContent = 'Geri al'; b.dataset.a = 'undo'; el.append(b); } el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 6000); };

// Canlı takım: sayfayı açabilen ve yazma yetkisi olan arkadaşların ilerlemesi kendiliğinden gelir
let LV = [], liveRef = null, liveT = 0, liveState = 'yok', liveLast = '';
const TEAM = () => [...LV, ...S.team.filter(f => !LV.some(l => l.n === f.n))].filter(f => f.mode === S.mode);
const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox';
const pushLive = async () => {
  if (!liveRef || !D) return;
  if (!S.name.trim()) { liveState = 'hazır'; return; }
  const js = JSON.stringify(['s', 'r', 'p'].filter(m => m === S.mode || S.m[m].lv > 1 || ['done', 'have', 'pin'].some(k => Object.keys(S.m[m][k]).length)).map(payload));
  if (js === liveLast) return; liveLast = js;
  try { await liveRef.set({ json: js, t: Date.now() }); liveState = 'açık'; } catch (e) { liveLast = ''; liveState = 'izin yok'; }
  if (tab === 'takim' && !typing()) vTeam();
};

/* ---------- veri ---------- */
let D, TM = {}, STN = {}, MAPS = {}, MN = {}, H2T = {}, H2I = {};
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const tasks = () => TM[S.mode].list, tById = id => TM[S.mode].by[id];
const iname = k => k.split('|').map(i => { const x = D.items[i] || (MK && MI[i] != null ? [MK.items[MI[i]][1], MK.items[MI[i]][2]] : 0); return x ? (IN ? x[0] : x[1] || x[0]) : '?'; }).join(' / ');
const icon = k => { const k0 = k.split('|')[0]; if (MK && MI[k0] != null && (!D.items[k0] || D.items[k0][3] < 0)) return icon2(MK.items[MI[k0]]); const x = D.items[k.split('|')[0]], n = x ? x[3] : -1; return n < 0 ? `<span class="ic" aria-hidden="true" style="background-image:none">${esc((x && x[2] || '?').slice(0, 5))}</span>` : `<span class="ic" aria-hidden="true" style="background-position:${n % 20 * 100 / 19}% ${Math.floor(n / 20) * 100 / 17}%"></span>`; };
const phStyle = k => { const x = D.items[k.split('|')[0]], n = x ? x[3] : -1; return n < 0 ? '' : `background-image:url(icons.webp);background-size:2000% 1800%;background-position:${n % 20 * 100 / 19}% ${Math.floor(n / 20) * 100 / 17}%`; };
const qStyle = i => i == null || D.qi.nm[i][2] ? '' : `background-image:url(qicons.webp);background-size:1600% ${D.qi.rows * 100}%;background-position:${i % 16 * 100 / 15}% ${Math.floor(i / 16) * 100 / Math.max(1, D.qi.rows - 1)}%`;
const qName = i => IN ? D.qi.nm[i][0] : D.qi.nm[i][1] || D.qi.nm[i][0];
const od = o => IN ? o.e || o.d : o.d;
const GL = { visit: 'M6 21V4h12l-2.500 4 2.500 4H6', shoot: 'M12 2v5M12 17v5M2 12h5M17 12h5M12 7a5 5 0 1 0 .01 0', stash: 'M12 3v9M8 8l4 4 4-4M4 14v6h16v-6', find: 'M10 4a6 6 0 1 0 .01 0M15 15l6 6', use: 'M13 2 5 14h6l-1 8 9-13h-7z', out: 'M10 4H4v16h6M9 12h12M17 8l4 4-4 4', tr: 'M4 8h15l-4-4M20 16H5l4 4', boss: 'M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM9 11h.01M15 11h.01M12 17v4', un: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', key: 'M8 11a4 4 0 1 0 .01 0M11 12l9-9M16 7l3 3', car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3', flare: 'M12 21V10M12 3v2M5 6l2 2M19 6l-2 2M8 21h8', coop: 'M8 5a2.500 2.500 0 1 0 .01 0M16 5a2.500 2.500 0 1 0 .01 0M3 19c0-4 2-6 5-6s4 2 4 6M12 19c0-4 2-6 4-6 3 0 5 2 5 6', train: 'M6 4h12v12H6zM6 10h12M9 20l-2 1M15 20l2 1M9 16v0M15 16v0', note: 'M6 3h9l4 4v14H6zM9 11h6M9 15h6', boat: 'M12 3v11M12 4l6 8h-6M3 15h18l-3 5H6z', heli: 'M3 5h18M12 5v4M6 14a6 5 0 0 1 12 0v2H6zM18 14h4M8 20h8', pw: 'M13 2 5 14h6l-1 8 9-13h-7z', gps: 'M12 21c5-6 7-8 7-12a7 7 0 1 0-14 0c0 4 2 6 7 12zM12 8a1.500 1.500 0 1 0 .01 0', solo: 'M10 7l3-3v16', nb: 'M7 21V9a5 5 0 0 1 10 0v12zM3 3l18 18', late: 'M12 4a8 8 0 1 0 .01 0M12 8v5l3 2', sk: 'M12 20V5M6 11l6-6 6 6', eur: 'M18 6a7 7 0 1 0 0 12M4 10h9M4 14h9', rr: 'M4 20 17 7M9 5c4-2 8 0 11 5', sp: 'M12 4a3.500 3.500 0 1 0 .01 0M5 21c0-5 3-8 7-8s7 3 7 8' };
const gl = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GL[k]}"/></svg>`;
const OT = { visit: ['visit', 'Git ve bul'], shoot: ['shoot', 'Öldür'], plantItem: ['stash', 'Buraya bırak'], plantQuestItem: ['stash', 'Buraya bırak'], mark: ['stash', 'Buraya işaretleyici koy'], findQuestItem: ['find', 'Buradan al'], useItem: ['use', 'Burada kullan'] };
const avail = (t, st) => !st.done[t.id] && (t.l || 1) <= st.lv && (t.q || []).every(([id, s]) => st.done[id] || !/complete/.test(s) || !tById(id)) && (t.tl || []).every(([a, b, c]) => b !== 'level' || (st.tr[a] || 1) >= c);
const lvl = (st, h) => Math.min(st.hid[h.k] || 0, h.l.length);
const needItem = o => o.i && ['giveItem', 'plantItem', 'mark', 'useItem'].includes(o.y) && !MONEY[o.i[0]];
// Bir oyuncunun toplayacağı her şey: anahtar -> {n, fir, src[]}
const rsv = (st, k, i) => !!(i && st.ay && st.ay[k] && st.ay[k][i]);
const rsvC = (k, i) => { const [y, a, b] = i.split(':'); if (y === 'h') { const h = D.hideout.find(h => h.k === a), q = h && h.l[b] && h.l[b].i.find(x => x[0] === k); return q ? q[1] : 0; } if (y === 'o') { for (const t of tasks()) for (const o of t.o) if (o.id === a) return o.c || 1; return 0; } const e = STORY2.es.find(e => e[0] + e[1] === a && e[2] === k); return e ? e[3] : 0; };
// Bu yer hâlâ bekliyor mu? (seviye kurulmadı, görev bitmedi)
const rsvAc = (st, i) => { const [y, a, b] = i.split(':'); if (y === 'h') { const h = D.hideout.find(h => h.k === a); return !!h && lvl(st, h) <= +b; } if (y === 'o') { const t = tasks().find(t => t.o.some(o => o.id === a)); return !!t && !st.done[t.id] && !st.obj[a]; } return !st.story[a]; };
const needs = (st, src, scope) => {
  const N = {}, add = (k, c, f, s) => { const r = N[k] || (N[k] = { n: 0, fir: 0, src: [] }); s.y = rsv(st, k, s.i); if (!s.y) { r.n += c; if (f) r.fir += c; } const p = r.src.find(x => x.t === s.t && !x.key && !!x.y === !!s.y); if (p) { p.c += s.c; p.i += ',' + s.i; } else r.src.push(s); if (f) (p || s).f = 1; };
  if (!src || src === 'h') for (const h of D.hideout) h.l.forEach((l, i) => { const a = lvl(st, h); if (i < a || (scope === 'next' && i > a)) return; for (const [id, c, f] of l.i) if (!MONEY[id]) add(id, c, f, { h: h.k, t: `${h.n} ${i + 1}`, c, i: `h:${h.k}:${i}` }); });
  const key = (k, s) => { const r = N[k] || (N[k] = { n: 0, fir: 0, src: [] }); if (!r.key) { r.key = 1; r.n += 1; } if (!r.src.some(x => x.t === s.t)) r.src.push({ ...s, key: 1 }); };
  if (src !== 'h') for (const t of tasks()) {
    if (st.done[t.id] || t.n === 'New Beginning' || (scope === 'next' && !st.pin[t.id] && (Object.keys(st.pin).length || t.g || !avail(t, st)))) continue;
    const got = new Set(t.o.filter(o => needItem(o)).flatMap(o => o.i));
    if (src !== 'k' && src !== 's') for (const o of t.o) if (needItem(o) && !st.obj[o.id]) add(o.i.join('|'), o.c || 1, o.f, { q: t.id, t: t.n, c: o.c || 1, i: 'o:' + o.id });
    if (src !== 's') { kys(t).forEach(k => { if (!k.some(x => got.has(x))) key(k.join('|'), { q: t.id, t: t.n, c: 1 }); });
      const kk = new Set(kys(t).flat()); for (const o of t.o) if (o.y === 'findItem' && o.i && !st.obj[o.id] && !o.i.some(x => got.has(x) || kk.has(x))) key(o.i.join('|'), { q: t.id, t: t.n, c: 1 }); }
  }
  // Hikâye yalnız kendi listende: ana bölümler hep, yan bölüm ve sonlar başlayınca (ya da "hepsi" seçiliyken yan bölümler)
  if ((!src || src === 's' || src === 'k') && st === me()) for (const [c, s, id, n, ty] of STORY2.es) {
    if (st.story[c + s] || (src === 'k' && ty !== 'k')) continue; const C = STORY.find(x => x.k === c) || STORY2.ends.find(x => x.k === c), on = C.steps.some((_, i) => st.story[c + i]);
    if (!on && !C.main && (scope === 'next' || /^son-/.test(c))) continue;
    ty === 'k' ? key(id, { t: C.n, c: 1 }) : add(id, n, ty === 'f', { t: C.n, c: n, i: `s:${c + s}` });
  }
  return N;
};
const missing = (st, h) => { const l = h.l[lvl(st, h)]; if (!l) return null; return { items: l.i.filter(([id, c]) => !MONEY[id] && (st.have[id] || 0) < c && !rsv(st, id, `h:${h.k}:${lvl(st, h)}`)), st: l.s.filter(([id, n]) => lvl(st, STN[id]) < n) }; };

/* ---------- genel ekran ---------- */
let tab = 'raid';
const ui = { q: '', tr: '', mp: '', ts: 'mine', rs: '', open: {}, iq: '', is: '', ic: 'next', im: true, lim: 60, tl: 60, hf: 'next', mk: 'val', mc: '', mq: '', ms: 'slot', mine: true, cal: 'Caliber545x39', mt: '', ml: 60, d3: 0, vw: 'game', dt: 0, map: 'customs', sel: null, ly: '', lang: 'tr', lt: { gun: 1, safe: 1, med: 1, tech: 1, cache: 1, loose: 0, snp: 1, haz: 1, gunst: 1, btr: 1 }, lg: {}, on: { q: 1, pmc: 1, boss: 1, tr: 1, scav: 0, key: 0, sp: 0 } };
try { Object.assign(ui, JSON.parse(localStorage.getItem(KEY + '-ui')) || {}); ui.sel = null; ui.dt = 0; if (ui.ts === 'pin') ui.ts = 'mine'; } catch (e) {}
ui.on = { q: 1, pmc: 1, boss: 1, tr: 1, un: 1, pw: 1, scav: 0, key: 0, sp: 0, ...ui.on };
const saveUi = () => { if (typeof UST !== 'undefined' && UST) return; try { localStorage.setItem(KEY + '-ui', JSON.stringify({ ...ui, sel: null, tab })); } catch (e) {} };
const stats = () => {
  const st = me(), tl = tasks(), d = tl.filter(t => st.done[t.id]).length, lt = D.hideout.reduce((a, h) => a + h.l.length, 0), lh = D.hideout.reduce((a, h) => a + lvl(st, h), 0);
  const days = Math.max(0, Math.ceil((1814346000000 - Date.now()) / 864e5));
  $('#stat').innerHTML = `<div><b>${d}/${tl.length}</b><span>görev</span></div><div><b>${lh}/${lt}</b><span>hideout seviyesi</span></div>${S.mode === 's' ? `<div><b>${days} gün</b><span>sezon bitişine</span></div>` : ''}`;
  $('#mode').value = S.mode; $('#ed').value = S.ed || ''; if (document.activeElement !== $('#lv')) $('#lv').value = st.lv;
};
const GRP = [['raid', 'Raid ve harita', ['raid']], ['gorev', 'Görevler', ['gorev', 'hikaye']], ['ekipman', ['Ekipman', 'Gear'], ['ekipman', 'gunsmith']], ['esya', ['Eşyalar', 'Items'], ['esya', 'hideout']], ['pazar', 'Pazar', ['pazar']], ['sezon', 'Sezon 2', ['sezon']], ['takim', ['Ayarlar', 'Settings'], ['takim', 'oyun', 'guncel']]];
const nav = () => {
  const g = GRP.find(x => x[2].includes(tab)) || GRP[0]; (ui.gson ??= {})[g[0]] = tab; const A2 = g[2].filter(k => TABS.some(t => t[0] === k));
  $('#nav').innerHTML = GRP.map(([k, n, L]) => `<button data-a="tab" data-k="${L.includes(tab) ? tab : L.includes(ui.gson[k]) && TABS.some(t => t[0] === ui.gson[k]) ? ui.gson[k] : k}" data-g="${k}"${k === g[0] ? ' aria-current="page"' : ''}>${Array.isArray(n) ? n[IN ? 1 : 0] : n}</button>`).join('');
  const s = $('#nav2'); s.hidden = A2.length < 2; s.innerHTML = s.hidden ? '' : A2.map(k => `<button data-a="tab" data-k="${k}"${k === tab ? ' aria-current="page"' : ''}>${TABS.find(t => t[0] === k)[1]}</button>`).join('');
};
const go = k => { T3 = null; Map3D.stop(); document.body.style.overflow = ''; tab = TABS.some(t => t[0] === k) ? k : 'raid'; nav(); render(); saveUi(); if (location.hash.slice(1) !== tab) location.hash = tab; };
const VIEW = {};
const render = () => { stats(); ({ ...VIEW, raid: vRaid, gorev: vTasks, hikaye: vStory, esya: vItems, hideout: vHide, pazar: vMarket, sezon: vSeason, takim: vTeam })[tab](); };
const opt = (v, n, c) => `<option value="${esc(v)}"${v === c ? ' selected' : ''}>${esc(n)}</option>`;
const seg = (a, list, cur) => list.map(([k, n]) => `<button class="btn" data-a="${a}" data-k="${k}" aria-pressed="${k === cur}">${n}</button>`).join('');

/* ---------- görevler ---------- */
const mapsOf = t => [...new Set([t.m, ...t.o.flatMap(o => o.m || [])].filter(Boolean))];
const objHtml = (t, o) => { const st = me(), on = st.done[t.id] || st.obj[o.id], z = (o.z || []).find(z => MAPS[z[0]] && (MAPS[z[0]].svg || ((MAPS[z[0]].ph || {}).H || (MAPS[z[0]].ph || {}).fl))); return `<li><label><input type="checkbox" data-a="obj" data-k="${o.id}"${on ? ' checked' : ''}><span>${esc(od(o))}${o.c > 1 ? ` <b>×${nf(o.c)}</b>` : ''}${o.f ? ' <span class="tag h">FIR</span>' : ''}${o.op ? ' <span class="tag">isteğe bağlı</span>' : ''}${o.i && !['findItem'].includes(o.y) ? `<br><span class="mut">${esc(iname(o.i.join('|')))}</span>` : ''}</span>${o.qi != null && qStyle(o.qi) ? `<i class="big" title="${esc(qName(o.qi))}" style="${qStyle(o.qi)}"></i>` : o.i && phStyle(o.i.join('|')) ? `<i class="big" title="${esc(iname(o.i.join('|')))}" style="${phStyle(o.i.join('|'))}"></i>` : ''}</label>${z ? ` <button class="lk" style="margin-left:32px" data-a="show" data-k="${t.id}" data-m="${z[0]}">Haritada göster</button>${z[3] ? ` <span class="tag">${esc([...new Set(o.z.filter(q => q[0] === z[0]).map(q => q[3] || 'Zemin kat'))].slice(0, 3).join(', '))}</span>` : ''}` : ''}${o.i && o.i.length === 1 && MK && MI[o.i[0]] != null && ['findItem', 'giveItem'].includes(o.y) && t.o.find(x => x.i && x.i.length === 1 && x.i[0] === o.i[0] && ['findItem', 'giveItem'].includes(x.y)) === o ? ` <button class="lk" style="margin-left:32px" data-a="src" data-k="${o.i[0]}" aria-expanded="${!!ui.open['i' + o.i[0]]}">Nereden bulurum?</button>${ui.open['i' + o.i[0]] ? whereHtml(o.i[0]) : ''}` : ''}</li>`; };
let GD = null;
const UNK = '6b1bdbf9af61112ed80abe09', UNG = ['Chemical - Part 2', 'Pharmacist'], kys = t => S.mode === 's' && UNG.includes(t.n) ? [...(t.keys || []), [UNK]] : t.keys || [];
const UNT = { 'Chemical - Part 2': [['Dikkat: sezonda 220 numaralı odaya iki anahtar gerekiyor. Önce UN Door blocker key ile kapıdaki demiri çıkar, sonra Dorm room 220 key ile aç', 'In Season 2, room 220 needs two keys. Take the metal bar off with the UN Door blocker key, then open the door with the Dorm room 220 key'], ['UN Door blocker key’i Skier 2. seviyede Gold skull ring ve Chainlet’e takaslıyor. 40 kullanımlık; Pharmacist için aldığın burada da geçer', 'Skier trades the UN Door blocker key at level 2 for a Gold skull ring and a Chainlet. It has 40 uses, so the one you got for Pharmacist works here too'], ['Dorm room 220 key’i Therapist 2. seviyede Arseniy buckwheat, Aquapeps ve 5 Pile of meds’e takaslıyor', 'Therapist trades the Dorm room 220 key at level 2 for Arseniy buckwheat, Aquapeps and 5 Piles of meds'], ['Odaya girince UNTAR raid sonuna kadar düşman oluyor; 25–100 saniye içinde ekip gelebiliyor. İkisini alıp hemen çık', 'Entering the room makes UNTAR hostile for the rest of the raid, and a squad can arrive within 25–100 seconds. Grab both things and leave']],
  Pharmacist: [['Dikkat: sezonda 114 numaralı odaya iki anahtar gerekiyor. Önce UN Door blocker key ile kapıdaki demiri çıkar, sonra Dorm room 114 key ile aç', 'In Season 2, room 114 needs two keys. Take the metal bar off with the UN Door blocker key, then open the door with the Dorm room 114 key'], ['UN Door blocker key’i Skier 2. seviyede Gold skull ring ve Chainlet’e takaslıyor. 40 kullanımlık; sonra Chemical - Part 2 için de lazım, sakla', 'Skier trades the UN Door blocker key at level 2 for a Gold skull ring and a Chainlet. It has 40 uses; keep it, Chemical - Part 2 needs it too'], ['Odaya girince UNTAR düşman oluyor ve ekip gelebiliyor; işini çabuk bitir', 'Entering the room makes UNTAR hostile and a squad can come; be quick']] };
const KPN = { 'A Difficult Choice': ['fails', 'The Huntsman Path - Sadist'], 'A Healthy Alternative': ['closes', 'One Less Loose End'], 'Battery Change': 0, 'Between Two Fires': ['closes', 'Decisions, Decisions or Surprise Gift'], 'Big Customer': ['closes', 'Chemical - Part 4 or Out of Curiosity'], 'Chemical - Part 4': ['closes', 'Out of Curiosity or Big Customer'], 'Cut Down to the Root': ['closes', 'Preserve a Valuable Piece'], 'Decisions, Decisions': ['closes', 'Between Two Fires or Surprise Gift'], 'Order From Outside': ['fails', 'Battery Change'], 'Out of Curiosity': ['closes', 'Chemical - Part 4 or Big Customer'], 'Preserve a Valuable Piece': ['closes', 'Cut Down to the Root'], 'Simple Side Job': ['fails', 'Protect the Sky'], 'Surprise Gift': ['closes', 'Between Two Fires or Decisions, Decisions'], 'The Huntsman Path - Sadist': ['fails', 'A Difficult Choice'] }, KPO = { 'Battery Change': 'Finishing this first makes Lightkeeper’s Order From Outside fail', 'Protect the Sky': 'Finishing this first makes Lightkeeper’s Simple Side Job fail', 'Make Amends': 'Killing Zryachiy closes this task' };
const uyari = t => [...(S.mode === 's' && UNT[t.n] || []).map(u => u[IN ? 1 : 0]), ...(!GD && IN ? KPO[t.n] ? [KPO[t.n]] : KPN[t.n] ? [`This task ${KPN[t.n][0]} once you finish ${KPN[t.n][1]}`] : [] : gAd(guideOf(t)).filter(s => UYK.test(s) && !/UN Door blocker|UN askerleri|UN soldiers/.test(s)).map(s => s.replace(/^(Dikkat|Careful): /, '').replace(/^./, c => IN ? c.toUpperCase() : c.toLocaleUpperCase('tr'))))];
const uyariHtml = t => { const U = uyari(t), K = kys(t); return U.length || K.length ? `<div class="uyr">${K.length ? `<p><b>${IN ? (K.length > 1 ? 'Keys you need' : 'Key you need') : 'Gereken anahtar'}:</b> ${K.map(k => `<span class="tag h">${k.map(i => esc(iname(i))).join(IN ? ' or ' : ' ya da ')}</span>`).join(' ')}</p>` : ''}${U.length ? `<ul>${U.map(u => `<li>${esc(u.replace(/^Dikkat: /, '').replace(/^./, c => IN ? c : c.toLocaleUpperCase('tr')))}.</li>`).join('')}</ul>` : ''}</div>` : ''; };
const guideOf = t => { if (!GD || !t.w) return null; try { return GD[decodeURIComponent(t.w.split('/wiki/')[1] || '').replace(/_/g, ' ')] || null; } catch (e) { return null; } };
const nextObj = t => { const st = me(); return t.o.find(o => !st.obj[o.id] && !o.op) || null; };
const afterOf = t => tasks().filter(x => (x.q || []).some(([id, s]) => id === t.id && /complete/.test(s)));
const autoSteps = t => { const y = new Set(t.o.map(o => o.y)), S1 = [], fir = t.o.some(o => o.f);
  if (y.has('findItem') || y.has('giveItem')) S1.push(fir ? 'Eşyaları raidde kendin bul (FIR); bit pazarından alınan kabul edilmez' : 'Eşyaları topla; satın aldıkların da olur', 'Topladıklarını ' + D.traders[t.t] + ' ekranında, görev sayfasından teslim et');
  if (y.has('shoot')) S1.push('Aşağıdaki hedefte yazan silah, harita ve mesafe şartına uyarak öldür; şarta uymayanlar sayılmaz');
  if (y.has('extract')) S1.push('Çıkış “Survived” sayılmalı: en az 200 XP topla ya da raidde 7 dakika kal');
  if (y.has('traderLevel')) S1.push('O tüccarla alışveriş yapıp görevlerini bitirerek sadakat seviyesini yükselt');
  if (y.has('skill')) S1.push('Yeteneği raidlerde kullandıkça yükselir; hedefteki seviyeye ulaş');
  return S1; };
const gAd = g => g ? (IN ? g[2] || [] : g[0]) : [], UYK = /^(Dikkat|Hata var|Not|Careful|Bug|Note):/;
const guideHtml = t => { const g = guideOf(t), own = gAd(g).length > 0, S1 = own ? gAd(g) : autoSteps(t), W0 = S1.filter(s => UYK.test(s)), L = S1.filter(s => !W0.includes(s)), W = [], nx = afterOf(t), url = /^https:\/\//.test(t.w || '') ? t.w : '';
  return `${S1.length || W.length ? `<div class="gd"><h4>Ne yapman gerekiyor</h4>${W.map(s => `<p class="hot">${esc(s)}.</p>`).join('')}${L.length ? `<ol>${L.map(s => `<li>${esc(s)}.</li>`).join('')}</ol>` : ''}${g && g[1] && url ? `<p><a href="${esc(url)}#Guide">Yerin fotoğrafları (${g[1]}) wiki’de</a></p>` : ''}${IN && url && g && g[0].length && !own ? `<p><a href="${esc(url)}#Guide">Adım adım anlatım wiki’de</a></p>` : ''}${own ? `<p class="mut">Kaynak: <a href="${esc(url)}">Escape from Tarkov Wiki</a> ${IN ? 'authors' : 'yazarları'}, <a href="https://www.fandom.com/licensing">CC BY-NC-SA</a>. ${IN ? 'Summarized in our own words. Small details can differ in the season.' : 'Türkçe özetlendi. Sezonda küçük farklar olabilir.'}</p>` : ''}</div>` : ''}${nx.length ? `<p><b>Bundan sonra:</b> ${nx.slice(0, 6).map(x => `<button class="lk" data-a="gt" data-k="${x.id}">${esc(x.n)}</button>`).join(', ')}</p>` : ''}`; };
const taskHtml = t => {
  const st = me(), dn = !!st.done[t.id], op = ui.open[t.id], pre = (t.q || []).filter(([id, s]) => /complete/.test(s) && !st.done[id] && tById(id)).map(([id]) => tById(id));
  const who = TEAM().filter(f => f.st.pin[t.id] && !f.st.done[t.id]).map(f => f.n);
  return `<div class="t${dn ? ' done' : ''}"><div class="th"><input type="checkbox" data-a="done" data-k="${t.id}"${dn ? ' checked' : ''} aria-label="${esc(t.n)} bitti"><div><button class="lk" data-a="open" data-k="${t.id}" aria-expanded="${!!op}">${esc(t.n)}</button><div class="src"><span>${esc(D.traders[t.t])}</span>${mapsOf(t).length ? `<span>${mapsOf(t).slice(0, 3).map(m => esc(MN[m])).join(', ')}${mapsOf(t).length > 3 ? ' +' + (mapsOf(t).length - 3) : ''}</span>` : ''}<span>Sv ${t.l || 1}</span>${!dn ? (t.tl || []).filter(([a, b, c]) => b === 'level' && (st.tr[a] || 1) < c).map(([a, , c]) => `<span class="hot">${esc(D.traders[a])} sadakat ${c}</span>`).join('') : ''}${t.k ? '<span class="tag">Kappa</span>' : ''}${t.g && !dn ? '<span class="tag">sırayla açılır</span>' : ''}${t.lk ? '<span class="tag">Lightkeeper</span>' : ''}${t.f ? `<span class="tag">${esc(t.f)}</span>` : ''}${who.length ? `<span class="ok">${who.map(esc).join(', ')} de yapıyor</span>` : ''}${!dn && pre.length ? `<span class="hot">${IN ? "First:" : "Önce:"} ${pre.map(p => esc(p.n)).join(', ')}</span>` : ''}</div>${!op && !dn && st.pin[t.id] && nextObj(t) ? `<p class="nx"><b>Sıradaki:</b> ${esc(od(nextObj(t)))}</p>` : ''}</div><button class="star" data-a="pin" data-k="${t.id}" aria-pressed="${!!st.pin[t.id]}" aria-label="Görevlerime ekle">${st.pin[t.id] ? '★' : '☆'}</button></div>${op ? `<div class="tb">${guideHtml(t)}<h4>Hedefler</h4><ul>${t.o.map(o => objHtml(t, o)).join('')}</ul>${kys(t).length ? `<p><b>Anahtar:</b> ${kys(t).map(k => k.map(i => esc(iname(i))).join(' ya da ')).join(', ')}</p>` : ''}${(t.tl || []).length ? `<p class="mut">Tüccar şartı: ${t.tl.map(([a, b, c]) => `${esc(D.traders[a])} ${b === 'level' ? 'sadakat' : 'itibar'} ${c}`).join(', ')}</p>` : ''}${t.g ? '<p class="mut">Sırayla açılır: bu görevin gelmesi için o tüccarda önce başka görevler bitirmen gerekebilir.</p>' : ''}<p class="mut">Ödül: ${[t.x ? nf(t.x) + ' XP' : '', ...(t.rs || []).map(([a, b]) => `${esc(D.traders[a])} ${b > 0 ? '+' : ''}${b}`), ...(t.rw || []).map(([i, c]) => MONEY[i] ? nf(c) + ' ' + MONEY[i] : `${esc(iname(i))} ×${nf(c)}`)].filter(Boolean).join(', ')}</p>${/^https:\/\//.test(t.w || '') ? `<p><a href="${esc(t.w)}">Wiki sayfası (İngilizce)</a></p>` : ''}</div>` : ''}</div>`;
};
const gFil = st => { const q = ui.q.toLocaleLowerCase('tr'), f = ui.ts === 'mine' && q ? (t => !st.done[t.id]) : { now: t => avail(t, st) && !t.g, mine: t => st.pin[t.id] && !st.done[t.id], all: t => !st.done[t.id], kap: t => t.k, new: t => t.s, done: t => st.done[t.id] }[ui.ts] || (() => true);
  return tasks().filter(t => f(t) && (!ui.mp || mapsOf(t).includes(ui.mp)) && (!q || (t.n + ' ' + (t.tr || '') + ' ' + t.o.map(o => o.d + ' ' + (o.e || '') + ' ' + (o.i ? iname(o.i.join('|')) : '')).join(' ')).toLocaleLowerCase('tr').includes(q))); };
const gDetay = t => {
  const st = me(), dn = !!st.done[t.id], L = t.o.map(o => ({ o, d: dn || !!st.obj[o.id] })), left = L.filter(x => !x.d), now = left.find(x => !x.o.op) || left[0], rest = left.filter(x => x !== now), li = x => objHtml(t, x.o), pre = (t.q || []).filter(([id, s]) => /complete/.test(s) && !st.done[id] && tById(id)).map(([id]) => tById(id)), who = TEAM().filter(f => f.st.pin[t.id] && !f.st.done[t.id]).map(f => f.n), g = guideHtml(t), ma = mapsOf(t), pin = !!st.pin[t.id];
  const mapB = o => { const z = (o.z || []).find(z => MAPS[z[0]] && (MAPS[z[0]].svg || ((MAPS[z[0]].ph || {}).H || (MAPS[z[0]].ph || {}).fl))); return z ? `<button class="btn" data-a="show" data-k="${t.id}" data-m="${z[0]}">Haritada göster</button>` : ''; };
  return `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h2>${esc(t.n)}</h2>${dn ? '' : `<button class="btn" data-a="pin" data-k="${t.id}" aria-pressed="${pin}">${pin ? '★ Görevlerimde' : '☆ Görevlerime ekle'}</button>`}</div>${(t.q || []).length || afterOf(t).length ? `<p style="margin:2px 0 6px"><button class="lk" data-a="agg" data-k="${t.id}">${eL('Ağaçta göster', 'Show in task tree')}</button></p>` : ''}
  <div class="src" style="margin:4px 0 14px"><span>${esc(D.traders[t.t])}</span>${ma.length ? `<span>${ma.slice(0, 4).map(m => esc(MN[m])).join(', ')}${ma.length > 4 ? ' +' + (ma.length - 4) : ''}</span>` : ''}<span>Sv ${t.l || 1}</span>${t.k ? '<span class="tag">Kappa</span>' : ''}${who.length ? `<span class="ok">${who.map(esc).join(', ')} de yapıyor</span>` : ''}</div>${!dn && pre.length ? `<p class="hot" style="margin-bottom:10px">${IN ? "First:" : "Önce:"} ${pre.map(p => `<button class="lk" data-a="gt" data-k="${p.id}">${esc(p.n)}</button>`).join(', ')}</p>` : ''}
  ${dn ? '' : uyariHtml(t)}${dn ? '<p class="ok" style="font-size:18px;margin-bottom:10px">Bu görev bitti.</p>' : now ? `<div class="band now"><span class="mut">Şimdi yap</span><ul class="sl one">${li(now).replace(/<button.*?<\/button>/g, '')}</ul><div class="row">${left.length > 1 ? `<button class="btn p" data-a="gobj" data-k="${now.o.id}">Bu hedef bitti</button>` : ''}${mapB(now.o)}<button class="btn${left.length > 1 ? '' : ' p'}" data-a="gbit" data-k="${t.id}">Görevi bitir</button></div></div>` : ''}
  ${fold('Kalan hedefler', rest.length, rest.map(li).join(''))}${g ? `<details class="ms"${ui.gr ? ' open' : ''}><summary data-a="gr"><b>Nasıl yapılır</b></summary><div class="tb" style="padding-left:4px">${g}</div></details>` : ''}
  <details class="ms"><summary><b>Ödül ve şartlar</b></summary><div class="tb" style="padding-left:4px">${kys(t).length ? `<p><b>Anahtar:</b> ${kys(t).map(k => k.map(i => esc(iname(i))).join(' ya da ')).join(', ')}</p>` : ''}${(t.tl || []).length ? `<p>Tüccar şartı: ${t.tl.map(([a, b, c]) => `${esc(D.traders[a])} ${b === 'level' ? 'sadakat' : 'itibar'} ${c}`).join(', ')}</p>` : ''}<p>Ödül: ${[t.x ? nf(t.x) + ' XP' : '', ...(t.rs || []).map(([a, b]) => `${esc(D.traders[a])} ${b > 0 ? '+' : ''}${b}`), ...(t.rw || []).map(([i, c]) => MONEY[i] ? nf(c) + ' ' + MONEY[i] : `${esc(iname(i))} ×${nf(c)}`)].filter(Boolean).join(', ')}</p>${/^https:\/\//.test(t.w || '') ? `<p><a href="${esc(t.w)}">Wiki sayfası (İngilizce)</a></p>` : ''}</div></details>${fold('Bitenler', dn ? 0 : L.length - left.length, L.filter(x => x.d).map(li).join(''))}${dn ? `<button class="btn" style="margin-top:12px" data-a="gac" data-k="${t.id}">Bitmedi olarak işaretle</button>` : ''}`;
};
const taskList = () => {
  const ag = ui.ts === 'agac' || ui.ts === 'kap', fm = $('#fmp'); if (fm) fm.hidden = ag; const td = $('#trds'); if (td) td.closest('details').hidden = ui.ts === 'kap'; if (fm) $('#q').hidden = ui.ts === 'kap'; if (ag) { agCizim(); return; }
  const st = me(), F = gFil(st), T = {}; F.forEach(t => { T[t.t] = (T[t.t] || 0) + 1; }); if (ui.tr && !T[ui.tr]) ui.tr = '';
  const L = F.filter(t => !ui.tr || t.t === ui.tr), G = {}; L.forEach(t => { const m = mapsOf(t); (G[m.length === 1 ? m[0] : m.length ? '+' : ''] ??= []).push(t); });
  const say = {}; tasks().forEach(t => { const x = say[t.t] ||= [0, 0]; x[1]++; if (st.done[t.id]) x[0]++; });
  const K = Object.keys(G).sort((a, b) => (a === '+' || a === '') - (b === '+' || b === '') || G[b].length - G[a].length), sira = K.flatMap(k => G[k].sort((a, b) => !!st.pin[b.id] - !!st.pin[a.id] || (a.g || 0) - (b.g || 0) || (a.l || 1) - (b.l || 1) || a.n.localeCompare(b.n)));
  const sel = sira.find(t => t.id === ui.gs) || sira[0], old = $('.gl'), y = old ? old.scrollTop : 0; ui.gk = ui.ts;
  const O = [...document.querySelectorAll('.gd2 details')].filter(d => d.open).map(d => d.querySelector('b').textContent), same = $('.gd2') && $('.gd2').dataset.t === (sel || {}).id;
  const NX = ui.ts === 'mine' && !ui.q ? (ui.nx || []).map(tById).filter(t => t && tasks().includes(t) && !st.done[t.id] && !st.pin[t.id] && avail(t, st)).slice(0, 5) : [];
  $('#tl').innerHTML = `<div class="hl tc"><button data-a="gtr" data-k="" aria-pressed="${!ui.tr}"><span>Hepsi</span><i style="--p:0%"></i><small>${F.length}</small></button>${Object.keys(T).sort((a, b) => T[b] - T[a]).map(k => `<button data-a="gtr" data-k="${k}" aria-pressed="${ui.tr === k}"><span>${esc(D.traders[k])}</span><i style="--p:${Math.round(say[k][0] / say[k][1] * 100)}%" title="${say[k][0]}/${say[k][1]}"></i><small>${T[k]}</small></button>`).join('')}</div>
  ${sira.length ? `<div class="gv"><div class="gl" tabindex="0" aria-label="Görev listesi">${NX.length ? `<h4>Sıradaki olabilir</h4>${NX.map(t => `<button data-a="gsec" data-k="${t.id}"><span>${esc(t.n)}</span><small>☆</small></button>`).join('')}` : ''}${K.map(k => `<h4>${k === '+' ? 'Birden çok harita' : k ? esc(MN[k]) : 'Haritasız'} <span class="cnt">${G[k].length}</span></h4>${G[k].map(t => { const n = t.o.filter(o => !o.op).length, d = t.o.filter(o => !o.op && st.obj[o.id]).length; return `<button data-a="gsec" data-k="${t.id}" aria-pressed="${sel && sel.id === t.id}"><span>${st.pin[t.id] && ui.ts !== 'mine' ? '★ ' : ''}${esc(t.n)}</span><small>${st.done[t.id] ? '✓' : d ? `${d}/${n}` : esc(D.traders[t.t])}</small></button>`; }).join('')}`).join('')}</div><section class="gd2" data-t="${sel.id}">${gDetay(sel)}</section></div>`
    : ui.ts === 'mine' && !ui.q ? `<div class="band" style="max-width:720px"><h2>Önce elindeki görevleri ekle</h2><p style="margin:8px 0 12px">${RA ? 'Oyun sekmesindeki “Geçmiş görevlerimi aktar” düğmesi hepsini tek seferde ekler. İstersen listeden elle de ekleyebilirsin.' : 'Oyunda görev ekranını aç. Oradaki görevleri burada arayıp ☆ işaretine bas.'}</p><button class="btn p" data-a="ts" data-k="all">Tüm görevleri göster</button></div>` : '<p style="padding:20px 0">Bu filtrede görev yok.</p>'}`;
  const nl = $('.gl'); if (nl) nl.scrollTop = y; if (same) document.querySelectorAll('.gd2 details').forEach(d => { if (O.includes(d.querySelector('b').textContent)) d.open = true; });
};
function vTasks() {
  const tr = [...new Set(tasks().map(t => t.t))], mp = D.maps.filter(m => m.k !== 'night-factory');
  $('#main').innerHTML = `<div class="bar">${seg('ts', [['mine', 'Görevlerim ★'], ['now', 'Seviyeme uygun'], ['all', 'Bitmeyenler'], ['agac', eL('Görev ağacı', 'Task tree')], ['kap', 'Kappa'], ...(S.mode === 's' ? [['new', 'Sezona özel']] : []), ['done', 'Bitenler']], ui.ts)}</div><div class="bar"><input type="search" id="q" placeholder="Görev, hedef ya da eşya ara" aria-label="Görev ara" value="${esc(ui.q)}"><select id="fmp" aria-label="Harita"><option value="">Tüm haritalar</option>${mp.map(m => opt(m.k, m.n, ui.mp)).join('')}</select></div><div id="tl"></div><details class="ms" style="margin-top:20px"${ui.trd ? ' open' : ''}><summary id="trds"><b>Tüccar sadakat seviyelerim</b></summary><div class="row" style="margin-top:8px">${tr.filter(k => tasks().some(t => (t.tl || []).some(x => x[0] === k && x[1] === 'level'))).map(k => `<label class="row">${esc(D.traders[k])} <select data-a="ll" data-k="${k}">${[1, 2, 3, 4].map(n => opt(n, n, me().tr[k] || 1)).join('')}</select></label>`).join('')}</div></details>`;
  taskList();
}
const setDone = (id, on) => {
  const st = me(); mark(); let n = 0;
  const rec = x => { const t = tById(x); if (!t || st.done[x]) return; st.done[x] = 1; delete st.pin[x]; n++; (t.q || []).forEach(([p, s]) => { if (/complete/.test(s) && !/failed/.test(s)) rec(p); }); };
  if (on) { rec(id); const t = tById(id); if (t) ui.nx = [...new Set([...afterOf(t).map(x => x.id), ...(ui.nx || [])])].slice(0, 20); saveUi(); } else delete st.done[id];
  save(); toast(on ? (n > 1 ? eL(`Görev ve önündeki ${n - 1} görev bitti sayıldı`, `Task finished, along with ${n - 1} before it`) : eL('Görev bitti', 'Task finished')) : 'Görev yeniden açıldı', true);
};

/* ---------- malzemeler ---------- */
let ILK = null, ILH = false;
const itemList = () => {
  const st = me(), N = needs(st, ui.is, ui.ic), q = ui.iq.toLocaleLowerCase('tr'), fr = TEAM().map(f => [f, needs(f.st, ui.is, ui.ic)]);
  const keys = new Set([...Object.keys(N), ...fr.flatMap(([, n]) => Object.keys(n))]);
  const have = k => st.have[k] || 0;
  let L = [...keys].map(k => ({ k, n: N[k] ? N[k].n : 0, fir: N[k] ? N[k].fir : 0, src: N[k] ? N[k].src : [], key: N[k] && N[k].key && MK && (MK.items[MI[k.split('|')[0]]] || [])[12] === 'keys', fr: fr.map(([f, n]) => [f.n, n[k] ? n[k].n - (f.st.have[k] || 0) : 0]).filter(x => x[1] > 0) }));
  if (q) L = L.filter(r => (iname(r.k) + ' ' + r.k.split('|').map(i => D.items[i] ? D.items[i][0] + ' ' + D.items[i][2] : '').join(' ')).toLocaleLowerCase('tr').includes(q));
  if (ui.is === 'k' && MK) L = L.filter(r => r.key);
  const HP = L;
  if (ui.im) L = L.filter(r => have(r.k) < r.n || r.fr.length);
  L.sort((a, b) => (have(a.k) >= a.n) - (have(b.k) >= b.n) || (b.n + b.fr.length * 2) - (a.n + a.fr.length * 2) || iname(a.k).localeCompare(iname(b.k), 'tr'));
  if (ILH && ILK) L = ILK.map(k => HP.find(r => r.k === k)).filter(Boolean); ILH = false; ILK = L.map(r => r.k);
  $('#il').innerHTML = `<p class="mut">${L.length} çeşit eşya</p>` + (L.slice(0, ui.lim).map(r => { const h = have(r.k), en = !IN && !r.k.includes('|') && D.items[r.k] && D.items[r.k][1] ? D.items[r.k][0] : ''; return `<div class="it${r.n && h >= r.n && !r.fr.length ? ' full' : ''}">${icon(r.k)}<div><h3>${esc(iname(r.k))}${r.k.includes('|') ? ' <span class="tag">herhangi biri</span>' : ''} ${r.fir ? `<span class="tag h">FIR ${nf(r.fir)}</span>` : ''}${r.key ? '<span class="tag">anahtar</span>' : ''}</h3>${en ? `<div class="mut">${esc(en)}</div>` : ''}<div class="src">${r.src.map(s => s.key || !s.i ? `<span>${esc(s.t)}${s.key ? '' : ` ×${nf(s.c)}`}</span>` : `<button class="ayr" data-a="ayir" data-k="${r.k}" data-m="${s.i}" aria-pressed="${s.y}">${esc(s.t)} ×${nf(s.c)}</button>`).join('')}${r.fr.map(([n, c]) => `<span class="ok">${esc(n)} ${nf(c)} arıyor</span>`).join('')}</div>${MK && MI[r.k] != null ? `<button class="lk" data-a="src" data-k="${r.k}" aria-expanded="${!!ui.open['i' + r.k]}">Nereden bulurum?</button>${ui.open['i' + r.k] ? whereHtml(r.k) : ''}` : ''}</div><div class="st"><button data-a="less" data-k="${esc(r.k)}" aria-label="Azalt">−</button><b${r.n && h >= r.n ? ' class="ok"' : ''}>${r.n ? `${nf(h)}/${nf(r.n)}` : '✓'}</b><button data-a="more" data-k="${esc(r.k)}" aria-label="Artır">+</button></div></div>`; }).join('') || '<p style="padding:20px 0">Eksik eşya yok.</p>') + (L.length > ui.lim ? '<button class="btn" data-a="morei">Devamını göster</button>' : '');
};
function vItems() {
  $('#main').innerHTML = `<div id="stp">${stHtml() + colHtml()}</div><div class="bar"><input type="search" id="iq" placeholder="Eşya ara (Türkçe ya da İngilizce)" aria-label="Eşya ara" value="${esc(ui.iq)}">${seg('is', [['', 'Hepsi'], ['h', 'Hideout'], ['q', 'Görev'], ['k', 'Anahtarlar'], ['s', 'Hikâye']], ui.is)}</div><div class="bar">${seg('ic', [['next', 'Şimdi gerekenler'], ['all', 'Baştan sona hepsi']], ui.ic)}<label class="row"><input type="checkbox" id="im"${ui.im ? ' checked' : ''}> Yalnız eksikler</label></div><p class="mut">“Şimdi gerekenler”: her hideout bölgesinin bir sonraki seviyesi ve ★ ile eklediğin görevler. Hiç görev eklemediysen seviyene uygun olanlar sayılır. FIR, raidde bulunmuş olması gereken adettir. Anahtarlar tekrar kullanıldığı için bir adet sayılır. Sonların eşyaları, Ana görevler sekmesinde o sonun ilk adımını işaretleyince eklenir. Prestij görevi New Beginning listeye katılmaz.</p><div id="il"></div>`;
  itemList();
}

/* ---------- hideout ---------- */
function vHide() {
  const st = me(), dur = s => s ? (s >= 3600 ? Math.round(s / 3600) + ' saat' : Math.round(s / 60) + ' dk') : 'anında';
  const L = D.hideout.map(h => ({ h, a: lvl(st, h), m: missing(st, h) })), can = r => r.m && !r.m.items.length && !r.m.st.length;
  const F = L.filter(r => ui.hf === 'can' ? can(r) : ui.hf === 'next' ? r.m : true).sort((a, b) => can(b) - can(a) || (a.m ? a.m.st.length : 99) - (b.m ? b.m.st.length : 99) || (a.m ? a.m.items.length : 0) - (b.m ? b.m.items.length : 0));
  $('#main').innerHTML = `<div class="bar">${seg('hf', [['next', 'Bitmeyenler'], ['can', 'Şimdi kurulabilir'], ['all', 'Hepsi']], ui.hf)}</div>${hoHtml()}<details class="ms" style="margin-bottom:12px"${ui.hz ? ' open' : ''}><summary data-a="hz"><b>Hızlı giriş: hideout’umu elle gir</b></summary><p class="mut" style="margin:4px 0 8px">Oyundaki seviyeye bas. 0 kurulmamış demek.</p><div class="hz">${D.hideout.map(h => `<div><span>${esc(h.n)}</span><div>${[0, ...h.l.map((_, i) => i + 1)].map(n => `<button data-a="hset" data-k="${h.k}|${n}" aria-pressed="${lvl(st, h) === n}">${n}</button>`).join('')}</div></div>`).join('')}</div></details><p class="mut" style="margin-bottom:14px">“Seviye atla” gereken malzemeyi deponundan düşer. Zaten kurduklarını ▲ ile, malzeme düşmeden işaretle.</p><div class="grid">${F.map(r => { const l = r.h.l[r.a]; return `<section class="card${can(r) ? ' can' : ''}"><div class="row" style="justify-content:space-between"><div><h3>${esc(r.h.n)}</h3>${r.h.en === r.h.n ? "" : `<span class="mut">${esc(r.h.en)}</span>`}</div><div class="st"><button data-a="hd" data-k="${r.h.k}" aria-label="Seviye düşür"${r.a ? '' : ' disabled'}>▼</button><b>${r.a}/${r.h.l.length}</b><button data-a="hu" data-k="${r.h.k}" aria-label="Kurulu olarak artır"${l ? '' : ' disabled'}>▲</button></div></div><div class="lvls" aria-hidden="true">${r.h.l.map((_, i) => `<i${i < r.a ? ' class="on"' : ''}></i>`).join('')}</div>${l ? `${l.s.length || l.r.length || l.k.length ? `<div class="src">${l.s.map(([id, n]) => `<span class="${lvl(st, STN[id]) >= n ? 'ok' : 'hot'}">${esc(STN[id].n)} ${n}</span>`).join('')}${l.r.map(([t, n]) => `<span>${esc(D.traders[t])} sadakat ${n}</span>`).join('')}${l.k.map(([k, n]) => `<span>${esc(SK[k] || k)} ${n}</span>`).join('')}</div>` : ''}${l.i.map(([id, c, f]) => MONEY[id] ? `<div class="mini"><span class="ic pr" aria-hidden="true" style="background-position:${Object.keys(MONEY).indexOf(id) * 50}% 0"></span><span>Nakit</span><b>${nf(c)} ${MONEY[id]}</b></div>` : `<div class="mini">${icon(id)}<span>${esc(iname(id))}${f ? ' <span class="tag h">FIR</span>' : ''}</span>${(() => { const y = `h:${r.h.k}:${r.a}`, on = rsv(st, id, y); return `<button class="ayr${on || (st.have[id] || 0) >= c ? ' ok' : ''}" data-a="ayir" data-k="${id}" data-m="${y}" aria-pressed="${on}" title="Topladım">${on ? nf(c) : nf(Math.min(st.have[id] || 0, c))}/${nf(c)}</button>`; })()}</div>`).join('')}<div class="row" style="margin-top:auto;justify-content:space-between"><span class="mut">Süre: ${dur(l.t)}</span><button class="btn${can(r) ? ' p' : ''}" data-a="up" data-k="${r.h.k}"${can(r) ? '' : ' disabled'}>Seviye atla</button></div>` : '<p class="ok">Tamamlandı</p>'}</section>`; }).join('') || '<p>Şu an kurulabilecek bölge yok. Malzemeler sekmesinden eksiklerine bak.</p>'}</div>`;
}

/* ---------- ana görevler ---------- */
const OPT = s => /^[?~]/.test(s);
const mapLk = k => k ? ` <button class="lk sm" data-a="smap" data-k="${k}">${esc(MN[k] || '')}</button>` : '';
const stepLi = (id, s, st) => `<li><label><input type="checkbox" data-a="story" data-k="${id}"${st.story[id] ? ' checked' : ''}><span>${esc(s[0].replace(/^[?~]/, ''))}${OPT(s[0]) ? ` <span class="tag">${s[0][0] === '?' ? 'yoluna göre' : 'isteğe bağlı'}</span>` : ''}${mapLk(s[1])}</span></label></li>`;
const fold = (t, n, h) => n ? `<details class="ms"><summary><b>${t}</b> <span class="cnt">${n}</span></summary><ul class="sl">${h}</ul></details>` : '';
const HS = () => ({ ana: ['Ana hikâye', STORY.filter(c => c.main)], yan: ['Yan hikâyeler', STORY.filter(c => !c.main)], son: ['Dört son', [...STORY2.ends, STORY2.fin]], delil: ['Deliller', [STORY2.maj, STORY2.min]] });
const chN = (c, st) => c.steps.filter((_, i) => st.story[c.k + i]).length;
function vStory() {
  const st = me(), G = HS(), g = G[ui.hg] ? ui.hg : 'ana', L = G[g][1], c = L.find(x => x.k === (ui.hc || {})[g]) || L.find(x => chN(x, st) < x.steps.length) || L[0];
  const all = c.steps.map((s, i) => ({ s, id: c.k + i, d: !!st.story[c.k + i] })), left = all.filter(x => !x.d), dn = all.filter(x => x.d), li = x => stepLi(x.id, x.s, st), X = (STORY2.ek[c.k] || []).map((s, i) => ({ s, id: c.k + '-x' + i })), B = !dn.length && STORY2.bas[c.k];
  let body;
  if (g === 'delil') { const M2 = {}; left.forEach(x => (M2[x.s[1] || ''] ??= []).push(x)); body = Object.entries(M2).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => fold(k ? esc(MN[k]) : 'Haritada değil', v.length, v.map(x => stepLi(x.id, [x.s[0]], st)).join(''))).join(''); }
  else { const now = left.find(x => !OPT(x.s[0])) || left[0], rest = left.filter(x => x !== now); body = (B ? `<h3>Nereden başlar${B.length > 1 ? ' (biri yeter)' : ''}</h3><ul class="pl">${B.map(b => `<li>${esc(b[0])}${mapLk(b[1])}</li>`).join('')}</ul>` : '') + (now ? `<div class="band now"><span class="mut">Şimdi yap</span><p>${esc(now.s[0].replace(/^[?~]/, ''))}${mapLk(now.s[1])}</p><button class="btn p" data-a="hbit" data-k="${now.id}">Bitti</button></div>` : '<p class="ok" style="font-size:18px">Bu bölüm bitti.</p>') + fold('Sonraki adımlar', rest.length, rest.map(li).join('')); }
  $('#main').innerHTML = `<div class="hk"><div class="bar">${seg('hg', Object.entries(G).map(([k, v]) => [k, v[0]]), g)}</div><div class="hl">${L.map(x => { const n = chN(x, st), f = n === x.steps.length; return `<button data-a="hc" data-k="${x.k}" aria-pressed="${x === c}"><span>${esc(x.n)}</span><i style="--p:${Math.round(n / x.steps.length * 100)}%"></i><small class="${f ? 'ok' : ''}">${f ? '✓' : `${n}/${x.steps.length}`}</small></button>`; }).join('')}</div>
  <section><h2>${esc(c.n)}</h2><p class="mut" style="margin:4px 0 14px">${esc(c.about)}${g === 'son' ? ' ' + esc(c.start) : ''}</p>${body}${fold('İsteğe bağlı ve hazırlık', X.length, X.map(li).join(''))}${fold('Bitenler', dn.length, dn.map(li).join(''))}</section>
  <p class="mut src2">Kaynak: <a href="https://escapefromtarkov.fandom.com/wiki/Story_chapters">Escape from Tarkov Wiki</a> yazarları, <a href="https://www.fandom.com/licensing">CC BY-NC-SA</a>.</p></div>`;
}
// Raid ekranı: seçili haritadaki hikâye işleri
const mapStory = k => {
  const st = me(), kk = k === 'night-factory' ? 'factory' : k, L = [], on = c => c.steps.some((_, i) => st.story[c.k + i]), add = (c, s, id, ty) => { if (s[1] === kk && !st.story[id]) L.push([c.n, s[0].replace(/^[?~]/, ''), id, ty]); };
  STORY.filter(c => !c.main && !on(c)).forEach(c => (STORY2.bas[c.k] || []).forEach(b => { if (b[1] === kk) L.push([c.n, b[0], '', 'başlangıç']); }));
  STORY.filter(c => c.main || on(c)).forEach(c => { c.steps.forEach((s, i) => add(c, s, c.k + i, OPT(s[0]) ? 'yoluna göre' : '')); (STORY2.ek[c.k] || []).forEach((s, i) => add(c, s, c.k + '-x' + i, 'isteğe bağlı')); });
  STORY2.ends.filter(on).concat(STORY2.fin).forEach(c => c.steps.forEach((s, i) => add(c, s, c.k + i, '')));
  [STORY2.maj, STORY2.min].forEach((c, n) => c.steps.forEach((s, i) => { const j = s[0].indexOf(': '); add({ n: s[0].slice(0, j) }, [s[0].slice(j + 2), s[1]], c.k + i, n ? 'küçük delil' : 'büyük delil'); }));
  return L.length ? `<details class="ms"${ui.ms2 ? ' open' : ''}><summary data-a="ms2"><b>Hikâye ve deliller</b> <span class="cnt">${L.length}</span></summary><ul class="pl" style="list-style:none;padding:0">${L.map(([n, t, id, ty]) => `<li style="margin:8px 0">${id ? `<label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-a="mstory" data-k="${id}"><span>` : '<span>'}<b>${esc(n)}</b>${ty ? ` <span class="tag">${ty}</span>` : ''}<br>${esc(t)}</span>${id ? '</label>' : ''}</li>`).join('')}</ul></details>` : '';
};
function vSeason() {
  const st = S.m.s, bal = D.perks.reduce((a, p) => a + (S.perks.includes(p[3]) ? p[2] : 0), 0), blocked = p => !S.perks.includes(p[3]) && D.perks.some(o => S.perks.includes(o[3]) && ((o[4] || []).includes(p[3]) || (p[4] || []).includes(o[3])));
  const col = pos => D.perks.filter(p => pos ? p[2] < 0 : p[2] > 0).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])).map(p => { const x = blocked(p); return `<label class="perk${x ? ' x' : ''}"><input type="checkbox" data-a="perk" data-k="${p[3]}"${S.perks.includes(p[3]) ? ' checked' : ''}${x ? ' disabled' : ''}><span><b>${esc(p[0])}</b><br><span class="mut">${esc(IN ? p[1] : PERK_TR[p[0]] || p[1])}${x ? ' (seçtiğin bir özellikle çakışıyor)' : ''}</span></span><b class="n ${p[2] > 0 ? 'ok' : 'hot'}">${p[2] > 0 ? '+' : '−'}${Math.abs(p[2])}</b></label>`; }).join('');
  $('#main').innerHTML = `<div class="two"><section><h2>UNTAR Control görevleri</h2><p class="mut" style="margin-bottom:8px">Yalnız Sezon karakterinde. Sıra ve ödüller topluluk rehberlerinden; Vanguard sonrası henüz netleşmedi.</p>${UNTAR.map((u, i) => `<div class="t"><label class="th"><input type="checkbox" data-a="un" data-k="${i}"${st.un[i] ? ' checked' : ''}><div><h3>${u[0]} <span class="mut">${u[1]}</span></h3><p>${u[2]}</p><p class="mut">Ödül: ${u[3]}</p></div></label></div>`).join('')}</section><section class="band" style="align-self:start"><h2>Bu sezon ne değişti</h2>${RULES.map(r => `<div style="margin-top:12px"><h3>${r[0]}</h3><p>${r[1]}</p></div>`).join('')}<p style="margin-top:14px">26 Aralık 2026 – 30 Haziran 2027. Yalnız Sezon karakteri sıfırlanır.</p></section></div>
  <h2 style="margin-top:32px">Özellik hesaplayıcı</h2><div class="bal row"><b style="font-size:24px" class="${bal >= 0 ? 'ok' : 'hot'}">Bakiye ${bal > 0 ? '+' : bal < 0 ? '−' : ''}${Math.abs(bal)}</b><span>${bal >= 0 ? 'Karakter kurulabilir.' : `${-bal} puanlık olumsuz özellik daha seç.`}</span>${S.perks.length ? '<button class="btn" data-a="perk0">Temizle</button>' : ''}</div><div class="two"><div><h3>Olumlu (puan harcar)</h3>${col(true)}</div><div><h3>Olumsuz (puan kazandırır)</h3>${col(false)}</div></div>`;
}

/* ---------- takım ---------- */
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
const enc = s => { let r = ''; for (let i = 0; i < s.length; i += 6000) r += b64part(s.slice(i, i + 6000)); return r; };
const b64part = s => { const u = new TextEncoder().encode(s); return b64raw(u) + '.'; };
const b64raw = u => { let x = ''; for (const c of u) x += String.fromCharCode(c); return btoa(x); };
const dec = s => s.split('.').filter(Boolean).map(un64).join('');
const payload = mode => { const st = S.m[mode], h = {}; for (const [k, v] of Object.entries(st.have)) if (v > 0) h[hash(k)] = v; for (const [k, y] of Object.entries(st.ay || {})) for (const i in y) if (rsvAc(st, i)) h[hash(k)] = (h[hash(k)] || 0) + y[i][0]; return { n: S.name.trim() || 'Arkadaş', m: mode, l: st.lv, h: st.hid, i: h, r: st.tr, p: Object.keys(st.pin).map(hash).join(' '), d: Object.keys(st.done).map(hash).join(' ') }; };
const teamCode = () => 'RAID1-' + enc(JSON.stringify(payload(S.mode)));
const fromPayload = (o, at) => {
  if (!o || !MODE[o.m]) throw 0;
  const st = blank(); st.lv = Math.max(1, Math.min(79, +o.l || 1)); for (const k of Object.keys(o.r || {})) if (D.traders[k]) st.tr[k] = Math.min(4, +o.r[k] || 1); for (const h of D.hideout) st.hid[h.k] = Math.max(0, +(o.h || {})[h.k] || 0);
  for (const [k, v] of Object.entries(o.i || {})) if (H2I[k]) st.have[H2I[k]] = +v || 0;
  for (const k of String(o.d || '').split(' ')) if (H2T[k]) st.done[H2T[k]] = 1;
  for (const k of String(o.p || '').split(' ')) if (H2T[k]) st.pin[H2T[k]] = 1;
  return { n: String(o.n).slice(0, 24), mode: o.m, st, at: +at || Date.now() };
};
const importCode = raw => {
  const s = raw.replace(/\s+/g, '');
  if (s.startsWith('YEDEK1-')) { const o = JSON.parse(dec(s.slice(7))); mark(); if (!adopt(o)) throw 0; save(); return 'Yedek yüklendi'; }
  if (!s.startsWith('RAID1-')) throw 0;
  const f = fromPayload(JSON.parse(dec(s.slice(6))), Date.now());
  mark(); S.team = S.team.filter(x => !(x.n === f.n && x.mode === f.mode)); S.team.push(f); save(); return `${f.n} takıma eklendi`;
};
function vTeam() {
  $('#main').innerHTML = `<div class="two"><section>${esHtml()}<h2 style="margin-top:${esHtml() ? 28 : 0}px">${esHtml() ? 'Bağlantı ya da kod ekle' : 'Takım kodunu paylaş'}</h2>${esHtml() ? '' : `<p style="margin:8px 0 12px">Adını yaz, kodu kopyala, Discord’dan gönder. Arkadaşın yapıştırınca senin eksiklerin onun Malzemeler ve Raid ekranında görünür. İlerledikçe yeni kod gönder; eskisinin yerine geçer.</p><div class="bar"><input id="nm" placeholder="Oyundaki adın" aria-label="Oyundaki adın" maxlength="24" value="${esc(S.name)}"><button class="btn p" data-a="copyt">${MODE[S.mode]} kodumu kopyala</button></div>`}<div id="out"></div>${esHtml() ? '' : '<h2 style="margin:26px 0 8px">Kod ekle</h2>'}<textarea id="code" placeholder="${esHtml() ? 'Takım bağlantısını ya da yedek kodunu buraya yapıştır' : 'Arkadaşının kodunu ya da yedek kodunu buraya yapıştır'}" aria-label="Kod"></textarea><div class="bar" style="margin-top:8px"><button class="btn p" data-a="imp">Ekle</button><span id="imperr" class="hot" role="alert"></span></div></section><section><h2>Takımım</h2>${esHtml() ? '' : `<p class="${liveState === 'açık' ? 'ok' : 'mut'}" style="margin:6px 0">${liveState === 'açık' ? 'Canlı takım açık: ilerlemen arkadaşlarına kendiliğinden gidiyor.' : liveState === 'hazır' ? 'Canlı takım için soldaki kutuya oyundaki adını yaz.' : liveState === 'izin yok' ? 'Canlı takım için sayfa sahibinin seni Paylaş menüsünden Düzenleyici yapması gerekiyor. O zamana kadar takım kodu kullan.' : 'Arkadaşlarınla takım kodunu paylaş: kodunu kopyalayıp gönder, onlarınkini buraya ekle.'}</p>`}${LV.map(f => `<div class="t"><h3>${esc(f.n)} <span class="tag">${MODE[f.mode]}</span> <span class="tag">canlı</span></h3><p class="mut">Sv ${f.st.lv}, ${Object.keys(f.st.done).length} görev bitti, ${Object.keys(f.st.pin).length} görev elinde. Son: ${new Date(f.at).toLocaleString(LOC, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</p></div>`).join('')}${S.team.map((f, i) => { const n = needs(f.st, '', 'next'), e = Object.entries(n).filter(([k, r]) => r.n > (f.st.have[k] || 0)); return `<div class="t"><div class="th"><div><h3>${esc(f.n)} <span class="tag">${MODE[f.mode]}</span></h3><p class="mut">Sv ${f.st.lv}, ${Object.keys(f.st.done).length} görev bitti, ${new Date(f.at).toLocaleDateString(LOC)} tarihli kod</p>${f.mode === S.mode ? `<p>Şu an arıyor: ${e.sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([k, r]) => `${esc(iname(k))} ×${nf(r.n - (f.st.have[k] || 0))}`).join(', ') || 'eksiği yok'}</p>` : ''}</div><button class="btn" data-a="rm" data-k="${i}">Çıkar</button></div></div>`; }).join('') || (LV.length ? '' : '<p style="margin-top:8px">Henüz kimse yok. İlk kodu ekleyince burada görünür.</p>')}<div class="band" style="margin-top:24px"><h2>Yedek</h2><p style="margin:8px 0">${cloudOk ? 'İlerlemen Claude hesabına da kaydediliyor.' : 'İlerlemen bu tarayıcıda saklanıyor.'} Başka cihaza taşımak için yedek kodu kopyala ve orada “Kod ekle”ye yapıştır.</p><div class="row"><button class="btn" data-a="copyb">Yedek kodunu kopyala</button><button class="btn" data-a="reset">${MODE[S.mode]} ilerlemesini sıfırla</button></div></div><div id="inst"></div></section></div>`;
  installUi();
}
const copy = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); toast(ok); } catch (e) { $('#out').innerHTML = '<p>Kopyalanamadı. Kodu buradan seçip kopyala:</p><textarea readonly id="codeout" aria-label="Kodun"></textarea>'; $('#codeout').value = txt; $('#codeout').select(); } };
let desk = null;
let CHG = [];
const chgUi = () => { const el = $('#chg'); if (!el) return; el.innerHTML = `<h2>Oyunda neler değişti</h2><p class="mut">Oyun verisi tarihi: ${esc(D.t || '2026-12-31')}. Her gün kendiliğinden denetlenir.</p>${CHG.length ? CHG.slice(0, 10).map(c => `<h3 style="margin-top:10px">${esc(c.t)}</h3><ul>${c.l.slice(0, 25).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${c.l.length > 25 ? `<p class="mut">+${c.l.length - 25}</p>` : ''}`).join('') : '<p>Henüz bir değişiklik yok. Mermi, görev, boss ya da hideout değişince burada yazar.</p>'}`; };
const RA = window.raidApp || null;
const updUi = async msg => { const el = $('#upd'); if (!RA || !el) return; const s = await RA.durum(); el.innerHTML = `<h2>Güncelleme</h2><p style="margin:6px 0;font-size:22px;font-weight:700">Sürüm ${esc(s.surum)}</p><p class="mut">${s.kaynak ? 'Yeni sürüm çıkınca kendiliğinden iner. İlerlemen silinmez.' : 'Sana gönderilen .raid dosyasını seç, program birkaç saniyede yenilenir. İlerlemen silinmez.'}</p><div class="row" style="margin-top:10px"><button class="btn p" data-a="upf">Güncelleme dosyası seç</button>${s.kaynak ? '<button class="btn" data-a="upc">Şimdi denetle</button>' : ''}</div>${msg ? `<p role="status" style="margin-top:8px">${esc(msg)}</p>` : ''}`; };
const installUi = async () => { try { const s = desk && desk.install && await desk.install.state(); const el = $('#inst'); if (el && s === 'available') el.innerHTML = '<div style="margin-top:18px"><button class="btn p" data-a="inst">Masaüstü uygulaması olarak kur</button></div>'; } catch (e) {} };

/* ---------- harita ---------- */
const PT = [['q', 'Görev', '#c93a12', 'visit'], ['pmc', 'PMC çıkışı', '#1a7a47', 'out'], ['scav', 'Scav çıkışı', '#666c73', 'out'], ['un', 'UN bölgeleri', '#1c69ab', 'un'], ['pw', 'Elektrik şalteri', '#8a5a00', 'pw'], ['tr', 'Geçiş', '#7b3fc4', 'tr'], ['boss', 'Boss', '#111', 'boss'], ['key', 'Kilitli oda', '#94700a', 'key'], ['sp', 'PMC doğuş', '#1c69ab', 'sp']];
const rot = (r, x, z) => r === 180 ? [-x, z] : r === 90 ? [-z, -x] : r === 270 ? [z, x] : [x, -z];
const M = { k: null, w: 0, h: 0, s: 1, x: 0, y: 0, min: 1, pts: [] };
const proj = (m, x, z) => { const a = rot(m.r, ...m.bd[0]), b = rot(m.r, ...m.bd[1]); return [(rot(m.r, x, z)[0] - Math.min(a[0], b[0])) / Math.abs(a[0] - b[0]), (rot(m.r, x, z)[1] - Math.min(a[1], b[1])) / Math.abs(a[1] - b[1])]; };
const pinN = () => Object.keys(me().pin).filter(k => tById(k) && !me().done[k]).length;
const mineOnly = () => ui.rs ? ui.rs === 'mine' : pinN() > 0;
const mapTasks = k => { const kk = k === 'night-factory' ? 'factory' : k, st = me(); return tasks().filter(t => ((!mineOnly() && avail(t, st) && !t.g) || (st.pin[t.id] && !st.done[t.id])) && mapsOf(t).includes(kk)).sort((a, b) => !!st.pin[b.id] - !!st.pin[a.id] || (a.g || 0) - (b.g || 0) || mapsOf(a).length - mapsOf(b).length); };
const XB = [['un', 'UN kontrolünde'], ['gps', 'GPS gerekir'], ['pw', 'Elektrik gerekir'], ['eur', 'Euro gerekir'], ['fl', 'Yeşil fişek'], ['solo', 'Yalnız solo'], ['nb', 'Sırt çantası yok'], ['sk', 'Yetenek ister'], ['late', 'Geç açılır'], ['rr', 'Red Rebel ister'], ['note', 'Gizli not ister']];
const xStyle = id => D.xi[id] && !D.xi[id][3] ? `background-image:url(xicons.webp);background-size:${Object.keys(D.xi).length * 100}% 100%;background-position:${D.xi[id][0] * 100 / (Object.keys(D.xi).length - 1)}% 0` : '';
const xn = id => D.xi[id] ? (IN ? D.xi[id][1] : D.xi[id][2] || D.xi[id][1]) : '';
const EURO = '569668774bdc2da2298b4568';
// Moda göre bir haritanın çıkışları: ad, simge, şart rozetleri, açıklama satırları
const exits = m => m.e.map(([n, f, x, z, id, it]) => {
  const d = EX[id] || {}, S2 = S.mode === 's', isUN = /_UN$/.test(id);
  if (S2 ? d.un2 : (isUN || d.yeni)) return null;
  const c = { ...(d.a || {}), ...(S2 ? d.s || {} : {}) }, T = [], G = [], ph = [], add = (k, t) => { G.push(k); T.push(t); };
  if (c.un) { add('un', 'UN kontrolünde: UN düşmanıysan kapalı.'); ph.push('6b1ee1fec5f32a044908fe95'); }
  if (c.gps) { add('gps', 'GPS navigatörü takılı olmalı (Ragman satıyor).'); ph.push('6b0c1d4a64f2b83e5e03d3f8'); }
  if (c.pw) add('pw', `Önce elektriği aç: ${c.pw}.`);
  if (c.key) ph.push(c.key);
  if (it) { if (it[0] === EURO) { add('eur', `${nf(it[1])} € öde.`); ph.push(EURO); } else { add('note', `Gereken: ${xn(it[0])}.`); ph.push(it[0]); } }
  if (c.eu) { add('eur', 'Euro öde; miktarı oyunda yazar.'); ph.push(EURO); }
  if (c.fl) { add('fl', 'Bölgede yeşil sinyal fişeği at.'); ph.push('6217726288ed9f0845317459'); }
  if (c.solo) add('solo', 'Yalnız solo oyuncuya açık.');
  if (c.nb) add('nb', 'Sırt çantasıyla çıkılmaz.');
  if (c.sk) add('sk', `${c.sk[0]} yeteneği ${c.sk[1]}. seviye olmalı.`);
  if (c.late) add('late', `Geç açılır: ${c.late}.`);
  if (c.rr) { add('rr', 'Red Rebel ve paracord gerekir, zırh giyilmez.'); ph.push('5c0126f40db834002a125382', '5c12688486f77426843c7d32'); }
  if (d.car && !S2) T.push('Araçlı çıkış, ücretlidir.');
  if (d.coop) T.push(S2 ? 'Ortak çıkış sezonda kapalı.' : 'Bir PMC ve bir Scav birlikte çıkmalı.');
  if (d.not) T.push(d.not); if (c.q) T.push(`Kesin değil: ${c.q}.`);
  return { n: S2 ? n : d.r || n, f, x, z, G, T, ph, neu: S2 && d.yeni, off: S2 && d.coop, g: c.un && !d.car ? 'un' : d.car ? 'car' : c.fl ? 'flare' : d.coop ? 'coop' : d.train ? 'train' : d.boat ? 'boat' : d.heli ? 'heli' : it && it[0] !== EURO ? 'note' : 'out', un: !!c.un };
}).filter(Boolean);
const points = m => {
  const P = [], on = ui.on, st = me(), kk = m.k === 'night-factory' ? 'factory' : m.k, seen = {};
  if (on.sp) m.sp.forEach(p => P.push({ c: 'sp', g: 'sp', x: p[0], z: p[1], t: 'PMC doğuş bölgesi' }));
  if (on.key) m.lk.forEach(l => P.push({ c: 'key', g: 'key', x: l[1], z: l[2], t: iname(l[0]), s: 'Bu anahtarla açılan kapı ya da kasa' }));
  if (on.un && S.mode === 's') (m.un || []).forEach(u => { const t = UNT[u[0]] || ['UN askerleri', '']; P.push({ c: 'un', g: 'un', x: u[3], z: u[4], t: t[0], s: `${t[1]} Bölge: ${u[1]}${u[2] < 1 ? `. İhtimal %${Math.round(u[2] * 100)}` : ''}`, rad: u[0] !== 'QRF' && u[0] !== 'Sniper' ? Math.max(14, Math.min(60, u[5])) : 0, hard: u[0] === 'Security' || u[0] === 'Sealed' }); });
  if (on.pw) (m.sw || []).filter(s => SWT[s[0]]).forEach(s => P.push({ c: 'pw', g: 'pw', x: s[1], z: s[2], t: s[0], s: SWT[s[0]] }));
  exits(m).forEach(e => { const sc = e.f === 'scav'; if (e.off || !(sc ? on.scav : on.pmc)) return; P.push({ c: 'ex ' + (e.un ? 'exun' : e.f), g: e.g, x: e.x, z: e.z, t: e.n, bd: e.G.filter(k => k !== 'un'), s: { pmc: 'PMC çıkışı', scav: 'Scav çıkışı', shared: 'Ortak çıkış' }[e.f] + (e.neu ? ', bu sezon yeni' : ''), ls: e.T, xp: e.ph }); });
  if (on.tr) m.t.forEach(e => P.push({ c: 'tr', g: 'tr', x: e[1], z: e[2], t: e[0], s: 'Haritalar arası geçiş' }));
  if (on.boss) m.b.forEach(b => { b[2].forEach(z => { const id = z[1] + ',' + z[2]; if (seen[id]) { seen[id].t += ', ' + b[0]; return; } P.push(seen[id] = { c: 'boss', g: 'boss', x: z[1], z: z[2], t: b[0], s: `Bölge: ${z[0]}. Çıkma ihtimali %${Math.round(b[1] * 100)}` }); }); });
  if (on.q) for (const t of ui.sel ? [tById(ui.sel)].filter(Boolean) : mapTasks(m.k)) for (const o of t.o) if (!st.obj[o.id]) for (const z of o.z || []) if (z[0] === kk) { const ty = OT[o.y] || OT.visit; P.push({ c: 'q', g: ty[0], a: ty[1], ph: o.qi != null ? qStyle(o.qi) : o.i ? phStyle(o.i.join('|')) : '', it: o.qi != null ? qName(o.qi) : o.i ? iname(o.i.join('|')) : '', x: z[1], z: z[2], f: z[3], t: t.n, s: od(o), q: t.id }); }
  if (m.fd) P.forEach(q => { q.f ??= m.fd[q.x + '|' + q.z]; });
  return P;
};
// Loot katmanları (yalnız 2D ve oyun haritası): [grup, ad, renk, simge, kutu türleri]
let LT = null;
const LG = [['gun', 'Silah ve mühimmat', '#8a4b12', 'M3 9h13l2-2h3v4h-5l-2 3h-4l-2 5H5l2-5H3z', ['weapon-box', 'wooden-ammo-box', 'grenade-box']], ['safe', 'Kasa ve para', '#7a6a00', 'M4 4h16v16H4zM12 9a3 3 0 1 0 .01 0M12 9V7', ['safe', 'bank-safe', 'cash-register', 'bank-cash-register']], ['med', 'Tıbbi', '#a61b2b', 'M4 7h16v13H4zM9 7V4h6v3M12 10v7M8.500 13.500h7', ['medbag', 'medcase', 'medical-supply-crate']], ['tech', 'Teknik', '#0d6b74', 'M4 5h16v11H4zM9 20h6M12 16v4', ['pc-block', 'toolbox', 'technical-supply-crate']], ['cache', 'Gizli zula', '#3d6b1f', 'M4 12c0-4 16-4 16 0v7H4zM4 15h16M10 13h4', ['buried-barrel-cache', 'ground-cache', 'shturmans-stash']], ['bag', 'Çanta ve ceset', '#5a5f68', 'M5 9h14v11H5zM9 9V5h6v4', ['duffle-bag', 'jacket', 'plastic-suitcase', 'dead-scav', 'pmc-body', 'civilian-body', 'scav-body', 'lab-technician-body']], ['box', 'Çekmece ve sandık', '#6b5236', 'M4 5h16v14H4zM4 12h16M11 8.500h2M11 15.500h2', ['drawer', 'wooden-crate', 'ration-supply-crate']], ['loose', 'Değerli yer lootu', '#7a1fa0', 'M7 4h10l4 5-9 11L3 9zM3 9h18', []], ['scv', 'Scav doğuş', '#55606b', 'M12 5a3.500 3.500 0 1 0 .01 0M5 20c0-5 3-7 7-7s7 2 7 7', []], ['snp', 'Nişancı Scav', '#b8330f', 'M12 4v4M12 16v4M4 12h4M16 12h4M12 12h.01', []], ['haz', 'Mayın ve nişancı bölgesi', '#c02020', 'M12 3 2 20h20zM12 9v5M12 17h.01', []], ['gunst', 'Sabit silah', '#444', 'M3 10h12v4H3zM15 12h6M8 14l-3 6M10 14l3 6', []], ['btr', 'BTR durağı', '#1c69ab', 'M3 9h15l3 4v4H3zM7 17v2M17 17v2', []]];
const LTR = { 'weapon-box': 'Silah kutusu', 'wooden-ammo-box': 'Mühimmat sandığı', 'grenade-box': 'El bombası kutusu', safe: 'Kasa', 'bank-safe': 'Banka kasası', 'cash-register': 'Yazar kasa', 'bank-cash-register': 'Banka yazar kasası', medbag: 'İlk yardım çantası', medcase: 'Sağlık kutusu', 'medical-supply-crate': 'Tıbbi malzeme sandığı', 'pc-block': 'PC kasası', toolbox: 'Alet kutusu', 'technical-supply-crate': 'Teknik malzeme sandığı', 'buried-barrel-cache': 'Gömülü varil zulası', 'ground-cache': 'Toprak altı zula', 'shturmans-stash': 'Shturman’ın zulası', 'duffle-bag': 'Spor çantası', jacket: 'Ceket', 'plastic-suitcase': 'Plastik bavul', 'dead-scav': 'Ölü Scav', 'pmc-body': 'PMC cesedi', 'civilian-body': 'Sivil cesedi', 'scav-body': 'Scav cesedi', 'lab-technician-body': 'Laborant cesedi', drawer: 'Çekmece', 'wooden-crate': 'Tahta sandık', 'ration-supply-crate': 'Erzak sandığı' };
const lgl = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${LG[i][3]}"/></svg>`;
const LK = () => isPh(MAPS[ui.map]) ? 'lg' : 'lt';
const lootPts = m => {
  const L = LT && LT.m[m.k], on = ui[LK()], P = []; if (!L || ui.d3) return P;
  const gi = {}; LG.forEach((g, i) => g[4].forEach(t => { gi[t] = i; })); const fl = i => LT.f[i] || undefined;
  (L.c || []).forEach(([t, x, z, f]) => { const i = gi[LT.t[t]] ?? 6; if (on[LG[i][0]]) P.push({ i, x, z, f: fl(f), n: LTR[LT.t[t]] || LT.t[t] }); });
  if (on.loose) (L.l || []).forEach(([x, z, f, it]) => P.push({ i: 7, x, z, f: fl(f), n: 'Değerli yer lootu', it }));
  if (on.scv) (L.v || []).forEach(([x, z, f]) => P.push({ i: 8, x, z, f: fl(f), n: 'Scav doğuş noktası' }));
  if (on.snp) (L.n || []).forEach(([x, z, f]) => P.push({ i: 9, x, z, f: fl(f), n: 'Nişancı Scav' }));
  if (on.gunst) (L.w || []).forEach(([t, x, z, f]) => P.push({ i: 11, x, z, f: fl(f), n: t ? 'AGS-30 bombaatar' : 'Utyos ağır makineli' }));
  if (on.btr) (L.b || []).forEach(([x, z, f]) => P.push({ i: 12, x, z, f: fl(f), n: 'BTR durağı' }));
  return P;
};
let T3 = null;
// Yakınlaşınca görünen bölgenin tam çözünürlüklü parçalarını yükler
const tiles = m => {
  if (!isPh(m) || !PH(m).t || M.w * M.s * Math.min(devicePixelRatio, 2) < PH(m).bw * 1.05) return;
  const st = $('.stage'), b = $('.mapbox'), T = PH(m).t, k = M.w * M.s / PH(m).w;
  for (let y = 0; y * T < PH(m).h; y++) for (let x = 0; x * T < PH(m).w; x++) {
    const id = `t${x}-${y}`, L = M.x + x * T * k, U = M.y + y * T * k, w = Math.min(T, PH(m).w - x * T), h = Math.min(T, PH(m).h - y * T);
    if (L > b.clientWidth || U > b.clientHeight || L + w * k < 0 || U + h * k < 0 || st.querySelector('.' + id)) continue;
    const im = new Image(); im.className = id; im.alt = ''; im.draggable = false; im.style.cssText = `position:absolute;left:${x * T / PH(m).w * 100}%;top:${y * T / PH(m).h * 100}%;width:${w / PH(m).w * 100}%;height:${h / PH(m).h * 100}%`; im.src = `photo/${PH(m).s}-${x}-${y}.webp`; st.append(im);
  }
};
const PH = m => ui.dt && m.px && m.px[ui.dt - 1] || m.ph;
const hasPos = m => !!(PH(m) && (PH(m).H || PH(m).fl));
// Kat etiketi: işaretin hangi katta olduğu; kısa hâli işaretin köşesinde
const flS = f => !f || f === 'Zemin kat' ? '' : (/^Kat (-?\d+)/.exec(f) || /(\d)\. kat/.exec(f) || [0, '▼'])[1];
const lyOf = (m, f) => f === 'Zemin kat' || f === 'Otopark katı' || (m.k === 'the-lab' && f === '1. kat') ? '' : ((m.ly || []).find(l => l[2] === f) || [])[1];
const isPh = m => ui.vw === 'game' && !!m.ph;
// Oyun haritasında metre -> resim konumu (düzlem dönüşümü)
const phAt = (m, x, z) => { const h = PH(m).H, c = PH(m).c, a = x / 500, b = z / 500, w = h[6] * a + h[7] * b + h[8]; return [((h[0] * a + h[1] * b + h[2]) / w * 1000 - c[0]) / (c[2] - c[0]), ((h[3] * a + h[4] * b + h[5]) / w * 1000 - c[1]) / (c[3] - c[1])]; };
const loc = (m, x, z, f) => { if (!isPh(m)) return proj(m, x, z); if (PH(m).H) return phAt(m, x, z); const L = PH(m).fl; if (!L) return [-9, -9]; const b = L[f] || L['Zemin kat'], q = proj(m, x, z); return [b[0] + q[0] * b[2], b[1] + q[1] * b[3]]; };
const draw = () => {
  const m = MAPS[ui.map], st = $('.stage'), pins = $('.pins'); if (!st || !(m.svg || m.ph)) return;
  const W = M.w * M.s, Hh = M.h * M.s, bw = pins.clientWidth, bh = pins.clientHeight;
  if (ui.d3 && !T3) { pins.innerHTML = ''; return; }
  if (!ui.d3) st.style.transform = `translate(${M.x}px,${M.y}px) scale(${M.s})`;
  pins.style.transform = ''; M.px = M.x; M.py = M.y; const pay = ui.d3 ? 30 : 420, gor = s => s[0] > -pay && s[0] < bw + pay && s[1] > -pay && s[1] < bh + pay, kx = ui.d3 ? 0 : M.x, ky = ui.d3 ? 0 : M.y;
  const at = (x, z, f) => { const q = loc(m, x, z, f); if (q[0] < -.03 || q[0] > 1.03 || q[1] < -.03 || q[1] > 1.03) return null; const s = ui.d3 ? T3.project(...q) : [M.x + q[0] * W, M.y + q[1] * Hh]; return s && (!ui.d3 || gor(s)) ? s : null; };
  const near = ui.d3 ? T3.near() : M.s > M.min * 1.5, G = [];
  tiles(m);
  M.pts.forEach((q, i) => { const s = at(q.x, q.z, q.f); if (!s) return; const g = q.c === 'q' && G.find(o => o.q.c === 'q' && o.q.f === q.f && Math.hypot(o.s[0] - s[0], o.s[1] - s[1]) < 19); g ? g.m.push(i) : G.push({ q, i, s, m: [i] }); });
  for (let k = 0; k < 4; k++) for (let i = 0; i < G.length; i++) for (let j = 0; j < i; j++) { const a = G[i], b = G[j]; if (/^(sp|key)$/.test(a.q.c) || /^(sp|key)$/.test(b.q.c)) continue; let dx = a.s[0] - b.s[0], dy = a.s[1] - b.s[1], d = Math.hypot(dx, dy); if (d >= 27) continue; if (d < 1) { dx = 1; dy = 0; d = 1; } const m = (27 - d) / 2; a.s = [a.s[0] + dx / d * m, a.s[1] + dy / d * m]; b.s = [b.s[0] - dx / d * m, b.s[1] - dy / d * m]; }
  const dimF = q => !!ui.ly && !isPh(m) && !ui.d3 && (q.f ? lyOf(m, q.f) !== ui.ly : true);
  M.grp = {}; G.forEach(o => { M.grp[o.i] = o.m; });
  // loot: ekranda üst üste binenler tür türüne birleşir
  M.lo ??= lootPts(m); M.no = gNo(); const H0 = {}, lo = []; const lcur = ui.ly || '', cz = M.s > (M.min || M.s) * 2 ? 18 : 30;
  M.lo.forEach((q, i) => { const s = at(q.x, q.z, q.f); if (!s) return; const k = q.i + '|' + (q.f || '') + '|' + Math.round((s[0] - kx) / cz) + '|' + Math.round((s[1] - ky) / cz); if (H0[k]) { H0[k].m.push(i); return; } lo.push(H0[k] = { q, s, m: [i] }); });
  M.lgr = lo.map(o => o.m);
  const loH = lo.map((o, i) => !gor(o.s) ? '' : `<button class="lo${!isPh(m) && o.q.f && lyOf(m, o.q.f) !== lcur ? ' dim' : ''}${M.lc === i ? ' sel' : ''}" data-a="lpt" data-k="${i}" style="left:${o.s[0].toFixed(0)}px;top:${o.s[1].toFixed(0)}px;background:${LG[o.q.i][2]}" title="${esc(o.q.n)}" aria-label="${esc(o.q.n)}">${lgl(o.q.i)}${o.m.length > 1 ? `<b>${o.m.length}</b>` : ''}</button>`).join('');
  const nm = !isPh(m) && !ui.d3;
  const raw = (x, z) => { const q = loc(m, x, z); return ui.d3 ? T3.project(...q) : [M.x + q[0] * W, M.y + q[1] * Hh]; };
  const zones = M.pts.filter(q => q.rad).map(q => { const L = []; for (let i = 0; i < 20; i++) { const s = raw(q.x + Math.cos(i * Math.PI / 10) * q.rad, q.z + Math.sin(i * Math.PI / 10) * q.rad); if (!s) return ''; L.push(s[0].toFixed(0) + ',' + s[1].toFixed(0)); } return `<polygon points="${L.join(' ')}"${q.hard ? ' class="hard"' : ''}/>`; }).join('') + (ui[LK()].haz && LT && LT.m[m.k] && !ui.d3 && (!isPh(m) || PH(m).H) ? (LT.m[m.k].h || []).filter(h => h[1].length > 2).map(h => `<polygon class="hz${h[0]}" points="${h[1].map(a => raw(a[0], a[1])).map(s => s[0].toFixed(0) + ',' + s[1].toFixed(0)).join(' ')}"/>`).join('') : '');
  const yer = typeof OY !== 'undefined' && OY.me && !(isPh(m) && !hasPos(m)) ? at(OY.me.x, OY.me.z) : null;
  pins.innerHTML = (isPh(m) && !hasPos(m) ? '' : konPin(at, m.k)) + (yer ? `<span class="ben" title="Yerin" style="left:${yer[0].toFixed(0)}px;top:${yer[1].toFixed(0)}px"></span>` : '') + loH + (zones && !(isPh(m) && !hasPos(m)) ? `<svg class="zones" aria-hidden="true">${zones}</svg>` : '') + (near && !isPh(m) ? (m.lb || []).map(l => { const s = at(l[1], l[2]); return s ? `<span class="lbl" style="left:${s[0]}px;top:${s[1]}px">${esc(l[0])}</span>` : ''; }).join('') : '') + G.filter(o => gor(o.s)).map(({ q, i, s, m }) => { const nq = new Set(m.map(j => M.pts[j].q + M.pts[j].s)).size; const nos = q.c === 'q' ? [...new Set(m.map(j => (M.no || {})[M.pts[j].q]).filter(Boolean))].sort((x, y) => x - y) : []; return `<button class="pin ${q.c}${q.ph ? ' ph' : ''}${m.includes(M.cur) ? ' sel' : ''}${dimF(q) ? ' dim' : ''}" data-a="pt" data-k="${i}" style="left:${s[0].toFixed(1)}px;top:${s[1].toFixed(1)}px" title="${esc(q.t + (q.f ? ', ' + q.f : ''))}" aria-label="${esc((q.a ? q.a + ': ' : '') + q.t + (q.f ? ', ' + q.f : ''))}">${q.ph ? `<i style="${q.ph}"></i><em>${gl(q.g)}</em>` : gl(q.g)}${(q.bd || []).slice(0, near ? 3 : 1).map((k, j) => `<u style="--j:${j}">${gl(k === 'fl' ? 'flare' : k)}</u>`).join('')}${nos.length ? `<b class="no">${nos.slice(0, 2).join('·')}${nos.length > 2 ? '+' : ''}</b>` : nq > 1 ? `<b>${nq}</b>` : ''}${flS(q.f) && !(isPh(MAPS[ui.map]) && PH(MAPS[ui.map]).fl) ? `<s>${flS(q.f)}</s>` : ''}${nm && /^(ex|tr|boss)/.test(q.c) && (near || !/scav/.test(q.c)) ? `<span class="en ${q.c.replace('ex ', '')}">${esc(q.t.replace(' (Flare)', ''))}</span>` : ''}</button>`; }).join('');
};
let raf = 0; const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
const fit = () => { if (ui.d3) { if (T3) T3.home(); return; } const b = $('.mapbox').getBoundingClientRect(); M.min = Math.min(b.width / M.w, b.height / M.h); M.s = isPh(MAPS[ui.map]) && PH(MAPS[ui.map]).H ? Math.min(Math.max(b.width / M.w, b.height / M.h), M.min * 1.7) : M.min; M.x = (b.width - M.w * M.s) / 2; M.y = (b.height - M.h * M.s) / 2; draw(); };
const setFl = id => { const m = MAPS[ui.map]; if (isPh(m) || (ui.ly || '') === id) return; ui.ly = id; const e = $('#ly'); if (e) e.value = id; if ($('.stage').shadowRoot) layers(m); draw(); };
const zoomFl = f => { const m = MAPS[ui.map], b = $('.mapbox'), L = PH(m).fl && PH(m).fl[f]; if (!L) { fit(); return; } const W = b.clientWidth, H = b.clientHeight; M.s = Math.min(W / (L[2] * M.w), H / (L[3] * M.h)) * .98; M.x = W / 2 - (L[0] + L[2] / 2) * M.w * M.s; M.y = H / 2 - (L[1] + L[3] / 2) * M.h * M.s; draw(); };
// Seçilen görevin işaretlerine yaklaşır
const focusQ = () => {
  M.focus = 0; const m = MAPS[ui.map], b = $('.mapbox'); if (!b || ui.d3) return; const fs = [...new Set(M.pts.filter(q => q.c === 'q').map(q => q.f || 'Zemin kat'))]; if (!isPh(m) && fs.length === 1 && lyOf(m, fs[0]) != null) setFl(lyOf(m, fs[0])); const P = M.pts.filter(q => q.c === 'q').map(q => loc(m, q.x, q.z, q.f)).filter(q => q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1); if (!P.length) return;
  const xs = P.map(q => q[0] * M.w), ys = P.map(q => q[1] * M.h), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = b.clientWidth, H = b.clientHeight;
  M.s = Math.max(M.min, Math.min(M.min * 6, W * .7 / Math.max(1, x1 - x0), H * .6 / Math.max(1, y1 - y0))); M.x = W / 2 - (x0 + x1) / 2 * M.s; M.y = H / 2 - (y0 + y1) / 2 * M.s; draw();
};
const zoom = (f, cx, cy) => { if (ui.d3) { if (T3) T3.zoom(f); return; } const b = $('.mapbox').getBoundingClientRect(); cx ??= b.width / 2; cy ??= b.height / 2; const n = Math.max(M.min * .8, Math.min(M.min * 14, M.s * f)), k = n / M.s; M.x = cx - (cx - M.x) * k; M.y = cy - (cy - M.y) * k; M.s = n; redraw(); };
const SVGS = {};
// 2D ve 3D çizimin renklerini oyunun renklerine çeker (kaynak: Shebuka, CC BY-NC-SA 4.0; renkler değiştirildi)
const PAL = { '1f5054': '46512f', '144043': '2c3a20', c6c2c2: '8d8a80', dcd5b6: '8a8270', '4a6b96': '2f4148', '768089': '57585a', '946d3e': '7a6445', '1a2632': '2b2a28', '70777f': '6d6a64', '888': '4b4c4e', c4e3c3: 'a9a58f' };
const paint = t => t.replace(/#([0-9a-f]{6}|888)\b/gi, (a, c) => PAL[c.toLowerCase()] ? '#' + PAL[c.toLowerCase()] : a);
const layers = m => { const root = $('.stage').shadowRoot; for (const id of [m.base, ...(m.ly || []).map(l => l[1])]) { const g = id && root.getElementById(id); if (g) { g.style.display = id === (m.base || 'First_Level') || id === ui.ly ? '' : 'none'; g.style.opacity = ui.ly && ui.ly !== m.base && id === m.base ? .35 : 1; } } if (m.k === 'the-lab') for (const l of m.ly) { const g = root.getElementById(l[1]); if (g) g.style.display = l[1] === (ui.ly || 'First_Level') ? '' : 'none'; } };
const loadMap = async m => {
  if (isPh(m)) { const st = $('.stage'), im = new Image(); M.w = 1000; M.h = 1000 * PH(m).h / PH(m).w; st.style.width = M.w + 'px'; st.style.height = M.h + 'px'; M.pts = points(m); M.lo = null; M.lc = null; M.cur = null; im.alt = `${m.n}, re3mr haritası`; im.draggable = false; im.style.cssText = 'display:block;width:100%;height:100%'; im.onerror = () => { const i = $('.info'); if (i) { i.hidden = false; i.textContent = 'Harita görüntüsü yüklenemedi. 2D görünüme geç.'; } }; im.src = `photo/${PH(m).s}.webp`; st.append(im); fit(); if (M.focus) focusQ(); return; }
  const st = $('.stage'), root = st.attachShadow({ mode: 'open' }), k = m.k;
  const a = rot(m.r, ...m.bd[0]), b = rot(m.r, ...m.bd[1]); M.w = 1000; M.h = 1000 * Math.abs(a[1] - b[1]) / Math.abs(a[0] - b[0]);
  st.style.width = M.w + 'px'; st.style.height = M.h + 'px'; M.pts = points(m); M.lo = null; M.lc = null; M.cur = null; fit();
  try { SVGS[m.svg] ??= await fetch(`maps/${m.svg}.svg`).then(r => { if (!r.ok) throw 0; return r.text(); }).then(paint); } catch (e) { $('.info').hidden = false; $('.info').textContent = 'Harita yüklenemedi. Sayfayı yenile.'; return; }
  if (ui.map !== k || !st.isConnected) return;
  if (ui.d3) {
    const inf = $('.info'); inf.hidden = false; inf.textContent = '3D harita hazırlanıyor…';
    const W = Math.abs(a[0] - b[0]), H = Math.abs(a[1] - b[1]), fl = (m.ly || []).map(l => [l[1], +(/^(\d)/.exec(l[0]) || [])[1]]).filter(l => l[1] > 1);
    try { const t = await Map3D.start($('.mapbox'), SVGS[m.svg], m.base, fl, W, H, () => draw()); if (!t) return; T3 = t; inf.hidden = true; t.draw(); }
    catch (e) { if (!st.isConnected) return; Map3D.stop(); ui.vw = '2d'; saveUi(); vRaid(); toast('3D açılamadı, 2D haritaya dönüldü'); }
    return;
  }
  const doc = new DOMParser().parseFromString(SVGS[m.svg], 'image/svg+xml').documentElement; doc.setAttribute('width', '100%'); doc.setAttribute('height', '100%'); root.append(document.importNode(doc, true)); layers(m); if (M.focus) focusQ();
};
const gNo = () => { const L = mapTasks(ui.map); return Object.fromEntries([...L.filter(t => mapsOf(t).length <= 3), ...L.filter(t => mapsOf(t).length > 3)].map((t, i) => [t.id, i + 1])); };
const planHtml = () => {
  const NO = gNo();
  const m = MAPS[ui.map], st = me(), L = mapTasks(ui.map), kk = ui.map === 'night-factory' ? 'factory' : ui.map, here = L.filter(t => mapsOf(t).length <= 3), any = L.length - here.length;
  const bring = {}, keys = new Set();
  here.forEach(t => { t.o.forEach(o => { if (['plantItem', 'mark', 'useItem'].includes(o.y) && o.i && !st.obj[o.id] && (o.m || []).includes(kk)) { const k = o.i.join('|'); bring[k] = (bring[k] || 0) + (o.c || 1); } }); kys(t).forEach(k => keys.add(k.join('|'))); });
  const fr = TEAM().map(f => [f.n, tasks().filter(t => (Object.keys(f.st.pin).length ? f.st.pin[t.id] && !f.st.done[t.id] : avail(t, f.st) && !t.g) && mapsOf(t).includes(kk) && mapsOf(t).length <= 3).length]).filter(x => x[1]);
  const bo = { ...(((D.boss || BOSS)[S.mode] || {})[m.k] || {}) }, boss = m.b.map(b => { const c = bo[b[0]] ?? b[1]; delete bo[b[0]]; return [b[0], c]; }).filter(b => b[1] > 0); for (const k in bo) boss.push([k, bo[k]]); const X = exits(m).filter(e => !e.off && e.f !== 'scav').sort((a, b) => a.un - b.un || a.G.length - b.G.length); if (X.some(e => e.G.includes('gps'))) bring['@6b0c1d4a64f2b83e5e03d3f8'] = 1; if (S.mode === 's' && (m.un || []).length) bring['@6b1ee1fec5f32a044908fe95'] = 1;
  return `<section><h2>${esc(m.n)}</h2><p class="mut">${m.d} dakika, ${esc(m.p)} oyuncu${m.w ? `, <a href="${esc(m.w)}">wiki</a>` : ''}</p>${fr.length ? `<p class="ok">${fr.map(([n, c]) => `${esc(n)}: burada ${c} görev`).join(', ')}</p>` : ''}</section>
  <section><h3>Görevler</h3><div class="row" style="margin:8px 0">${seg('rs', [['mine', 'Görevlerim ★'], ['all', 'Seviyeme uygun']], mineOnly() ? 'mine' : 'all')}</div>${!pinN() ? '<p class="mut">Oyunda elinde olan görevleri Görevler sekmesinde ☆ ile ekle; harita yalnız onları göstersin.</p>' : ''}${ui.sel ? '<button class="lk" data-a="unsel">Haritada tüm görevleri göster</button>' : ''}<ul class="gp">${here.map(t => { const o = t.o.find(o => !st.obj[o.id] && !o.op && (!(o.m || []).length || o.m.includes(kk))), on = ui.sel === t.id; return `<li${on ? ' class="on"' : ''}><button data-a="sel" data-k="${t.id}" aria-pressed="${on}"><i class="no">${NO[t.id]}</i><span><b>${esc(t.n)}</b>${o && !on ? `<br><small>${esc(od(o))}${o.c > 1 ? ` ×${nf(o.c)}` : ''}</small>` : ''}</span></button>${on ? `<div class="tb" style="padding:4px 0 8px 36px"><ul>${t.o.filter(o => !(o.m || []).length || o.m.includes(kk)).map(o => objHtml(t, o).replace(/<button.*?<\/button>/g, '')).join('')}</ul><div class="row"><button class="btn" data-a="gt" data-k="${t.id}">Ayrıntılar</button><button class="btn" data-a="gbit" data-k="${t.id}">Görevi bitir</button></div></div>` : ''}</li>`; }).join('') || '<li>Bu haritada görevin yok.</li>'}</ul>${any ? `<p class="mut">Ayrıca ${any} görev birçok haritada yapılabilir.</p>` : ''}</section>
  ${Object.keys(bring).length || keys.size ? `<section><h3>Yanına al</h3><ul>${Object.entries(bring).map(([k, c]) => k[0] === '@' ? `<li class="xl">${xStyle(k.slice(1)) ? `<i class="big" style="${xStyle(k.slice(1))}"></i>` : `<span class="dot" style="background:#1c69ab;width:44px;height:44px;padding:9px">${gl('un')}</span>`}<span>${esc(xn(k.slice(1)))} <span class="mut">${k.startsWith('@6b0c') ? 'GPS isteyen çıkışlar için' : 'UN ile sorun yaşamamak için'}</span></span></li>` : `<li>${esc(iname(k))} <b>×${c}</b></li>`).join('')}${[...keys].map(k => `<li>${esc(k.split('|').map(iname).join(' ya da '))} <span class="tag">anahtar</span></li>`).join('')}</ul></section>` : ''}
  ${boss.length ? `<section><h3>Boss ve özel düşmanlar</h3><p>${boss.map(b => `${esc(b[0])} %${Math.round(b[1] * 100)}`).join(', ')}</p></section>` : ''}
  ${mapStory(m.k)}<section><h3>PMC çıkışları</h3>${S.mode === 's' ? '<p class="mut">Sezon şartları <a href="https://x.com/eftnewsNOW">EFT NOW</a> ve oyuncu rehberlerinden. Raid başında oyundaki listeyle karşılaştır.</p>' : ''}<ul>${X.map(e => `<li class="xl"><span class="dot" style="background:${e.un ? '#1c69ab' : '#1a7a47'}">${gl(e.g)}</span><span><b>${esc(e.n)}</b>${e.neu ? ' <span class="tag">yeni</span>' : ''}<br><span class="mut">${e.T.map(esc).join(' ') || 'Şartsız.'}</span></span></li>`).join('') || '<li>Kayıtlı çıkış yok.</li>'}</ul></section>`;
};
const lootUi = () => { const el = $('#lots'); if (!el) return; const m = MAPS[ui.map], L = LT && LT.m[m.k], o = ui[LK()]; if (!L || ui.d3 || (isPh(m) && !hasPos(m))) { el.innerHTML = ''; return; } const c = {}; const gi = {}; LG.forEach(g => g[4].forEach(t => { gi[t] = g[0]; })); (L.c || []).forEach(q => { const k = gi[LT.t[q[0]]]; c[k] = (c[k] || 0) + 1; }); c.loose = (L.l || []).length; c.scv = (L.v || []).length; c.snp = (L.n || []).length; c.haz = (L.h || []).length; c.gunst = (L.w || []).length; c.btr = (L.b || []).length; el.innerHTML = `<div class="row" style="margin-top:12px"><h3>Loot ve ayrıntılar</h3><button class="lk" data-a="loall" data-k="1">Hepsini aç</button><button class="lk" data-a="loall" data-k="0">Hepsini kapat</button></div><div class="row chips">${LG.map((g, i) => c[g[0]] ? `<button class="btn" data-a="lo" data-k="${g[0]}" aria-pressed="${!!o[g[0]]}"><span class="dot" style="background:${g[2]}">${lgl(i)}</span>${g[1]} <span class="cnt">${nf(c[g[0]])}</span></button>` : '').join('')}</div>`; };
const refreshRaid = () => { rustCiz(); $('.plan').innerHTML = planHtml(); M.pts = MAPS[ui.map].svg || MAPS[ui.map].ph ? points(MAPS[ui.map]) : []; M.lo = null; M.lc = null; M.cur = null; const inf = $('.info'); if (inf) inf.hidden = true; draw(); };
function vRaid() {
  T3 = null; Map3D.stop(); document.body.style.overflow = '';
  const m = MAPS[ui.map] || MAPS.customs; ui.map = m.k; const can3 = m.svg && m.k !== 'the-lab', ph = isPh(m), has = m.svg || ph, V = [...(m.ph ? [['game', 'Oyun haritası']] : []), ...(m.svg ? [['2d', '2D']] : []), ...(can3 ? [['3d', '3D']] : [])];
  ui.d3 = !ph && ui.vw === '3d' && can3 ? 1 : 0; const cur = ph ? 'game' : ui.d3 ? '3d' : '2d';
  $('#main').innerHTML = `${UST ? '' : '<div id="rust"></div>'}<div class="raid"><div><div class="bar"><select id="mp" aria-label="Harita seç">${D.maps.map(x => opt(x.k, x.n, m.k)).join('')}</select>${V.length > 1 ? seg('vw', V, cur) : ''}${ph && m.ph.fl && !ui.dt ? `<select id="phf" aria-label="Kata yaklaş"><option value="">4 kat birden</option>${Object.keys(m.ph.fl).map(f => opt(f, f, '')).join('')}</select>` : ''}${ph && m.px ? `<select id="dt" aria-label="Bölüm seç"><option value="0">Tüm harita</option>${m.px.map((x, i) => opt(i + 1, x.n, ui.dt)).join('')}</select>` : ''}${m.ly && m.ly.length && cur === '2d' ? `<select id="ly" aria-label="Kat seç">${m.k === 'the-lab' ? '' : `<option value="">${m.k === 'interchange' ? 'Otopark katı' : 'Zemin kat'}</option>`}${m.ly.map(l => opt(l[1], l[2] || l[0], ui.ly)).join('')}</select>` : ''}</div>${!has && m.ph ? '<p class="mut" style="margin-bottom:10px">Bu haritanın yalnız “Oyun haritası” görünümü var.</p>' : ''}${has ? `<div class="mapbox${ph ? ' dark' : ''}" tabindex="0" aria-label="${esc(m.n)} haritası"><div class="stage"></div><div class="pins"></div><div class="mc"><button data-a="zin" aria-label="Yakınlaştır">+</button><button data-a="zout" aria-label="Uzaklaştır">−</button><button data-a="zfit" aria-label="Haritayı ortala">⌖</button><button data-a="big" aria-label="Haritayı büyüt">⛶</button>${ui.d3 ? '<button data-a="tl" aria-label="Sola döndür">↺</button><button data-a="tr" aria-label="Sağa döndür">↻</button>' : ''}</div><div class="info" hidden></div></div><div class="row chips">${PT.filter(x => x[0] !== 'un' || S.mode === 's').map(([k, n, c, g]) => `<button class="btn" data-a="on" data-k="${k}" aria-pressed="${!!ui.on[k]}"><span class="dot" style="background:${c}">${gl(g)}</span>${n}</button>`).join('')}</div><div id="lots"></div><div class="row leg">${[['find', 'Buradan al'], ['stash', 'Buraya bırak'], ['visit', 'Git ve bul'], ['shoot', 'Öldür'], ['use', 'Burada kullan']].map(([g, n]) => `<span class="row"><span class="dot" style="background:#c93a12">${gl(g)}</span>${n}</span>`).join('')}</div><div class="row leg">${[['un', 'UN tutuyor'], ...XB.slice(1)].map(([g, n]) => `<span class="row"><span class="dot" style="background:${g === 'un' ? '#1c69ab' : '#14324b'}">${gl(g === 'fl' ? 'flare' : g)}</span>${n}</span>`).join('')}</div><p class="mut">Fotoğraflı işarette alacağın ya da bırakacağın eşya görünür. İşarete dokununca büyür.</p>${ph ? `<p class="mut">Harita: <a href="https://reemr.se">re3mr</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>; kırpıldı. ${PH(m).fl ? 'Dört kat yan yana; her işaret kendi katının üstünde. Kat menüsünden yaklaş.' : PH(m).H ? 'İşaretlerin yeri yaklaşıktır. Haritanın kendi üstündeki çıkış yazıları sezon öncesinden kalmadır; sezon için renkli işaretlere bak.' : (ui.dt ? 'Bu ayrıntı haritasında işaretler yok; görev seçince büyük haritaya dönersin.' : m.svg ? 'Bu görünümde işaretler yok; görev ve çıkış işaretleri için 2D ya da 3D seç.' : 'Bu görünümde işaretler yok; ayrıntılar yanda.')}</p>` : ''}${ui.d3 ? '<p class="mut">Sürükle: kaydır. Sağ tık ya da iki parmak: döndür. Bina yükseklikleri temsilîdir.</p>' : ''}` : `<div class="band"><h2>${esc(m.n)}</h2><p style="margin-top:8px">Bu haritanın serbestçe kullanılabilen bir çizimi henüz yok. Görevler, çıkışlar ve bosslar yandaki listede.</p><p style="margin-top:8px"><a href="https://tarkov.dev/map/${m.k}">tarkov.dev’de haritayı aç</a></p></div>`}</div><div class="plan">${planHtml()}</div></div>`;
  lootUi(); rustCiz();
  if (has) { loadMap(m); if (!ui.d3) bindMap(); }
}
const ptr = new Map(); let moved = 0, pd = 0;
const bindMap = () => {
  const b = $('.mapbox'); ptr.clear();
  b.addEventListener('wheel', e => { e.preventDefault(); const r = b.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  let bas = null, sur = false, git = 0;
  const kay = () => { git = 0; const P = $('.pins'), st = $('.stage'); if (!P || !st) return; if (ui.d3 || M.px == null || Math.abs(M.x - M.px) > 380 || Math.abs(M.y - M.py) > 380) { draw(); return; } st.style.transform = `translate(${M.x}px,${M.y}px) scale(${M.s})`; P.style.transform = `translate(${M.x - M.px}px,${M.y - M.py}px)`; tiles(MAPS[ui.map]); };
  b.addEventListener('dragstart', e => e.preventDefault());
  b.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('.mc,.info,select')) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; if (ptr.size === 1) { bas = [e.clientX, e.clientY]; sur = false; } if (!e.target.closest('button') || ptr.size > 1) b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; if (!sur && ptr.size === 1) { if (Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 5) return; sur = true; b.classList.add('sur'); try { b.setPointerCapture(e.pointerId); } catch (x) {} } const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { M.x += dx; M.y += dy; if (!git) git = requestAnimationFrame(kay); } else { sur = true; const [a, c] = [...ptr.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]), r = b.getBoundingClientRect(); if (pd) zoom(d / pd, (a[0] + c[0]) / 2 - r.left, (a[1] + c[1]) / 2 - r.top); pd = d; } });
  for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(x, e => { if (!ptr.delete(e.pointerId)) return; pd = 0; if (!ptr.size && sur) { b.classList.remove('sur'); redraw(); } });
  addEventListener('pointerup', e => ptr.delete(e.pointerId));
  b.addEventListener('click', e => { if (sur) { sur = false; e.stopPropagation(); e.preventDefault(); } }, true);
  b.addEventListener('keydown', e => { const s = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (s) { M.x += s[0]; M.y += s[1]; } else if (e.key === '+') zoom(1.3); else if (e.key === '-') zoom(1 / 1.3); else return; e.preventDefault(); redraw(); });
};
let rsT; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (D && tab === 'raid' && $('.mapbox')) fit(); }, 150); });

/* ---------- pazar ---------- */
// items: [id, ad, tr, kısa, slot, tüccar(sezon), tüccar(pvp), flea sezon, flea pvp, flea pve, flea sv, noFlea, tür, alış(sezon), alış(pvp), ikon]
let MK = null, MI = {}, mkErr = false;
const CAT = { barter: 'Takas eşyası', keys: 'Anahtar', provisions: 'Yiyecek', meds: 'İlaç', injectors: 'Enjektör', container: 'Kutu ve çanta', armorPlate: 'Zırh plakası', ammo: 'Mermi', gear: 'Silah ve ekipman' };
const mn = x => IN ? x[1] : x[2] || x[1], fleaOpen = () => MK && (MK.fo ??= MK.items.filter(x => x[7]).length > 300), fleaOf = x => x[11] ? 0 : S.mode === 's' ? (fleaOpen() ? x[7] : 0) : S.mode === 'r' ? x[8] : x[9], sellOf = x => (S.mode === 's' ? x[5] : x[6]) || ['', 0], buysOf = x => S.mode === 's' ? x[13] : x[14];
const valOf = x => Math.max(fleaOf(x), sellOf(x)[1]);
const ll = t => me().tr[t] || 1;
const costOf = x => { const b = buysOf(x).filter(b => !ui.mine || (b[1] <= ll(b[0]) && !b[3])).map(b => b[2]), f = fleaOf(x); if (f) b.push(f); return MONEY[x[0]] ? (x[0] === '5449016a4bdc2d6f028b456f' ? 1 : b.length ? Math.min(...b) : 0) : b.length ? Math.min(...b) : 0; };
const RSM = (i, k) => `<span class="ic uz" aria-hidden="true" style="background-image:url(https://assets.tarkov.dev/${i}-icon.webp),url(https://assets.tarkov.dev/${i}-grid-image.webp)">${''}</span>`, RSY = new Set(['6b1fb529d53f2e7531055d06']);
const icon2 = x => (x[15] < 0 || RSY.has(x[0])) && window.raidApp ? RSM(x[0]) : x[15] < 0 ? `<span class="ic" aria-hidden="true" style="background-image:none">${esc(x[3].slice(0, 5))}</span>` : `<span class="ic" aria-hidden="true" style="background-image:url(icons2.webp);background-size:4000% ${MK.rows * 100}%;background-position:${x[15] % 40 * 100 / 39}% ${Math.floor(x[15] / 40) * 100 / Math.max(1, MK.rows - 1)}%"></span>`;
const reqTxt = q => q.map(([i, c, t]) => `${esc(mn(MK.items[i]))} ×${nf(c)}${t ? ' (alet, harcanmaz)' : ''}`).join(', ');
const bMode = b => b[7].includes(S.mode === 's' ? 's' : 'r');
const whereHtml = id => {
  const k = MI[id], x = MK.items[k], L = [];
  if (fleaOf(x)) L.push(`Flea Market: ortalama ${nf(fleaOf(x))} ₽${x[10] > 1 ? `, Sv ${x[10]}` : ''}`);
  buysOf(x).forEach(b => L.push(`${esc(D.traders[b[0]])} sadakat ${b[1]}: ${nf(b[2])} ₽ değerinde${b[4] !== 'RUB' ? ` (${b[4] === 'EUR' ? 'euro' : b[4] === 'USD' ? 'dolar' : esc(b[4])} ile)` : ''}${b[3] ? ', görevle açılır' : ''}`));
  MK.crafts.filter(c => c[4] === k).forEach(c => L.push(`Üretim, ${esc(STN[c[0]] ? STN[c[0]].n : '')} ${c[1]}: ${reqTxt(c[3])}${c[5] > 1 ? ` → ×${c[5]}` : ''}${c[6] ? ', görevle açılır' : ''}`));
  MK.barters.filter(b => b[3] === k && bMode(b)).slice(0, 4).forEach(b => L.push(`Takas, ${esc(D.traders[b[0]])} sadakat ${b[1]}: ${reqTxt(b[2])}${b[5] ? ', görevle açılır' : ''}`));
  return `<ul style="margin:6px 0;padding-left:20px;font-size:15px">${L.map(l => `<li>${l}</li>`).join('') || '<li>Satan ya da üreten yok; raidde aramalısın.</li>'}</ul>`;
};
const keepMap = () => { const o = {}, add = (n, st) => Object.entries(needs(st, '', 'all')).forEach(([k, r]) => { const c = r.n - (st.have[k] || 0); if (c > 0) k.split('|').forEach(i => { (o[i] = o[i] || []).push([n, c]); }); }); add('Sana', me()); TEAM().forEach(f => add(f.n, f.st)); return o; };
const mList = () => {
  const el = $('#ml'); if (!el) return;
  if (!MK) { el.innerHTML = `<p>${mkErr ? 'Fiyat verisi yüklenemedi. Sayfayı yenile.' : 'Fiyatlar yükleniyor…'}</p>`; return; }
  const q = ui.mq.toLocaleLowerCase('tr'), hit = (...xs) => !q || xs.some(x => (x[1] + ' ' + x[2] + ' ' + x[3]).toLocaleLowerCase('tr').includes(q)), st = me();
  const more = (L, f) => L.slice(0, ui.ml).map(f).join('') + (L.length > ui.ml ? '<button class="btn" data-a="morem">Devamını göster</button>' : '');
  if (ui.mk === 'val') {
    const K = keepMap(), L = MK.items.filter(x => x[12] && (x[12] !== 'gear' || ui.mc === 'gear' || ui.mq) && x[12] !== 'ammo' && !MONEY[x[0]] && (!ui.mc || x[12] === ui.mc) && hit(x)), key = x => ui.ms === 'slot' ? valOf(x) / x[4] : valOf(x);
    L.sort((a, b) => key(b) - key(a));
    el.innerHTML = `<p class="mut">${L.length} eşya</p>` + (more(L, x => { const [t, p] = sellOf(x), f = fleaOf(x), k = K[x[0]]; return `<div class="it">${icon2(x)}<div><h3>${esc(mn(x))}</h3>${x[2] && !IN ? `<div class="mut">${esc(x[1])}</div>` : ''}<div class="src"><span>${x[4]} slot</span>${p ? `<span>Satış: ${esc(D.traders[t])} ${nf(p)} ₽</span>` : '<span>tüccar almaz</span>'}${f ? `<span>Flea ${nf(f)} ₽</span>` : ''}${lowOf(x)}</div>${k ? `<div class="hot">Satma: ${k.map(([n, c]) => `${esc(n)} ${nf(c)} lazım`).join(', ')}</div>` : ''}</div><div style="text-align:right"><b style="font-size:18px">${nf(Math.round(valOf(x) / x[4]))} ₽</b><div class="mut">slot başına</div></div></div>`; }) || '<p style="padding:20px 0">Eşya bulunamadı.</p>');
  } else if (ui.mk === 'craft') {
    const L = MK.crafts.filter(c => STN[c[0]] && (!ui.mine || lvl(st, STN[c[0]]) >= c[1]) && hit(MK.items[c[4]], ...c[3].map(r => MK.items[r[0]]))).map(c => { let cost = 0, un = 0; c[3].forEach(([i, n, t]) => { if (t) return; const v = costOf(MK.items[i]); v ? cost += v * n : un++; }); const val = valOf(MK.items[c[4]]) * c[5], pr = val - cost; return { c, cost, un, val, pr, h: c[2] ? pr / (c[2] / 3600) : pr }; });
    L.sort((a, b) => !!a.un - !!b.un || b.h - a.h);
    el.innerHTML = `<p class="mut">${L.length} üretim${ui.mine && !L.length ? '. Hideout sekmesinde kurulu bölgelerini işaretle ya da “Yalnız yapabildiklerim”i kapat.' : ''}</p>` + more(L, ({ c, cost, un, val, pr, h }) => { const x = MK.items[c[4]]; return `<div class="it">${icon2(x)}<div><h3>${esc(mn(x))}${c[5] > 1 ? ` ×${nf(c[5])}` : ''}</h3><div class="src"><span>${esc(STN[c[0]].n)} ${c[1]}</span><span>${c[2] >= 3600 ? (c[2] / 3600).toLocaleString(LOC, { maximumFractionDigits: 1 }) + ' saat' : Math.round(c[2] / 60) + ' dk'}</span>${c[6] ? '<span>görevle açılır</span>' : ''}</div><p style="font-size:15px">${reqTxt(c[3])}</p></div><div style="text-align:right">${un ? `<b>${nf(val)} ₽</b><div class="mut">ürün değeri; ${un} malzeme satılmıyor</div>` : `<b class="${pr >= 0 ? 'ok' : 'hot'}" style="font-size:18px">${pr > 0 ? '+' : pr < 0 ? '−' : ''}${nf(Math.abs(Math.round(pr)))} ₽</b><div class="mut">saatte ${h < 0 ? '−' : ''}${nf(Math.abs(Math.round(h)))} ₽</div>`}</div></div>`; });
  } else if (ui.mk === 'barter') {
    const L = MK.barters.filter(b => bMode(b) && (!ui.mt || b[0] === ui.mt) && (!ui.mine || (b[1] <= ll(b[0]) && !b[5])) && hit(MK.items[b[3]], ...b[2].map(r => MK.items[r[0]]))).map(b => { let c = 0, un = 0; b[2].forEach(([i, n]) => { const v = costOf(MK.items[i]); v ? c += v * n : un++; }); return { b, c, un, v: valOf(MK.items[b[3]]) * b[4] }; }).sort((a, b) => !!a.un - !!b.un || (b.v - b.c) - (a.v - a.c));
    el.innerHTML = `<p class="mut">${L.length} takas</p>` + more(L, ({ b, c, un, v }) => { const x = MK.items[b[3]]; return `<div class="it">${icon2(x)}<div><h3>${esc(mn(x))}${b[4] > 1 ? ` ×${nf(b[4])}` : ''}</h3><div class="src"><span>${esc(D.traders[b[0]])} sadakat ${b[1]}</span>${b[6] ? `<span>en fazla ${nf(b[6])} adet</span>` : ''}${b[5] ? '<span>görevle açılır</span>' : ''}</div><p style="font-size:15px">${reqTxt(b[2])}</p></div><div style="text-align:right">${un ? '<span class="mut">malzemesi raidden</span>' : `<b>${nf(c)} ₽</b><div class="mut">malzeme tutarı</div>`}${v ? `<div class="mut">satış değeri ${nf(v)} ₽</div>` : ''}</div></div>`; });
  } else {
    const L = Object.entries(MK.am).filter(([, a]) => q || a[0] === ui.cal).map(([i, a]) => [MK.items[i], a]).filter(([x]) => hit(x)).sort((a, b) => b[1][2] - a[1][2]);
    el.innerHTML = `<div class="scroll"><table><thead><tr><th class="name">Mermi</th><th>Delme</th><th>Hasar</th><th>Zırh hasarı</th><th>Parçalanma</th><th>En ucuz alış</th></tr></thead><tbody>${L.slice(0, 80).map(([x, a]) => { const b = [...buysOf(x)].sort((m, n) => m[1] - n[1] || m[2] - n[2])[0], f = fleaOf(x); return `<tr><td class="name"><b>${esc(x[1])}</b></td><td><b class="pen" style="--p:${Math.min(100, a[2] / .7)}%">${a[2]}</b></td><td>${a[5] > 1 ? `${a[5]}×${a[1]}` : a[1]}</td><td>%${a[3]}</td><td>%${a[4]}</td><td>${b ? `${esc(D.traders[b[0]])} ${b[1]}, ${nf(b[2])} ₽${b[3] ? ' (görevle)' : ''}` : f ? `Flea ${nf(f)} ₽` : 'satılmıyor'}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
};
const calN = c => c.replace('Caliber', '').replace('1143x23ACP', '.45 ACP').replace('762x35', '.300 Blackout').replace('86x70', '.338 Lapua').replace('9x33R', '.357 Magnum').replace('366TKM', '.366 TKM').replace('127x33', '.50 AE').replace('784x49', '.308 ME').replace('68x51', '6.8x51').replace(/^(545|556|762)x/, m => m[0] + '.' + m.slice(1)).replace(/^(46|57|58)x/, m => m[0] + '.' + m.slice(1)).replace(/^127x/, '12.7x').replace(/^93x/, '9.3x').replace('12g', '12 kalibre').replace('20g', '20 kalibre').replace(/(NATO|PM|PARA|TT)$/, ' $1');
function vMarket() {
  if (ui.mk === 'ammo') ui.mk = 'val';
  const cals = MK ? [...new Set(Object.values(MK.am).map(a => a[0]))].map(c => [c, calN(c)]).sort((a, b) => a[1].localeCompare(b[1], 'tr', { numeric: true })) : [], tr = MK ? [...new Set(MK.barters.map(b => b[0]))] : [];
  const note = { val: 'Çantan dolunca slot başına değeri düşük olanı bırak. Kırmızı “Satma” yazan eşya senin ya da takımının işine yarar.', craft: 'Kâr, malzemeyi en ucuz yerden alıp ürünü en pahalıya satarsan kalan paradır; Flea vergisi ve yakıt dahil değil.', barter: 'Malzeme tutarı, eşyaları satın alırsan ödeyeceğin paradır.', ammo: 'Delme değeri kabaca zırh sınıfının 10 katını geçerse o zırhı rahat deler.' }[ui.mk];
  $('#main').innerHTML = `<div class="bar">${seg('mk', [['val', 'Eşya değeri'], ['craft', 'Üretim kârı'], ['barter', 'Takaslar']], ui.mk)}</div><div class="bar"><input type="search" id="mq" placeholder="Eşya ara" aria-label="Pazarda ara" value="${esc(ui.mq)}">${ui.mk === 'val' ? `<select id="mc" aria-label="Tür"><option value="">Tüm türler</option>${Object.entries(CAT).filter(c => c[0] !== 'ammo').map(([k, n]) => opt(k, n, ui.mc)).join('')}</select>${seg('ms', [['slot', 'Slot başına'], ['tot', 'Toplam değer']], ui.ms)}` : ui.mk === 'ammo' ? `<select id="cal" aria-label="Kalibre">${cals.map(([k, n]) => opt(k, n, ui.cal)).join('')}</select>` : `${ui.mk === 'barter' ? `<select id="mt" aria-label="Tüccar"><option value="">Tüm tüccarlar</option>${tr.map(k => opt(k, D.traders[k], ui.mt)).join('')}</select>` : ''}<label class="row"><input type="checkbox" id="mine"${ui.mine ? ' checked' : ''}> Yalnız yapabildiklerim</label>`}</div><p class="mut">${note} <span id="pn">${priceNote()}</span></p><div id="lp"></div><div id="ml"></div>`;
  mList(); liveUi(); livePrices();
}

const priceNote = () => `${S.mode === 's' && !fleaOpen() ? 'Sezonda Flea Market henüz kapalı. Buradaki fiyatlar Flea değil, eşyayı tüccara satınca alacağın paradır.' : 'Flea fiyatları 24 saatlik ortalamadır.'} ${LP.on && LP.at[S.mode] ? '' : `Fiyatlar ${new Date((D.t || '2026-12-31') + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihli.`}`, noteUi = () => { const el = $('#pn'); if (el) el.innerHTML = priceNote(); };
// Canlı fiyat (yalnız program): açık modun fiyatlarını tarkov.dev'den doğrudan alır, en fazla 10 dakikada bir
const LP = { on: !!window.raidApp || location.hostname === 'localhost', at: {}, bad: {}, busy: '', ms: { s: 'pvp-season', r: 'regular', p: 'pve' } };
const liveUi = () => { const el = $('#lp'); if (!el || !LP.on) return; const t = LP.at[S.mode], h = t && new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }); el.innerHTML = `<p class="row" role="status"><span class="${t && !LP.bad[S.mode] ? 'ok' : 'mut'}">${LP.busy ? 'Canlı fiyat alınıyor…' : LP.bad[S.mode] ? 'Canlı fiyata ulaşılamadı; eldeki son fiyatlar gösteriliyor.' : t ? `Canlı fiyat, saat ${h}` : 'Canlı fiyat bekleniyor…'}</span> <button class="lk" data-a="livep"${LP.busy ? ' disabled' : ''}>Şimdi yenile</button></p>`; };
const livePrices = async force => {
  const m = S.mode; if (!LP.on || !MK || LP.busy || (!force && Date.now() - Math.max(LP.at[m] || 0, LP.bad[m] || 0) < 6e5)) return;
  LP.busy = m; liveUi();
  try {
    const r = await fetch(`https://json.tarkov.dev/${LP.ms[m]}/items`, { cache: 'no-cache', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw 0;
    const I = (await r.json()).data.items; if (Object.keys(I).length < 3000) throw 0;
    const lo = {};
    for (const x of MK.items) { const y = I[x[0]]; if (!y) continue;
      x[{ s: 7, r: 8, p: 9 }[m]] = y.avg24hPrice || 0; if (y.lastLowPrice) lo[x[0]] = y.lastLowPrice; if (m === 'p') continue;
      const A = y.sellToTrader || [], B = A.filter(q => q.trader !== '579dc571d53a0658a154fbec'), b = (B.length ? B : A).reduce((p, q) => !p || q.priceRUB > p.priceRUB ? q : p, null);
      x[m === 's' ? 5 : 6] = b ? [b.trader, b.priceRUB] : 0; x[m === 's' ? 13 : 14] = (y.buyFromTrader || []).map(q => [q.trader, q.minTraderLevel, q.priceRUB, q.taskUnlock ? 1 : 0, q.currency]); }
    (LP.lo ??= {})[m] = lo; LP.at[m] = Date.now(); LP.bad[m] = 0; MK.fo = undefined;
  } catch (e) { LP.bad[m] = Date.now(); }
  LP.busy = ''; if (tab === 'pazar') { noteUi(); mList(); } liveUi(); if (S.mode !== m) livePrices();
};
const lowOf = x => { const l = LP.lo && LP.lo[S.mode] && LP.lo[S.mode][x[0]]; return l && fleaOf(x) ? `<span>en ucuz ilan ${nf(l)} ₽</span>` : ''; };
setInterval(() => { if (tab === 'pazar' && !document.hidden) livePrices(); }, 30000);

/* ---------- olaylar ---------- */
const keepScroll = fn => { const y = scrollY; fn(); scrollTo(0, y); };
const upd = () => keepScroll(() => { stats(); tab === 'gorev' ? taskList() : tab === 'esya' ? itemList() : tab === 'raid' ? refreshRaid() : tab === 'pazar' ? mList() : render(); });
const A = {
  mk: k => { ui.mk = k; ui.ml = 60; saveUi(); vMarket(); }, ms: k => { ui.ms = k; saveUi(); vMarket(); }, morem: () => { ui.ml += 60; upd(); }, src: k => { ui.open['i' + k] = !ui.open['i' + k]; upd(); },
  tab: k => { go(k); scrollTo(0, 0); }, undo: () => { if (undoState) { adopt(JSON.parse(undoState)); undoState = null; save(); $('#toast').hidden = true; keepScroll(render); } },
  open: k => { ui.open[k] = !ui.open[k]; saveUi(); upd(); }, sopen: k => { ui.open['s' + k] = !(ui.open['s' + k] ?? (k === 'tour')); saveUi(); upd(); },
  done: (k, e) => { setDone(k, e.checked); upd(); }, obj: (k, e) => { const st = me(); e.checked ? st.obj[k] = 1 : delete st.obj[k]; const t = tasks().find(t => t.o.some(o => o.id === k)); if (!e.checked) delete st.done[t.id]; save(); if (e.checked && t.o.every(o => o.op || st.obj[o.id])) setDone(t.id, true); upd(); },
  ll: (k, e) => { me().tr[k] = +e.value; save(); upd(); },
  pin: k => { const st = me(); st.pin[k] ? delete st.pin[k] : st.pin[k] = 1; save(); upd(); }, story: (k, e) => { const st = me(), O = [...document.querySelectorAll('.hk details')].filter(d => d.open).map(d => d.querySelector('b').textContent); e.checked ? st.story[k] = 1 : delete st.story[k]; save(); upd(); document.querySelectorAll('.hk details').forEach(d => { if (O.includes(d.querySelector('b').textContent)) d.open = true; }); }, un: (k, e) => { e.checked ? S.m.s.un[k] = 1 : delete S.m.s.un[k]; save(); },
  rs: k => { ui.rs = k; ui.sel = null; saveUi(); refreshRaid(); },
  ts: k => { ui.ts = k; ui.tl = 60; saveUi(); vTasks(); }, moret: () => { ui.tl += 60; upd(); }, morei: () => { ui.lim += 60; upd(); },
  is: k => { ui.is = k; saveUi(); vItems(); }, ic: k => { ui.ic = k; saveUi(); vItems(); }, hf: k => { ui.hf = k; saveUi(); vHide(); },
  more: k => { ILH = true; me().have[k] = (me().have[k] || 0) + 1; save(); upd(); }, less: k => { ILH = true; const h = me().have; h[k] = Math.max(0, (h[k] || 0) - 1); if (!h[k]) delete h[k]; save(); upd(); },
  hu: k => { const st = me(), h = D.hideout.find(h => h.k === k); st.hid[k] = Math.min(h.l.length, lvl(st, h) + 1); save(); upd(); }, hd: k => { me().hid[k] = Math.max(0, (me().hid[k] || 0) - 1); save(); upd(); },
  ayir: (k, b) => { const st = me(), on = b.getAttribute('aria-pressed') === 'true', L = b.dataset.m.split(','); mark(); st.ay ??= {}; const y = st.ay[k] ??= {}; for (const i of L) { if (on) { if (y[i] && y[i][1]) st.have[k] = (st.have[k] || 0) + y[i][1]; delete y[i]; } else { const c = rsvC(k, i), e = Math.min(st.have[k] || 0, c); if (e) { st.have[k] -= e; if (!st.have[k]) delete st.have[k]; } y[i] = [c, e]; } } if (!Object.keys(y).length) delete st.ay[k]; save(); ILH = true; upd(); toast(on ? `${iname(k)}: işaret kaldırıldı` : `${iname(k)} toplandı`, true); },
  up: k => { const st = me(), h = D.hideout.find(h => h.k === k); mark(); for (const [id, c] of h.l[lvl(st, h)].i) if (!MONEY[id] && rsv(st, id, `h:${k}:${lvl(st, h)}`)) delete st.ay[id][`h:${k}:${lvl(st, h)}`]; else if (!MONEY[id]) { st.have[id] = (st.have[id] || 0) - c; if (st.have[id] <= 0) delete st.have[id]; } st.hid[k] = lvl(st, h) + 1; save(); upd(); toast(`${h.n} ${st.hid[k]}. seviye oldu`, true); },
  perk: (k, e) => { S.perks = e.checked ? [...S.perks, k] : S.perks.filter(x => x !== k); save(); upd(); }, perk0: () => { S.perks = []; save(); upd(); },
  on: k => { ui.on[k] = ui.on[k] ? 0 : 1; saveUi(); document.querySelector(`[data-a=on][data-k=${k}]`).setAttribute('aria-pressed', !!ui.on[k]); refreshRaid(); },
  vw: k => { ui.vw = k; ui.dt = 0; ui.ly = ''; saveUi(); vRaid(); }, tl: () => T3 && T3.turn(-.4), tr: () => T3 && T3.turn(.4),
  zin: () => zoom(1.5), zout: () => zoom(1 / 1.5), zfit: () => fit(),
  fl: k => setFl(lyOf(MAPS[ui.map], k)),
  lo: k => { const o = ui[LK()]; o[k] = o[k] ? 0 : 1; saveUi(); M.lo = null; M.lc = null; lootUi(); draw(); },
  loall: k => { const o = ui[LK()]; LG.forEach(g => { o[g[0]] = +k; }); saveUi(); M.lo = null; M.lc = null; lootUi(); draw(); },
  lpt: k => { const g = (M.lgr[+k] || []).map(i => M.lo[i]), q = g[0]; if (!q) return; M.lc = +k; M.cur = null; const n = {}; g.forEach(x => { n[x.n] = (n[x.n] || 0) + 1; }); const it = [...new Set(g.flatMap(x => x.it || []))].slice(0, 8), el = $('.info'); el.hidden = false; el.innerHTML = `<button class="x" data-a="xinf" aria-label="Kapat">×</button><b>${Object.entries(n).map(([a, c]) => `${esc(a)}${c > 1 ? ` ×${c}` : ''}`).join(', ')}</b>${q.f ? `<br><span class="tag">${esc(q.f)}</span>${!isPh(MAPS[ui.map]) && lyOf(MAPS[ui.map], q.f) != null && lyOf(MAPS[ui.map], q.f) !== (ui.ly || '') ? ` <button class="lk" data-a="fl" data-k="${esc(q.f)}">Bu katı göster</button>` : ''}` : ''}${it.length && MK ? `<p class="mut" style="color:#46586a">Burada çıkabilen en değerli eşyalar</p>` + it.map(i => MK.items[i]).filter(Boolean).map(x => `<div class="inf" style="align-items:center">${icon2(x)}<span>${esc(mn(x))}</span></div>`).join('') : ''}`; draw(); },
  pt: k => { M.lc = null; M.cur = +k; const el = $('.info'), seen = new Set(), L = (M.grp[k] || [+k]).map(i => M.pts[i]).filter(p => { const id = p.t + p.s; return !seen.has(id) && seen.add(id); }); el.hidden = false; el.innerHTML = '<button class="x" data-a="xinf" aria-label="Kapat">×</button>' + L.slice(0, 5).map(p => `<div class="inf">${p.ph ? `<i class="big" style="${p.ph}"></i>` : ''}<div><b>${esc(p.t)}</b>${p.a ? `<br><b style="color:#b8330f">${p.a}${p.it ? ': ' + esc(p.it) : ''}</b>` : ''}${p.f ? `<br><span class="tag">${esc(p.f)}</span>${!isPh(MAPS[ui.map]) && !ui.d3 && lyOf(MAPS[ui.map], p.f) != null && lyOf(MAPS[ui.map], p.f) !== (ui.ly || '') ? ` <button class="lk" data-a="fl" data-k="${esc(p.f)}">Bu katı göster</button>` : ''}` : ''}${p.s ? `<br>${esc(p.s)}` : ''}${(p.ls || []).map(t => `<br>• ${esc(t)}`).join('')}</div>${(p.xp || []).filter(xStyle).map(i => `<i class="big" title="${esc(xn(i))}" style="${xStyle(i)}"></i>`).join('')}</div>`).join('') + (L.length > 5 ? `<p>+${L.length - 5} hedef daha. Yakınlaştırınca ayrılırlar.</p>` : ''); draw(); },
  big: (k, e) => { const b = $('.mapbox'), on = b.classList.toggle('full'); document.body.style.overflow = on ? 'hidden' : ''; e.setAttribute('aria-label', on ? 'Haritayı küçült' : 'Haritayı büyüt'); fit(); },
  xinf: () => { $('.info').hidden = true; M.cur = null; draw(); },
  upf: async () => { if (!RA) return; const x = await RA.dosyaSec(); if (x.hata) updUi(x.hata); }, upc: async () => { if (!RA) return; updUi('Denetleniyor…'); const x = await RA.denetle(); updUi(x.hata || (x.yeni ? 'Yeni sürüm indi. Programı kapatıp açınca gelir.' : 'En yeni sürümü kullanıyorsun.')); },
  lang: () => { ui.lang = IN ? 'tr' : 'en'; saveUi(); location.reload(); },
  hg: k => { ui.hg = k; saveUi(); vStory(); }, hc: k => { ui.hc = { ...ui.hc, [HS()[ui.hg] ? ui.hg : 'ana']: k }; saveUi(); vStory(); }, hbit: k => { mark(); me().story[k] = 1; save(); vStory(); toast('Adım bitti', true); },
  smap: (k, e) => { if (!MAPS[k]) return; ui.map = k; ui.dt = 0; ui.sel = null; ui.ly = ''; ui.ms2 = 1; saveUi(); location.hash = 'raid'; },
  ms2: () => { ui.ms2 = ui.ms2 ? 0 : 1; saveUi(); },
  mstory: k => { me().story[k] = 1; save(); setTimeout(refreshRaid, 250); },
  gtr: k => { ui.tr = k; saveUi(); taskList(); }, gsec: k => { ui.gs = k; saveUi(); taskList(); if (innerWidth < 900) $('.gd2').scrollIntoView({ block: 'start' }); }, gr: () => { ui.gr = ui.gr ? 0 : 1; saveUi(); }, gbit: k => { setDone(k, true); upd(); }, gobj: k => { mark(); A.obj(k, { checked: true }); }, hz: () => { ui.hz = ui.hz ? 0 : 1; saveUi(); }, gac: k => { setDone(k, false); upd(); },
  hset: k => { const [h, n] = k.split('|'); mark(); me().hid[h] = +n; save(); upd(); },
  livep: () => livePrices(true),
  gt: k => { ui.ts = 'all'; if (me().done[k]) ui.ts = 'done'; const t = tById(k); if (!t) return; ui.q = ''; ui.tr = ''; ui.mp = ''; ui.gs = k; saveUi(); tab === 'gorev' ? vTasks() : go('gorev'); const gb = $('.gl [aria-pressed=true]'); if (gb) gb.scrollIntoView({ block: 'center' }); scrollTo(0, 0); },
  sel: k => { ui.sel = ui.sel === k ? null : k; ui.on.q = 1; if (ui.dt) { ui.dt = 0; M.focus = !!ui.sel; vRaid(); return; } refreshRaid(); if (ui.sel) focusQ(); }, unsel: () => { ui.sel = null; refreshRaid(); },
  show: (k, e) => { ui.map = e.dataset.m; ui.dt = 0; ui.sel = k; if (ui.vw === 'game' && !hasPos(MAPS[ui.map])) ui.vw = '2d'; ui.on.q = 1; ui.ly = ''; if (!me().done[k]) { me().pin[k] = 1; save(); } M.focus = 1; go('raid'); scrollTo(0, 0); },
  copyt: () => copy(teamCode(), 'Takım kodun kopyalandı'), copyb: () => copy('YEDEK1-' + enc(JSON.stringify(S)), 'Yedek kodun kopyalandı'),
  imp: () => { try { const v = $('#code').value.trim(), m = v.startsWith('RAIDTAKIM1-') ? esKatil(v) : importCode(v); $('#code').value = ''; document.activeElement.blur(); render(); toast(m, true); } catch (e) { $('#imperr').textContent = 'Kod okunamadı. Tamamını kopyaladığından emin ol.'; } },
  rm: k => { mark(); const [f] = S.team.splice(+k, 1); save(); render(); toast(`${f.n} çıkarıldı`, true); }, reset: () => { mark(); S.m[S.mode] = blank(); edKur(); save(); render(); toast(`${MODE[S.mode]} ilerlemesi sıfırlandı`, true); },
  inst: async () => { try { await desk.install.request(); } catch (e) { toast('Kurulum başlatılamadı'); } }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.mapbox.full')) $('[data-a=big]').click(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.tagName !== 'INPUT' && b.tagName !== 'SELECT') A[b.dataset.a](b.dataset.k, b); });
document.addEventListener('change', e => { const t = e.target, a = t.dataset.a; if (a) return A[a](t.dataset.k, t); if (t.id === 'mode') { S.mode = t.value; ui.sel = null; save(); render(); } if (t.id === 'phf') zoomFl(t.value); if (t.id === 'dt') { ui.dt = +t.value; vRaid(); } if (t.id === 'mp') { ui.map = t.value; ui.dt = 0; ui.sel = null; ui.ly = ''; saveUi(); vRaid(); } if (t.id === 'ly') { ui.ly = t.value; layers(MAPS[ui.map]); } if (t.id === 'ftr') { ui.tr = t.value; saveUi(); taskList(); } if (t.id === 'fmp') { ui.mp = t.value; saveUi(); taskList(); } if (['mc', 'mt', 'cal'].includes(t.id)) { ui[t.id] = t.value; ui.ml = 60; saveUi(); mList(); } if (t.id === 'mine') { ui.mine = t.checked; saveUi(); mList(); } if (t.id === 'im') { ui.im = t.checked; saveUi(); itemList(); } if (t.id === 'lv') t.value = me().lv; });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { ui.q = t.value; ui.tl = 60; saveUi(); taskList(); } if (t.id === 'mq') { ui.mq = t.value; ui.ml = 60; saveUi(); mList(); } if (t.id === 'iq') { ui.iq = t.value; ui.lim = 60; saveUi(); itemList(); } if (t.id === 'nm') { S.name = t.value; save(); } if (t.id === 'lv' && t.value) { me().lv = Math.max(1, Math.min(79, +t.value | 0)); save(); upd(); } });
document.addEventListener('focusout', e => { if (e.target.id === 'nm' || e.target.id === 'code') setTimeout(() => { if (tab === 'takim' && !typing() && $('#code') && !$('#code').value) vTeam(); }, 300); });
$('#ed').addEventListener('change', e => { const eski = S.ed; mark(); S.ed = e.target.value; edKur(eski); save(); render(); const n = edv(S.ed); toast(n ? `${EDS.find(x => x[0] === S.ed)[1]}: stash ${n}. seviye olarak işaretlendi` : 'Edition seçimi kaldırıldı', true); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (typeof UST !== 'undefined' && UST) return; if (D && h && h !== tab) go(h); });

/* ---------- oyun ---------- */
// Oyun bağlantısı (yalnız Windows programında): kayıtlardan görev işaretleme, oyun üstü pencere, ekrandan fiyat okuma
const OY = { api: window.raidApp && window.raidApp.oyun || null, st: null, msg: '', me: null, last: '' };
const UST = new URLSearchParams(location.search).has('ust');
if (window.raidApp && !UST) TABS.splice(TABS.length - 1, 0, ['oyun', 'Oyun']);
VIEW.guncel = () => vGuncel();
function vGuncel() {
  $('#main').innerHTML = `<div class="two"><section><div id="upd"></div><h2 style="margin-top:${window.raidApp ? 28 : 0}px">Yama notları</h2>${NOTLAR.map(([v, t, tr, en], i) => `<details class="ms"${i < 2 ? ' open' : ''}><summary><b>${v}</b> <span class="mut">${new Date(t + 'T12:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long' })}</span></summary><ul class="pl">${(IN ? en : tr).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</section><section><div id="chg"></div></section></div>`;
  updUi(); chgUi();
}
VIEW.oyun = () => vOyun();
const KIS = [['ust', 'Pencereyi aç / kapat'], ['tut', 'Pencereyi fareyle kullan'], ['fiyat', 'Farenin altındaki eşyanın fiyatı'], ['stash', ['Stash’i ya da hideout’u oku, işaretle', 'Read my stash or hideout and mark it for me']]];
const KSA = n => Array.isArray(n) ? n[IN ? 1 : 0] : n;
const ADAY = { ust: ['Alt+M', 'Alt+N', 'Ctrl+M', 'F9', 'Insert'], tut: ['Alt+Shift+M', 'Alt+Shift+N', 'Ctrl+Shift+M', 'F10', 'Home'], fiyat: ['Alt+F', 'Alt+X', 'Alt+D', 'Alt+J', 'Ctrl+Alt+F', 'F7', 'End'], stash: ['F8', 'Ctrl+Alt+S', 'Alt+J', 'F7', 'Ctrl+J'] };
function vOyun() {
  if (!OY.api) { $('#main').innerHTML = `<div class="band" style="max-width:720px"><h2>Oyuna bağlan</h2><p style="margin-top:8px">Bunun için programın yeni kurulum dosyası gerekiyor (1.2.0 ya da sonrası). Üstüne kur; ilerlemen silinmez.</p></div>`; return; }
  const s = OY.st; if (!s) { $('#main').innerHTML = '<p>Yükleniyor…</p>'; OY.api.durum().then(x => { OY.st = x; if (tab === 'oyun') vOyun(); }); return; }
  const sw = (k, t, d) => `<label class="perk"><input type="checkbox" data-a="oay" data-k="${k}"${s[k] ? ' checked' : ''}><span><b>${t}</b><br><span class="mut">${d}</span></span></label>`;
  $('#main').innerHTML = `<div class="two"><section><h2>Oyuna bağlan</h2><p class="mut" style="margin:6px 0 10px">Program yalnız oyunun yazdığı kayıt dosyalarını okur. Oyunun belleğine ve dosyalarına dokunmaz.</p>
  <p>${s.dir ? `Oyun bulundu: <span class="mut">${esc(s.dir)}</span>` : '<span class="hot">Oyunun Logs klasörü bulunamadı. Elle seç.</span>'} <button class="lk" data-a="osec">Klasör seç</button></p>
  ${sw('acik', 'Kayıtları izle', 'Aldığın görev Görevlerim’e eklenir, biten görev işaretlenir, raide girince o harita açılır.')}
  <div class="row" style="margin:12px 0"><button class="btn p" data-a="ogec"${s.dir ? '' : ' disabled'}>Geçmiş görevlerimi aktar</button></div><p class="mut">Eski kayıtlardan biten ve elindeki görevleri bulur. Hideout ve seviye kayıtlarda yazmaz, onları elle gir.</p>${OY.msg ? `<p class="ok" role="status" style="margin-top:8px">${esc(OY.msg)}</p>` : ''}</section>
  <section><h2>Oyunun üstünde</h2>${s.ust && s.fiyat ? '' : `<div class="band now" style="margin:10px 0"><p style="font-size:17px">${s.ust || s.fiyat ? 'Kısayolların bir kısmı kapalı.' : 'Kısayollar şu an kapalı, o yüzden oyunda çalışmaz.'}</p><button class="btn p" data-a="ohep">Hepsini aç</button></div>`}<p class="mut" style="margin:6px 0 10px">Oyun ayarlarında ekran modu Kenarlıksız olmalı. Battlestate’in böyle pencerelere resmî bir izni yok; kullanmak sana kalmış.</p>
  ${sw('ust', 'Şeffaf görev penceresi', 'Raiddeki haritanın görevlerini oyunun üstünde gösterir. Faren ve klavyen oyunda kalır.')}
  ${sw('oto', 'Raid başlayınca kendiliğinden aç', 'Raid bitince kapanır. Kayıtları izle açık olmalı.')}
  ${sw('fiyat', 'Ekrandan fiyat okuma', 'Fareyi envanterdeki eşyanın üstüne getir ve kısayola bas. Yalnız o anda ekranın küçük bir parçası okunur; görüntü bilgisayarından çıkmaz.')}
  ${s.fiyat && 'otofiyat' in s ? sw('otofiyat', 'Fiyat kendiliğinden çıksın', 'Envanterde fareyi bir eşyanın üstünde yarım saniye tut, tuşa basmadan fiyatı çıkar. Yalnız Tarkov öndeyken çalışır.') : ''}
  <div style="margin:14px 0 6px"><b>Pencere boyu</b><div class="bar" style="margin:6px 0">${seg('ous', [['k', 'Küçük'], ['o', 'Orta'], ['b', 'Büyük']], ui.us || 'k')}</div><b>İçinde</b><div class="bar" style="margin:6px 0">${seg('oug', [['gorev', 'Yalnız görevler'], ['hepsi', 'Harita ve görevler'], ['harita', 'Yalnız harita']], ui.ug || 'gorev')}</div><p class="mut">Fareyi pencerede bir görevin üstüne getirince ne istediği ve ne eksik olduğu açılır. Yaptığın işe tıkla, bitti olur. Bulduğun eşyayı + ile say; program çantanı göremez. Scav raidinde görevler yerine toplaman gereken eşyalar çıkar.</p></div><label class="row" style="margin:12px 0">Saydamlık <input type="range" min="30" max="100" step="5" value="${s.saydam}" data-a="osay" aria-label="Saydamlık"> <b>%${s.saydam}</b></label>
  <h3 style="margin-top:16px">Kısayollar</h3>${KIS.filter(([k]) => s.kis[k]).map(([k, n0]) => { const n = KSA(n0), on = k === 'stash' ? s.acik || s.ust || s.fiyat : k === 'fiyat' ? s.fiyat : s.ust, bad = on && s.kot && s.kot.includes(k); return `<div style="margin:12px 0"><b>${n}</b><div class="row" style="margin-top:6px"><select data-a="osel" data-k="${k}" aria-label="${n}">${[...new Set([s.kis[k], ...ADAY[k]])].map(x => opt(x, x, s.kis[k])).join('')}</select><button class="btn" data-a="okis" data-k="${k}">${OY.cap === k ? 'Tuşlara bas…' : 'Kendin belirle'}</button><span class="${bad ? 'hot' : on ? 'ok' : 'mut'}">${bad ? 'Bu tuşu başka program kullanıyor' : on ? 'Hazır' : 'kapalı'}</span></div>${OY.cap === k ? `<p class="mut" style="margin-top:4px">${OY.capMsg || 'Alt, Ctrl ya da Shift ile birlikte bir tuşa bas. F1-F12 tek başına da olur. Vazgeçmek için Esc.'}</p>` : ''}</div>`; }).join('')}
  ${OY.son ? `<h3 style="margin-top:16px">Son fiyat okuması</h3><p class="mut">Okunan: ${esc(OY.son.txt || '-')} → ${esc(OY.son.ad)}</p><img src="${OY.son.url}" alt="Okunan ekran parçası" style="max-width:100%;border-radius:4px">` : ''}
  <h3 style="margin-top:16px">${eL('Raid sayacı', 'Raid timer')}</h3><label class="perk"><input type="checkbox" data-a="ses"${ui.ses === false ? '' : ' checked'}><span><b>${eL('Sesli uyarı', 'Sound alerts')}</b><br><span class="mut">${eL('Run-through süresi dolunca, raidin bitmesine 10 ve 5 dakika kala, Scav hazır olunca ve takım işaret koyunca kısa bir ses çalar.', 'A short sound when the run-through time is over, 10 and 5 minutes before the raid ends, when your Scav is ready and when a teammate pings.')}</span></span></label><p style="margin:8px 0"><label>${eL('Scav bekleme süren (dakika)', 'Your Scav cooldown (minutes)')} <input type="number" min="0" max="600" style="width:90px" data-a="skd" value="${Math.round(scSn(S.mode) / 60)}"></label><br><span class="mut">${eL('Intelligence Center’a göre hesaplanır; Fence itibarın değiştirir, oyundakiyle aynı değilse düzelt.', 'Worked out from your Intelligence Center; Fence reputation changes it, so correct it if the game shows something else.')}</span></p><h3 style="margin-top:16px">Haritada yerin</h3><p>Oyunda ekran görüntüsü alınca (Print Screen) yerin haritada görünür. Kayıtları izle açık olmalı.</p></section></div>`;
}
// Tuş başka programdaysa boşta olan ilk tuşa geçer
const bosTus = async () => { for (const k of [...(OY.st.kot || [])]) for (const x of ADAY[k]) { if (Object.values(OY.st.kis).includes(x)) continue; OY.st = await OY.api.ayar({ kis: { ...OY.st.kis, [k]: x } }); if (!OY.st.kot.includes(k)) { toast(`${KSA(KIS.find(q => q[0] === k)[1])}: yeni kısayol ${x}`); break; } } };
const oset = async (o, kendi) => { OY.st = await OY.api.ayar(o); if (!kendi && OY.st.kot && OY.st.kot.length) await bosTus(); if (tab === 'oyun') vOyun(); };
const kisYaz = (k, v) => { const d = Object.entries(OY.st.kis).find(([a, b]) => a !== k && b === v); if (d) { toast('Bu kısayol zaten başka iş için ayarlı'); vOyun(); return; } oset({ kis: { ...OY.st.kis, [k]: v } }, true); };
// Bir görevin önündekileri de bitmiş sayar
const gorevIsle = (mode, id, s) => {
  const st = S.m[mode], by = TM[mode].by, rec = x => { const t = by[x]; if (!t || st.done[x]) return 0; st.done[x] = 1; delete st.pin[x]; return 1 + (t.q || []).reduce((a, [p, q]) => a + (/complete/.test(q) && !/failed/.test(q) ? rec(p) : 0), 0); };
  const t = by[id]; if (!t) return null;
  if (s === 'bitirdi') { const n = rec(id); return { t, n }; }
  if (s === 'aldi') { const n = (t.q || []).reduce((a, [p, q]) => a + (/complete/.test(q) && !/failed/.test(q) ? rec(p) : 0), 0), y = !st.done[id] && !st.pin[id]; if (!st.done[id]) st.pin[id] = 1; return { t, n: n + (y ? 1 : 0) }; }
  if (s === 'kaybetti') { const y = !!st.pin[id]; delete st.pin[id]; return { t, n: y ? 1 : 0 }; }
};
Object.assign(A, {
  oay: async (k, e) => { await oset({ [k]: e.checked }); }, osay: async (k, e) => { await oset({ saydam: +e.value }); }, osec: async () => { OY.st = await OY.api.sec(); vOyun(); },
  ous: k => { ui.us = k; saveUi(); vOyun(); }, oug: k => { ui.ug = k; saveUi(); vOyun(); }, ohep: () => oset({ acik: true, ust: true, oto: true, fiyat: true }), okis: k => { OY.cap = OY.cap === k ? null : k; OY.capMsg = ''; vOyun(); }, osel: (k, e) => { OY.cap = null; kisYaz(k, e.value); },
  ogec: async () => {
    OY.msg = 'Kayıtlar okunuyor…'; vOyun(); const r = await OY.api.gecmis(); if (!r || r.hata) { OY.msg = 'Kayıtlar okunamadı.'; vOyun(); return; }
    mark(); const P = []; for (const m of ['s', 'r', 'p']) { let b = 0, a = 0; for (const [id, s] of Object.entries(r.G[m])) { const x = gorevIsle(m, id, s); if (x && s === 'bitirdi') b++; if (x && s === 'aldi') a++; } if (b || a) P.push(`${MODE[m]}: ${b} biten, ${a} elindeki görev`); }
    save(); stats(); OY.msg = P.length ? P.join('. ') + '. Aktarıldı.' : 'Kayıtlarda görev bulunamadı.'; vOyun(); toast('Görevler aktarıldı', true);
  }
});
addEventListener('keydown', e => {
  if (!OY.cap) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { OY.cap = null; vOyun(); return; }
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].includes(e.key)) return;
  const c = /^Key([A-Z])$/.exec(e.code) || /^Digit(\d)$/.exec(e.code), n = /^Numpad(\d)$/.exec(e.code), k = c ? c[1] : n ? 'num' + n[1] : /^F\d+$/.test(e.key) ? e.key : { Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Tab: 'Tab', ' ': 'Space' }[e.key]; if (!k) { OY.capMsg = 'Bu tuş kısayol olamıyor, başka bir tuş dene.'; vOyun(); return; }
  const M = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean); if (!M.length && !/^(F\d+|Insert|Home|End|PageUp|PageDown|num\d)$/.test(k)) { OY.capMsg = 'Tek harf olmaz, yazı yazarken de çalışırdı. Alt, Ctrl ya da Shift ile birlikte bas.'; vOyun(); return; }
  const q = OY.cap; OY.cap = null; kisYaz(q, [...M, k].join('+'));
}, true);
// Diğer pencere kaydedince burası da yenilenir
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || !D) return; try { adopt(JSON.parse(e.newValue)); } catch (x) { return; } if (!typing()) UST ? ustCiz() : upd(); });

/* ---------- oyundan gelenler ---------- */
const haritaAc = (k, m) => { let r = false; if (m && S.mode !== m) { S.mode = m; r = true; } if (ui.map !== k) { ui.map = k; ui.dt = 0; ui.sel = null; ui.ly = ''; r = true; OY.me = null; } if (UST) { ustCiz(true); return; } if (r) { saveUi(); if (m) save(); } if (tab !== 'raid') go('raid'); else if (r) vRaid(); stats(); };
const olay = e => {
  if (!D) { setTimeout(() => olay(e), 500); return; }
  if (/^(harita|basla|bitti)$/.test(e.k)) rdOlay(e);
  if (e.k === 'harita' && MAPS[e.v]) { if (UST) { OY.sc = !!e.sc; OY.sl = null; } haritaAc(e.v, e.m); }
  if (e.k === 'yer') { OY.me = e.v; if (!UST) { KON.yer = { x: e.v.x, z: e.v.z, k: RD.k || ui.map, t: Date.now() }; konYaz(); } if (UST || tab === 'raid') { const m = MAPS[ui.map], q = hasPos(m) && loc(m, e.v.x, e.v.z); if (q && !ui.d3) { const b = $('.mapbox').getBoundingClientRect(); M.s = Math.max(M.s, M.min * 3); M.x = b.width / 2 - q[0] * M.w * M.s; M.y = b.height / 2 - q[1] * M.h * M.s; } draw(); } }
  if (UST) { if (e.k === 'fare' && OY.fare) OY.fare(e.v); if (e.k === 'tut') document.documentElement.classList.toggle('tut', !!e.v); return; }
  if (e.k === 'gorev' && e.m) { const r = gorevIsle(e.m, e.v, e.s); if (r && r.n) { save(); upd(); toast(`${r.t.n}: ${{ aldi: 'Görevlerim’e eklendi', bitirdi: 'bitti', kaybetti: 'kaybedildi' }[e.s]}`); } }
  if (e.k === 'mod' && e.v && S.mode !== e.v) { S.mode = e.v; ui.sel = null; save(); render(); }
  if (e.k === 'stash') stOto(e);
  if (e.k === 'oku') Promise.race([oku(e), new Promise(k => setTimeout(() => k({ hata: IN ? 'Reading took too long' : 'Okuma çok uzun sürdü' }), 15000))]).then(r => { if (!e.oto || r.ad) OY.son = { url: e.url, txt: OY.okunan, ad: r.ad || r.hata }; OY.api.sonuc({ ...r, txt: OY.okunan }); if (tab === 'oyun' && !OY.cap) vOyun(); });
};

/* ---------- ekrandan fiyat ---------- */
let WK = null, NM = null, KN = null;
const sade = s => s.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]+/g, '');
const ikili = s => { const g = {}; for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); g[k] = (g[k] || 0) + 1; } return g; };
const benzer = (a, b, la, lb) => { let n = 0; for (const k in a) if (b[k]) n += Math.min(a[k], b[k]); return 2 * n / (la + lb - 2); };
const adlar = () => NM ??= MK.items.flatMap((x, i) => [...new Set([sade(x[1]), sade(x[2] || ''), ''])].filter(s => s.length > 3).map(s => [i, s, ikili(s)]));
const esBul = lines => {
  const T = []; lines.forEach((l, i) => { T.push([l.text, l.d]); const n = lines[i + 1]; if (n) T.push([l.text + ' ' + n.text, Math.min(l.d, n.d)]); }); let best = null;
  for (const [txt, d] of T) { const W = txt.split(/\s+/).filter(Boolean), tam = sade(txt).length; for (let a = 0; a < Math.min(3, W.length); a++) for (let b = W.length; b > Math.max(a, W.length - 3); b--) { const s = sade(W.slice(a, b).join('')); if (s.length < 4) continue; const g = ikili(s); for (const [i, n, h] of adlar()) { if (Math.abs(n.length - s.length) > Math.max(2, n.length * .3)) continue; const v = n === s ? 1 : benzer(g, h, s.length, n.length); if (v < (n.length < 9 ? .88 : .78) || s.length < tam * .6) continue; const p = v + Math.min(n.length, 24) * .006 - Math.min(d, 600) * .0002; if (!best || p > best.p) best = { p, i, v }; } } }
  return best;
};
// Farenin altındaki eşyanın kutusunu çizgilerinden bulur (envanter ızgarası)
const kutu = (D2, W, H, cx, cy, s) => {
  const v = (x, y) => { const i = (y * W + x) * 4; return D2[i] * .3 + D2[i + 1] * .59 + D2[i + 2] * .11; }, h = Math.round(11 * s);
  const cizgi = (n, dik) => { const g = d => { let a = 255, b = 0, t = 0; for (let j = -h; j <= h; j += 1) { const x = dik ? n + d : cx + j, y = dik ? cy + j : n + d; if (x < 0 || y < 0 || x >= W || y >= H) return null; const q = v(x, y); a = Math.min(a, q); b = Math.max(b, q); t += q; } return [a, b, t / (2 * h + 1)]; }; const c = g(0); if (!c || c[1] - c[0] > 12 || c[2] < 45) return false; const o = Math.max(2, Math.round(2 * s)), l = g(-o), r2 = g(o); return !!l && !!r2 && c[2] - Math.min(l[2], r2[2]) > 18 && c[2] - Math.max(l[2], r2[2]) > 8; };
  const git = (p, d, dik, m) => { for (let i = 1; i < m; i++) if (cizgi(p + d * i, dik)) return p + d * i; return null; }, m = Math.round(64 * s * 5.2);
  const R = git(cx, 1, true, m), L = git(cx, -1, true, m), T = git(cy, -1, false, m), B = git(cy, 1, false, m); if (R == null || L == null || T == null || R - L < 40 * s) return null;
  return { x: L + 1, y: T + 1, w: R - L - 1, h: B == null ? 0 : B - T - 1 };
};
// Oyunun fare yanında açtığı siyah ad kutusu: tam eşya adı burada yazar
const ipucu = (D2, W, H, cx, cy, s) => {
  const R = Math.round(48 * s), T = new Uint8Array(W * H), sy = (x, y) => { const i = (y * W + x) * 4; return D2[i] < 3 && D2[i + 1] < 3 && D2[i + 2] < 3; }; let best = null;
  for (let y0 = Math.max(0, cy - R); y0 < Math.min(H, cy + R); y0 += 3) for (let x0 = Math.max(0, cx - R); x0 < Math.min(W, cx + R); x0 += 3) {
    if (T[y0 * W + x0] || !sy(x0, y0)) continue; const Q = [y0 * W + x0]; T[Q[0]] = 1; let n = 0, a = x0, b = x0, c = y0, d = y0;
    while (Q.length) { const i = Q.pop(), x = i % W, y = (i - x) / W; n++; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; for (const [p, q] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (p >= 0 && q >= 0 && p < W && q < H && !T[q * W + p] && sy(p, q)) { T[q * W + p] = 1; Q.push(q * W + p); } }
    const w = b - a + 1, h = d - c + 1; if (w < 34 * s || h < 18 * s || h > 130 * s || n < w * h * .55) continue;
    // kutunun ilk ve son satırı baştan sona siyah olmalı
    let k = 0; for (let x = a; x <= b; x++) k += sy(x, c + 1) + sy(x, d - 1); if (k < w * 1.9) continue; if (!best || n > best.n) best = { x: a, y: c, w, h, n };
  }
  return best;
};
const tamBul = t => { const s = sade(t); if (s.length < 3) return null; const g = ikili(s); let best = null; for (const [i, n, h] of adlar()) { if (Math.abs(n.length - s.length) > Math.max(2, n.length * .25)) continue; const v = n === s ? 1 : benzer(g, h, s.length, n.length); if (v >= (n.length < 9 ? .84 : .8) && (!best || v > best.v)) best = { i, v }; } return best; };
const karis = s => s.replace(/6/g, 'e').replace(/0/g, 'o').replace(/5/g, 's').replace(/[1l]/g, 'i').replace(/8/g, 'b').replace(/2/g, 'z');
const kisaBul = (txt, slot) => {
  const s = sade(txt); if (s.length < 2) return null; const C = []; (KN ??= MK.items.map(x => sade(x[3] || ''))).forEach((n, i) => { if (!n) return; const x = MK.items[i]; const v = n === s ? 1 : n.length > 2 && karis(n) === karis(s) ? .97 : n.length > 5 && s.length > 4 && (n.startsWith(s) || s.startsWith(n)) ? .93 : n.length > 3 && Math.abs(n.length - s.length) < 3 ? benzer(ikili(s), ikili(n), s.length, n.length) : 0; if (v >= .74) C.push([v + (slot && x[4] === slot ? .05 : 0), i]); });
  C.sort((a, b) => b[0] - a[0]); if (!C.length) return null; const t = C.filter(c => c[0] === C[0][0]); return { i: C[0][1], n: t.length, v: C[0][0] };
};
const isci = async () => {
  if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/tess/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const B = new URL('lib/tess/', location.href).href;
  return WK ??= Tesseract.createWorker(['eng', 'tur'], 1, { workerPath: B + 'worker.min.js', corePath: B + 'core', langPath: B + 'dil', workerBlobURL: false, cacheMethod: 'none' }).then(async w => { await w.setParameters({ tessedit_pageseg_mode: '11' }); return w; });
};
// Okuyucu baştan hazır dursun, ilk fiyat beklemesin
if (!UST && OY.api) setTimeout(async () => { try { const s = await OY.api.durum(); if (s && s.fiyat) await isci(); } catch (x) {} }, 6000);
// Eşya ne için lazım: önce elindeki görevler ve hideout'un sıradaki seviyesi
const neIcin = id => {
  const st = me(), N = needs(st, '', 'all'), L = Object.entries(N).filter(([k, r]) => k.split('|').includes(id) && r.n > (st.have[k] || 0)).flatMap(([, r]) => r.src.filter(s => !s.y)), hs = s => { const h = D.hideout.find(h => h.k === s.h); return h && s.t.endsWith(' ' + (lvl(st, h) + 1)); }, sr = s => s.q ? st.pin[s.q] ? 0 : 2 : s.h ? hs(s) ? 1 : 3 : 4;
  L.sort((a, b) => sr(a) - sr(b)); const O = L.slice(0, 4).map(s => ({ t: s.q ? (IN ? 'Task' : 'Görev') : s.h ? 'Hideout' : (IN ? 'Story' : 'Hikâye'), a: s.t + (s.key ? '' : ` ×${nf(s.c)}`), f: !!s.f, s: sr(s) < 2 })); if (L.length > 4) O.push({ t: '', a: `+${L.length - 4} ${IN ? 'more' : 'yer daha'}` }); return O;
};
const oku = async e => {
  OY.okunan = '';
  try {
    if (!MK) return { hata: 'Fiyatlar henüz yüklenmedi' };
    const w = await isci(), im = await createImageBitmap(await (await fetch(e.url)).blob()); const k = Math.max(1, Math.min(3, 2 / (e.sf || 1))), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.filter = 'grayscale(1) invert(1) contrast(1.6)'; x.drawImage(im, 0, 0, c.width, c.height);
    const s = Math.max(.6, Math.min(3, screen.height * (e.sf || 1) / 1080)), c0 = document.createElement('canvas'); c0.width = im.width; c0.height = im.height; const x0 = c0.getContext('2d', { willReadFrequently: true }); x0.drawImage(im, 0, 0);
    const d0 = x0.getImageData(0, 0, im.width, im.height).data, K = kutu(d0, im.width, im.height, Math.round(e.cx), Math.round(e.cy), s); let q = null, kisa = ''; const yedek = {}, ip = ipucu(d0, im.width, im.height, Math.round(e.cx), Math.round(e.cy), s);
    if (ip) {
      await w.setParameters({ tessedit_pageseg_mode: '6' });
      for (const zz of [3, 4]) {
        const z = zz / s, c2 = document.createElement('canvas'); c2.width = ip.w * z + 20; c2.height = ip.h * z + 20; const x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height); x2.imageSmoothingQuality = 'high'; x2.filter = 'grayscale(1) invert(1) contrast(1.7)'; x2.drawImage(im, ip.x, ip.y, ip.w, ip.h, 10, 10, ip.w * z, ip.h * z);
        const t = (await w.recognize(c2)).data.text.trim(); if (t) OY.okunan = kisa = t.replace(/\s+/g, ' '); q = tamBul(t) || t.split('\n').map(tamBul).find(Boolean) || null; if (q) break;
      }
      await w.setParameters({ tessedit_pageseg_mode: '11' });
      // ad kutusu açıkken tahmin yürütme
      if (!q && e.oto && kisa.length > 2) return { hata: 'Listede yok: ' + kisa.slice(0, 24) };
    }
    if (K && !q) {
      const kb = K.h ? Math.round(K.w / (63 * s)) * Math.round(K.h / (63 * s)) : 0, hh = Math.round(16 * s); await w.setParameters({ tessedit_pageseg_mode: '7' });
      // aynı yazıyı birkaç ayarla dener; yalnız açık gri yazı kalır, eşya resmi silinir
      for (const [zz, esik, kat] of [[4, 85, 3.2], [5, 60, 2.2], [3, 110, 4], [6, 95, 2.6]]) {
        const z = zz / s, c1 = document.createElement('canvas'); c1.width = K.w * z + 40; c1.height = hh * z + 40; const x1 = c1.getContext('2d', { willReadFrequently: true }); x1.fillStyle = '#fff'; x1.fillRect(0, 0, c1.width, c1.height); x1.imageSmoothingQuality = 'high'; x1.drawImage(im, K.x, K.y, K.w, hh, 20, 20, K.w * z, hh * z);
        const I = x1.getImageData(20, 20, Math.floor(K.w * z), Math.floor(hh * z)), P = I.data; for (let i = 0; i < P.length; i += 4) { const a = Math.min(P[i], P[i + 1], P[i + 2]), b = Math.max(P[i], P[i + 1], P[i + 2]); P[i] = P[i + 1] = P[i + 2] = b - a > 45 ? 255 : Math.max(0, Math.min(255, 255 - (a - esik) * kat)); } x1.putImageData(I, 20, 20);
        const t = (await w.recognize(c1)).data.text.trim(), kw = t.replace(/[|\][{}~_=]/g, ' ').split(/\s+/).filter(Boolean); if (t.length > 1) kisa ||= t; OY.okunan = kisa;
        for (let i = 0; i < kw.length && !q; i++) { const x = kw.slice(i).join(' '), y = kisaBul(x, kb); if (y && (!i || (y.v >= .97 && sade(x).length > 2)) && (sade(x).length > 2 || (yedek[y.i] = (yedek[y.i] || 0) + 1) > 1) && !(e.oto && kb && MK.items[y.i][4] < 3 && MK.items[y.i][4] !== kb)) q = y; } if (q) break;
      }
      await w.setParameters({ tessedit_pageseg_mode: '11' });
    }
    // Kendiliğinden okumada çevrede envanter ızgarası yoksa bırak; raidde boşuna işlemci yemesin
    if (!K && e.oto && ![[70, 0], [-70, 0], [0, 70], [0, -70], [140, 0], [-140, 0]].some(([a, b]) => kutu(d0, im.width, im.height, Math.round(e.cx + a * s), Math.round(e.cy + b * s), s))) return { hata: 'Envanter yok' };
    if (!q) { const r = await w.recognize(c, {}, { blocks: true, text: false }), L = (r.data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => { const b = l.bbox, px = Math.max(b.x0 - e.cx * k, 0, e.cx * k - b.x1), py = Math.max(b.y0 - e.cy * k, 0, e.cy * k - b.y1); return { text: l.text.trim(), d: Math.hypot(px, py) / k }; }).filter(l => l.text.length > 2 && l.d < (e.oto ? 90 : 170) * s); q = esBul(L); if (q && e.oto && q.v < .9) q = null; }
    if (!q) return { hata: kisa.length > 1 ? (IN ? 'Not in the price list: ' : 'Fiyat listesinde yok: ') + kisa.slice(0, 24) : IN ? 'Could not read the item name' : 'Eşya adı okunamadı' };
    const it = MK.items[q.i], [t, p] = sellOf(it), f = fleaOf(it), n = keepMap()[it[0]] || [];
    return { ad: mn(it) + (q.n > 1 ? (IN ? ` (or ${q.n - 1} similar)` : ` (ya da ${q.n - 1} benzeri)`) : ''), f: f ? `Flea ${nf(f)} ₽` : '', s: p ? `${IN ? 'Sell to' : 'Satış:'} ${D.traders[t]} ${nf(p)} ₽` : IN ? 'traders don’t buy' : 'tüccar almaz', slot: it[4] > 1 ? `${nf(Math.round(valOf(it) / it[4]))} ₽ / slot` : '', lazim: n.map(([a, c]) => IN ? `${a === 'Sana' ? 'You need' : a + ' needs'} ${nf(c)}` : `${a} ${nf(c)} lazım`).join(', '), det: neIcin(it[0]) };
  } catch (x) { return { hata: 'Okuma başlatılamadı' }; }
};

/* ---------- oyun üstü pencere ---------- */
const UB = { k: [260, 160, 12], o: [320, 220, 14], b: [420, 330, 16] };
const ustBoy = () => {
  const [w, h] = UB[ui.us] || UB.k, g = ui.ug || 'gorev', e = document.documentElement; e.dataset.boy = ui.us || 'k'; e.dataset.ic = g; e.style.setProperty('--uw', w + 'px'); e.style.setProperty('--uh', h + 'px');
  const W2 = Math.max(280, w), H2 = Math.min(screen.availHeight - 80, g === 'harita' ? Math.max(300, h) : 640); if (Math.abs(outerWidth - W2) > 2 || Math.abs(outerHeight - H2) > 2) { const x = screenX + outerWidth - W2; try { resizeTo(W2, H2); moveTo(x, screenY); } catch (x2) {} }
};
// Görevin istedikleri: ne yapılacak, elinde kaç var, kaç eksik
const istek = (t, kk) => {
  const st = me(), ver = new Set(t.o.filter(o => o.y === 'giveItem' && o.i).map(o => o.i.join('|'))), A1 = t.o.filter(o => !(o.y === 'findItem' && o.i && ver.has(o.i.join('|')))), here = A1.filter(o => !(o.m || []).length || o.m.includes(kk)), n = A1.filter(o => !here.includes(o) && !st.obj[o.id]).length;
  // aynı eşya birkaç işte gerekiyorsa eldeki sırayla paylaştırılır
  const pay = {}; const say = (k, c, ne, y) => { if (y) return `<div class="es var">${icon(k)}<span>${esc(iname(k))}<small>${ne}: tamam (${nf(c)})</small></span></div>`; const h = Math.min(Math.max(0, (st.have[k] || 0) - (pay[k] || 0)), c); pay[k] = (pay[k] || 0) + c; const ek = c - h; return `<div class="es ${ek ? 'yok' : 'var'}">${icon(k)}<span>${esc(iname(k))}<small>${ne}: ${ek ? `${nf(ek)} eksik (${nf(h)}/${nf(c)})` : `tamam (${nf(c)})`}</small></span><i class="ss"><button data-a="uless" data-k="${k}" aria-label="Azalt"${h ? '' : ' disabled'}>−</button><button data-a="umore" data-k="${k}" aria-label="Artır"${ek ? '' : ' disabled'}>+</button></i></div>`; };
  return here.map(o => { const b = !!st.obj[o.id]; return `<div class="is${b ? ' bit' : ''}"><button class="tk" data-a="uobj" data-k="${o.id}" aria-pressed="${b}"><i></i><span>${esc(od(o))}${o.c > 1 && !o.i ? ` <b>×${nf(o.c)}</b>` : ''}${o.f ? ' <em>FIR</em>' : ''}${o.op ? ' <em>isteğe bağlı</em>' : ''}</span></button>${!b && o.i && !MONEY[o.i[0]] ? say(o.i.join('|'), o.c || 1, ['plantItem', 'mark', 'useItem'].includes(o.y) ? 'Yanında olsun' : 'Teslim', rsv(st, o.i.join('|'), 'o:' + o.id)) : ''}</div>`; }).join('') + kys(t).filter((k, i) => !(t.km && t.km[i]) || t.km[i] === kk).map(k => say(k.join('|'), 1, 'Anahtar')).join('') + (n ? `<p class="dh">+${n} iş başka haritada</p>` : '');
};
// Pencereden işaretleme. Görevi bitirmez; teslim edince oyunun kaydı bitirir.
Object.assign(A, {
  uobj: k => { const st = me(), t = tasks().find(t => t.o.some(o => o.id === k)), o = t.o.find(o => o.id === k), on = !st.obj[k], kul = o.i && !MONEY[o.i[0]] && ['giveItem', 'plantItem', 'mark'].includes(o.y); let al = 0; for (const x of t.o) if (x.id === k || (o.y === 'giveItem' && o.i && x.y === 'findItem' && x.i && x.i.join('|') === o.i.join('|'))) { if (on) st.obj[x.id] = 1; else { al = Math.max(al, st.obj[x.id] - 1 || 0); delete st.obj[x.id]; } } if (kul) { const i = o.i.join('|'), h = st.have; if (on) { const n = rsv(st, i, 'o:' + k) ? 0 : Math.min(h[i] || 0, o.c || 1); if (n) { h[i] -= n; if (!h[i]) delete h[i]; st.obj[k] = 1 + n; } } else if (al) h[i] = (h[i] || 0) + al; } save(); ustCiz(); },
  umore: k => { me().have[k] = (me().have[k] || 0) + 1; save(); ustCiz(); }, uless: k => { const h = me().have; h[k] = Math.max(0, (h[k] || 0) - 1); if (!h[k]) delete h[k]; save(); ustCiz(); }
});
let UH = null;
let uZ = 0, uH = null;
const ustAc2 = id => { clearTimeout(uZ); UH = uH = id; document.querySelectorAll('.plan [data-g]').forEach(e => e.classList.toggle('on', e.dataset.g === id)); const d = $('.plan .det'); if (d) { d.hidden = !id; d.innerHTML = id ? istek(tById(id), ui.map === 'night-factory' ? 'factory' : ui.map) : ''; } };
// Ayrıntı listenin altında sabit durur. Oraya inerken geçilen görevler seçimi değiştirmesin diye kısa bir bekleme var.
const ustUst = id => { if (uH === id) return; clearTimeout(uZ); uH = id; if (id === UH) return; if (id && !UH) ustAc2(id); else uZ = setTimeout(() => ustAc2(id), id ? 260 : 700); };
// Scav raidinde görev yerine toplanacaklar: aktif görevler ve hideout'un sıradaki seviyesi
const lutListe = () => {
  const st = me(), N = needs(st, '', 'next'), val = k => { const x = MK && MK.items[MI[k.split('|')[0]]]; return x ? valOf(x) : 0; }, bak = k => { const r = N[k], g = r.src.some(s => s.q); return r.fir && g ? 0 : g && !r.key ? 1 : g ? 2 : 3; };
  OY.sl ??= Object.keys(N).filter(k => N[k].n > (st.have[k] || 0)).sort((a, b) => bak(a) - bak(b) || val(b) - val(a));
  return OY.sl.filter(k => N[k]).map(k => { const n = N[k].n, h = Math.min(st.have[k] || 0, n); return { k, n, h, ek: n - h, fir: N[k].fir, src: N[k].src.filter(s => !s.y) }; });
};
let UL = null;
const ustLut = k => { if (UL === k) return; UL = k; document.querySelectorAll('.plan [data-l]').forEach(e => e.classList.toggle('on', e.dataset.l === k)); const r = k && lutListe().find(r => r.k === k), el = $('.plan .ld'); if (el) el.innerHTML = r ? `<b>${esc(iname(k))}</b>${r.fir ? ' <em>FIR</em>' : ''}<small class="${r.ek ? 'yok' : 'var'}">${r.ek ? `Eksik: ${nf(r.ek)} (${nf(r.h)}/${nf(r.n)})` : `tamam (${nf(r.n)})`}</small><span>${r.src.slice(0, 3).map(s => esc(s.t)).join(', ')}${r.src.length > 3 ? ` +${r.src.length - 3}` : ''}</span>` : '<span>Tıkla: buldum. Sağ tık: geri al.</span>'; };
const lutCiz = () => {
  const L = lutListe(), k = UL, mx = { k: 42, o: 56, b: 80 }[ui.us || 'k'] || 42; UL = null;
  $('.plan').innerHTML = `<h4>${esc(MN[ui.map])} <u>Scav</u> <span>${L.filter(r => r.ek).length} eşya</span></h4>` + (L.length ? `<div class="lg2">${L.slice(0, mx).map(r => { const x = MK && MK.items[MI[r.k.split('|')[0]]]; return `<button data-a="ulut" data-l="${r.k}" data-k="${r.k}" class="${r.ek ? '' : 'ok2'}${r.fir ? ' fir' : ''}" aria-label="${esc(iname(r.k))}">${icon(r.k)}<s>${esc(String(x && x[3] || (D.items[r.k.split('|')[0]] || [])[2] || '').slice(0, 7))}</s><b>${r.ek ? nf(r.ek) : '✓'}</b></button>`; }).join('')}</div>${L.length > mx ? `<p class="dh">+${L.length - mx}</p>` : ''}<div class="ld"><span>Tıkla: buldum. Sağ tık: geri al.</span></div>` : '<p>Toplanacak bir şey kalmadı.</p>');
  if (k) ustLut(k);
};
A.ulut = k => { const r = lutListe().find(r => r.k === k); if (r && r.ek) A.umore(k); };
if (UST) addEventListener('contextmenu', e => { const b = e.target.closest('[data-l]'); if (!b) return; e.preventDefault(); if (me().have[b.dataset.l]) A.uless(b.dataset.l); });
const ustCiz = full => {
  ui.on = { q: 1, pmc: 1, tr: 0, boss: 0, scav: 0, key: 0, sp: 0, un: 0, pw: 0 }; ui.lt = {}; ui.lg = {}; ui.sel = null; ustBoy();
  if (full || !$('.raid')) vRaid(); else refreshRaid();
  document.documentElement.classList.toggle('scv', !!OY.sc); if (OY.sc) { lutCiz(); return; }
  const NO = gNo(), st = me(), L = mapTasks(ui.map).filter(t => st.pin[t.id]), n = (UB[ui.us] || UB.k)[2], u = UH; UH = uH = null; clearTimeout(uZ);
  $('.plan').innerHTML = `<p class="rz" hidden></p><h4>${esc(MN[ui.map])} <span>${L.length} görev</span></h4>` + (L.length ? L.slice(0, n).map(t => `<div data-g="${t.id}"><p><i class="no">${NO[t.id]}</i><b>${esc(t.n)}</b></p></div>`).join('') + (L.length > n ? `<p class="dh">+${L.length - n}</p>` : '') + '<div class="det" hidden></div>' : '<p>Bu haritada görevin yok.</p>');
  if (u && L.some(t => t.id === u)) ustAc2(u);
};
if (UST) { const bak = (x, y) => { const e = document.elementFromPoint(x, y), g = e && e.closest('[data-g]'), l = e && e.closest('[data-l]'); if (OY.sc) ustLut(l ? l.dataset.l : null); else ustUst(g ? g.dataset.g : e && e.closest('.plan') ? UH : null); const b = !!(document.elementFromPoint(x, y) || document.body).closest('.det [data-a], .lg2 [data-a]'); if (b !== tik && OY.api && OY.api.tik) OY.api.tik(tik = b); }; let tik = false; OY.fare = v => { if (v) bak(v.x, v.y); else { ustUst(null); ustLut(null); tik = false; } }; addEventListener('mousemove', e => bak(e.clientX, e.clientY)); document.documentElement.addEventListener('mouseleave', () => { if (!document.documentElement.classList.contains('tut')) return; ustUst(null); ustLut(null); }); }
if (UST) addEventListener('storage', e => { if (e.key !== KEY + '-ui' || !e.newValue || !D) return; try { const x = JSON.parse(e.newValue); if (x.us !== ui.us || x.ug !== ui.ug || x.vw !== ui.vw) { ui.us = x.us; ui.ug = x.ug; if (x.vw !== '3d') ui.vw = x.vw; ustCiz(true); } } catch (y) {} });
if (UST) { document.documentElement.classList.add('ust'); document.documentElement.dataset.theme = 'dark'; }
if (OY.api) { OY.api.dinle(olay); if (!UST) OY.api.durum().then(async x => { OY.st = x; if (x.kot && x.kot.length) await bosTus(); if (D && tab === 'oyun') vOyun(); }); }

/* ---------- gunsmith ---------- */
let GS = null, gsErr = false;
TABS.splice(TABS.findIndex(t => t[0] === 'hikaye'), 0, ['gunsmith', 'Gunsmith']);
VIEW.gunsmith = () => vGunsmith();
const YUVA = { pistol_grip: 'Kabza', magazine: 'Şarjör', reciever: 'Üst gövde', stock: 'Dipçik', charge: 'Kurma kolu', barrel: 'Namlu', handguard: 'El kundağı', muzzle: 'Namlu ucu', gas_block: 'Gaz bloğu', scope: 'Dürbün', sight_front: 'Arpacık', sight_rear: 'Gez', foregrip: 'Ön kabza', tactical: 'Fener ya da lazer', mount: 'Ray', launcher: 'Alt namlu', bipod: 'Çatal ayak', nvg: 'Gece görüşü', pistol_slide: 'Sürgü', trigger: 'Tetik', hammer: 'Horoz', catch: 'Sürgü mandalı' };
const YEN = { Kabza: 'Pistol grip', 'Şarjör': 'Magazine', 'Üst gövde': 'Receiver', 'Dipçik': 'Stock', 'Kurma kolu': 'Charging handle', Namlu: 'Barrel', 'El kundağı': 'Handguard', 'Namlu ucu': 'Muzzle', 'Gaz bloğu': 'Gas block', 'Dürbün': 'Scope', 'Arpacık': 'Front sight', Gez: 'Rear sight', 'Ön kabza': 'Foregrip', 'Fener ya da lazer': 'Light or laser', Ray: 'Mount', 'Alt namlu': 'Underbarrel', 'Çatal ayak': 'Bipod', 'Gece görüşü': 'Night vision', 'Sürgü': 'Slide', Tetik: 'Trigger', Horoz: 'Hammer', 'Sürgü mandalı': 'Catch', 'Nişangâh': 'Sight' };
const yuvaAd = s => { const x = yuvaTr(s); return IN ? YEN[x] || x : x; };
const yuvaTr = s => { const k = s.replace(/^mod_/, '').replace(/_?\d+$/, ''); return YUVA[k] || (/^mount|rail/.test(k) ? 'Ray' : /^tactical/.test(k) ? YUVA.tactical : /^sight/.test(k) ? 'Nişangâh' : /^stock/.test(k) ? 'Dipçik' : k.replace(/_/g, ' ')); };
const SART = { ergonomics: 'Ergonomi', recoil: 'Geri tepme (toplam)', weight: 'Ağırlık', magazineCapacity: 'Şarjör', effectiveDistance: 'Nişan mesafesi', width: 'En', height: 'Boy', durability: 'Dayanıklılık' }, BIRIM = { weight: ' kg', effectiveDistance: ' m', width: ' kare', height: ' kare', magazineCapacity: ' mermi' }, TUR = { silencer: 'susturucu', 'comb-tact-device': 'fener ya da lazer', foregrip: 'ön kabza' };
const gsAd = i => { const n = GS.n[i]; return n ? (IN ? n[0] : n[1] || n[0]) : '?'; };
const gsIc = i => { const n = GS.i[i]; return n == null ? `<span class="ic" aria-hidden="true" style="background-image:none">${esc((GS.n[i] || [])[2] || '').slice(0, 5)}</span>` : `<span class="ic" aria-hidden="true" style="background-image:url(gicons.webp);background-size:2000% ${GS.r * 100}%;background-position:${n % 20 * 100 / 19}% ${Math.floor(n / 20) * 100 / Math.max(1, GS.r - 1)}%"></span>`; };
const gsAcik = id => !!me().done[id];
// Parçanın kaynakları: tüccar, görevle açılan tüccar, görev ödülü, takas, üretim
const gsKay = i => {
  const k = GS.k[i] || {}, a = k.a || [], od = D.tasks.filter(t => tasks().includes(t) && (t.rw || []).some(r => r[0] === i)), t = k.t || [], u = k.u || [], ac = a.find(q => !q[3]) || a.find(q => gsAcik(q[3])) || a[0];
  return { a, t, u, od, tur: ac ? (ac[3] && !gsAcik(ac[3]) ? 'gorev' : 'tuc') : od.length ? 'odul' : t.length ? 'takas' : u.length ? 'uretim' : 'raid', en: ac || (t.length ? t[0] : null) };
};
const gsYuz = (t, b = 28) => { const n = GS.tu.indexOf(t); return n < 0 ? '' : `<i class="yz" aria-hidden="true" style="width:${b}px;height:${b}px;background-size:${GS.tu.length * 100}% 100%;background-position:${n * 100 / (GS.tu.length - 1)}% 0"></i>`; };
const gsGor = id => { const t = tById(id) || D.tasks.find(t => t.id === id); return t ? `<button class="lk" data-a="gt" data-k="${id}">${esc(t.n)}</button>${me().done[id] ? ' <span class="ok">✓</span>' : ''}` : 'bir görev'; };
// Yuvanın silah resmindeki yeri (yüzde) ve gözün üstte mi altta mı duracağı
const YER = { muzzle: [6, 37, 0], barrel: [14, 37, 0], gas_block: [22, 35, 0], sight_front: [20, 31, 0], handguard: [31, 37, 0], mount: [40, 33, 0], scope: [51, 30, 0], reciever: [50, 36, 0], sight_rear: [56, 31, 0], charge: [61, 35, 0], pistol_slide: [46, 34, 0], foregrip: [30, 43, 1], tactical: [24, 40, 1], bipod: [18, 42, 1], launcher: [30, 44, 1], magazine: [51, 54, 1], trigger: [59, 45, 1], hammer: [66, 38, 1], catch: [60, 39, 1], pistol_grip: [66, 50, 1], stock: [86, 41, 1] };
const YERT = { muzzle: [20, 22, 0], barrel: [27, 23, 0], sight_front: [24, 18, 0], pistol_slide: [48, 21, 0], reciever: [48, 21, 0], sight_rear: [72, 19, 0], scope: [58, 18, 0], mount: [45, 26, 0], tactical: [32, 32, 1], trigger: [48, 38, 1], magazine: [68, 74, 1], pistol_grip: [70, 52, 1], hammer: [78, 25, 1], catch: [60, 28, 1], stock: [74, 60, 1] };
const yuvaK = s => { const k = s.replace(/^mod_/, '').replace(/_?\d+$/, ''); return YER[k] ? k : /^sight/.test(k) ? 'sight_rear' : /^tactical/.test(k) ? 'tactical' : /^stock/.test(k) ? 'stock' : /^scope/.test(k) ? 'scope' : 'mount'; };
const gsDet = (g, [i, a, s, b]) => {
  const K = gsKay(i), k = g.o + i, on = !!(me().gs || {})[k], ge = L => L.map(([en, tr, c, alet]) => `${esc(IN ? en : tr || en)} ×${nf(Math.ceil(c))}${alet ? (IN ? ' (tool, kept)' : ' (alet, harcanmaz)') : ''}`).join(', '), P = [];
  if (b) P.push(`<li><b>Silahla birlikte gelir</b><span>Hazır silahı alırsan ayrıca aramana gerek yok.</span></li>`);
  K.a.slice(0, 3).forEach(q => P.push(`<li>${gsYuz(q[0], 40)}<div><b>${esc(D.traders[q[0]])}, ${IN ? 'loyalty' : 'sadakat'} ${q[1]}</b><span>${nf(q[2])} ₽</span>${q[3] ? `<span>${gsAcik(q[3]) ? 'Açan görev:' : '<em>Önce bu görevi bitir:</em>'} ${gsGor(q[3])}</span>` : ''}</div></li>`));
  K.od.slice(0, 3).forEach(t => P.push(`<li>${gsYuz(t.t, 40)}<div><b>Görev ödülü</b><span>${gsGor(t.id)}</span></div></li>`));
  K.t.slice(0, 2).forEach(q => P.push(`<li>${gsYuz(q[0], 40)}<div><b>${IN ? 'Barter' : 'Takas'}: ${esc(D.traders[q[0]])}, ${IN ? 'loyalty' : 'sadakat'} ${q[1]}</b><span>${ge(q[3])}</span>${q[2] ? `<span>${gsAcik(q[2]) ? 'Açan görev:' : '<em>Önce bu görevi bitir:</em>'} ${gsGor(q[2])}</span>` : ''}</div></li>`));
  K.u.slice(0, 1).forEach(q => P.push(`<li><div><b>${IN ? 'Craft' : 'Üretim'}: ${esc(STN[q[0]] ? STN[q[0]].n : '')} ${q[1]}</b><span>${ge(q[3])}</span>${q[2] ? `<span>${gsAcik(q[2]) ? 'Açan görev:' : '<em>Önce bu görevi bitir:</em>'} ${gsGor(q[2])}</span>` : ''}</div></li>`));
  const x = MK && MK.items[MI[i]]; if (x && fleaOf(x)) P.push(`<li><div><b>Flea Market</b><span>${nf(fleaOf(x))} ₽</span></div></li>`);
  if (!P.length) P.push('<li><div><b>Satan ya da veren yok</b><span>Raidde, silahların üstünde ya da silah kutularında ara.</span></div></li>');
  return `<div class="gdt"><div class="gdb">${gsIc(i)}<div><small>${yuvaAd(s)}${a ? ` <span>(${esc((GS.n[a] || [])[2] || gsAd(a))} üstüne)</span>` : ''}</small><h3>${esc(gsAd(i))}</h3>${g.c.includes(i) ? '<span class="tag h">görev istiyor</span>' : ''}</div>${b ? '' : `<button class="btn${on ? '' : ' p'}" data-a="gal2" data-k="${k}">${on ? 'Almadım yap' : 'Aldım'}</button>`}</div><ul class="kyn">${P.join('')}</ul></div>`;
};
const gsKur = g => {
  const st = me(), AL = st.gs || {}, w = g.w, tb = g.s && g.s.width <= 2, Y = tb ? { ...YER, ...YERT } : YER;
  const sart = Object.entries(g.a).sort((a, b) => (a[0] === 'durability') - (b[0] === 'durability')).map(([k, [op, v]]) => { const s = g.s && g.s[k]; return `<tr><th scope="row">${SART[k] || k}</th><td>${op === '>=' ? 'en az' : 'en çok'} ${nf(v)}${BIRIM[k] || ''}</td><td class="${k === 'durability' ? 'mut' : 'ok'}">${k === 'durability' ? 'hasarsız silah kullan' : s == null ? '' : `✓ ${nf(s)}${BIRIM[k] || ''}`}</td></tr>`; }).join('') + g.k.map(k => `<tr><th scope="row">Takılı olmalı</th><td>${TUR[k] || esc(k)}</td><td class="ok">${g.p ? '✓' : ''}</td></tr>`).join('');
  const bas = `<div><h3>${esc(gsAd(w))}</h3>${g.b ? g.b.slice(0, 1).map(b => `<p class="sah">${gsYuz(b[0])}<span>Silahı satan: <b>${esc(D.traders[b[0]])} ${b[1]}</b>, ${nf(b[2])} ₽</span></p>${b[3] ? `<p>${gsAcik(b[3]) ? 'Açan görev:' : 'Önce bu görevi bitir:'} ${gsGor(b[3])}</p>` : ''}`).join('') : '<p class="mut">Silahı tüccar satmıyor; takas, flea ya da raidden bul.</p>'}`;
  if (!g.p) return `<section class="gk">${bas}</div><div class="scroll"><table class="sr">${sart}</table></div><p class="hot">Bu silah için şartları sağlayan bir kurulum hesaplanamadı. Zorunlu parçalar: ${g.c.map(i => esc(gsAd(i))).join(', ') || 'yok'}.</p></section>`;
  let top = 0, kac = 0, var_ = 0; const TL = {}, GR = new Set(), HU = [[], []];
  const goz = g.p.map((p, n) => { const [i, a, s, b] = p, K = b ? null : gsKay(i), on = !!AL[g.o + i], y = Y[yuvaK(s)]; if (!b) { kac++; if (on) var_++; else if (K.en && K.tur !== 'odul') { const q = K.en; TL[q[0]] = Math.max(TL[q[0]] || 0, q[1]); if (K.tur === 'gorev') GR.add(q[3]); if (K.tur === 'tuc' || K.tur === 'gorev') top += q[2]; if (K.tur === 'takas' && q[2] && !gsAcik(q[2])) GR.add(q[2]); } } return { p, n, K, on, y, i, b, s }; });
  if (g.b) TL[g.b[0][0]] = Math.max(TL[g.b[0][0]] || 0, g.b[0][1]);
  goz.slice().sort((a, b) => a.y[0] - b.y[0]).forEach(z => HU[z.y[2]].push(z)); while (HU[0].length > HU[1].length + 3) { const h = HU[0].findIndex(z => yuvaK(z.s) === 'handguard' || yuvaK(z.s) === 'barrel'), z = HU[0].splice(h < 0 ? 0 : h, 1)[0]; HU[1].push(z); HU[1].sort((a, b) => a.y[0] - b.y[0]); }
  const sec = goz.find(z => g.o + z.i === ui.gz) || goz.find(z => !z.b && !z.on) || goz[0];
  const hucre = z => { const et = z.b ? '<small class="eg">silahla</small>' : z.on ? '<small class="eg ok2">✓ sende</small>' : z.K.en && z.K.tur !== 'odul' ? `<span class="et">${gsYuz(z.K.en[0], 22)}<b>${z.K.en[1]}</b>${z.K.tur === 'takas' ? '<em>takas</em>' : z.K.tur === 'gorev' ? '<em class="kr">görev</em>' : ''}</span>` : `<small class="eg kr">${z.K.tur === 'odul' ? 'görev ödülü' : z.K.tur === 'uretim' ? 'üretim' : 'raidde bul'}</small>`;
    return `<button class="gz${z.b ? ' haz' : ''}${z.on ? ' var' : ''}${g.c.includes(z.i) ? ' zor' : ''}" data-a="gsz" data-k="${g.o + z.i}" data-x="${z.y[0]}" data-y="${z.y[1]}" aria-pressed="${z === sec}" title="${esc(gsAd(z.i))}"><s>${esc((GS.n[z.i] || [])[2] || '')}</s>${gsIc(z.i)}${et}</button>`; };
  return `<section class="gk"><div class="gust">${bas}${Object.keys(TL).length ? `<p class="mut" style="margin-top:12px">Gereken tüccar seviyeleri</p><div class="tls">${Object.entries(TL).map(([t, n]) => `<span>${gsYuz(t, 34)}<b>${esc(D.traders[t])} ${n}</b></span>`).join('')}</div>` : ''}${GR.size ? `<p class="mut" style="margin-top:10px">Önce bitmesi gereken görevler</p><p>${[...GR].map(gsGor).join(', ')}</p>` : ''}</div><div class="scroll"><table class="sr">${sart}</table></div></div>
  <div class="tzg" data-o="${g.o}"><svg aria-hidden="true"></svg><div class="hst">${HU[0].map(hucre).join('')}</div>${GS.sl[w] ? `<img src="silah/${w}.webp" width="512" height="350" alt="${esc(gsAd(w))}" onload="this.closest('.tzg')&&dispatchEvent(new Event('resize'))">` : ''}<div class="hst">${HU[1].map(hucre).join('')}</div></div>
  <p class="row gt"><b>${kac} parça alınacak</b>${var_ ? `<span class="ok">${var_} tanesi sende</span>` : ''}<span class="mut">kalanlar tüccardan yaklaşık ${nf(top)} ₽, silah hariç</span></p>${gsDet(g, sec.p)}
  ${(g.x || []).length ? `<p class="mut" style="margin-top:10px">Hazır silahtan çıkar: ${g.x.map(i => esc(gsAd(i))).join(', ')}.</p>` : ''}</section>`;
};
// Gözlerden silahın üstündeki yerlerine çizgi
const gsCiz = () => document.querySelectorAll('.tzg').forEach(t => {
  const s = t.querySelector('svg'), m = t.querySelector('img'), b = t.getBoundingClientRect(); if (!m) return; const r = m.getBoundingClientRect(); s.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
  s.innerHTML = [...t.querySelectorAll('.gz')].map(e => { const q = e.getBoundingClientRect(), us = q.top < r.top + r.height / 2, x = q.left + q.width / 2 - b.left, y = (us ? q.bottom : q.top) - b.top, X = r.left - b.left + r.width * e.dataset.x / 100, Y = r.top - b.top + r.height * e.dataset.y / 100, k = y + (us ? 12 : -12), on = e.getAttribute('aria-pressed') === 'true'; return `<path d="M${x} ${y}V${k}L${X} ${Y}"${on ? ' class="on"' : e.classList.contains('haz') ? ' class="haz"' : ''}/><circle cx="${X}" cy="${Y}" r="${on ? 5 : 3}"${on ? ' class="on"' : ''}/>`; }).join('');
});
addEventListener('resize', () => { if (tab === 'gunsmith') gsCiz(); });
function vGunsmith() {
  if (!GS) { $('#main').innerHTML = `<p>${gsErr ? 'Gunsmith verisi yüklenemedi. Sayfayı yenile.' : 'Yükleniyor…'}</p>`; if (!gsErr) fetch('gunsmith.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { GS = j; }).catch(() => { gsErr = true; }).finally(() => { if (tab === 'gunsmith') vGunsmith(); }); return; }
  const st = me(), T = {}; GS.g.forEach(g => (T[g.t] ??= []).push(g));
  const L = Object.keys(T).map(tById).filter(Boolean), sr = t => st.done[t.id] ? 2 : st.pin[t.id] ? 0 : 1, no = t => +(/Part (\d+)/.exec(t.n) || [0, 0])[1]; L.sort((a, b) => sr(a) - sr(b) || (a.l || 1) - (b.l || 1) || no(a) - no(b) || a.n.localeCompare(b.n));
  if (!L.length) { $('#main').innerHTML = '<p>Bu modda Gunsmith görevi yok.</p>'; return; }
  const t = L.find(t => t.id === ui.gu) || L[0], old = $('.gl'), y = old ? old.scrollTop : 0, B = ['Elindeki görevler', 'Diğerleri', 'Bitenler'];
  $('#main').innerHTML = `<div class="gv"><div class="gl" tabindex="0" aria-label="Gunsmith görevleri">${B.map((b, n) => { const Q = L.filter(t => sr(t) === n); return Q.length ? `<h4>${b} <span class="cnt">${Q.length}</span></h4>${Q.map(q => `<button data-a="gusec" data-k="${q.id}" aria-pressed="${q === t}"><span>${esc(q.n)}</span><small>${n === 2 ? '✓' : T[q.id].map(g => esc((GS.n[g.w] || [])[2] || '')).join(', ')}</small></button>`).join('')}` : ''; }).join('')}</div>
  <section class="gd2"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h2>${esc(t.n)}</h2><button class="btn" data-a="gt" data-k="${t.id}">Göreve git</button></div><p class="mut" style="margin:4px 0 14px">${esc(D.traders[t.t])}, Sv ${t.l || 1}. Şartları sağlayan en ucuz kurulum, oyunun güncel verisinden hesaplanır. Bir parçaya tıkla, nereden bulacağın altta yazar.</p>${T[t.id].map(gsKur).join('')}</section></div>`;
  const nl = $('.gl'); if (nl) nl.scrollTop = y; gsCiz();
}
Object.assign(A, {
  gusec: k => { ui.gu = k; ui.gn = ''; saveUi(); vGunsmith(); if (innerWidth < 900) $('.gd2').scrollIntoView({ block: 'start' }); },
  gsz: k => { ui.gz = k; keepScroll(vGunsmith); }, gal2: k => { const st = me(); st.gs ??= {}; if (st.gs[k]) delete st.gs[k]; else { st.gs[k] = 1; ui.gz = ''; } save(); keepScroll(vGunsmith); }
});

/* ---------- kendiliğinden eşitlenen takım ---------- */
// Veri takım kurucusunun kendi Firebase veritabanında durur. Bağlantıdaki gizli anahtarla şifrelenir; veritabanında okunur bir şey yazmaz.
const ESK = KEY + '-es', ES = { c: null, at: 0, err: '', kur: false, son: '', iz: '' };
try { ES.c = JSON.parse(localStorage.getItem(ESK) || 'null'); } catch (e) {}
const esU = u => { const m = /^(https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(?:firebaseio\.com|firebasedatabase\.app))(?:\/.*)?$/i.exec(String(u).trim()); return m ? m[1].toLowerCase() : /^http:\/\/localhost:\d+$/.test(u) && window.__ESTEST ? u : ''; };
const esRnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const esSha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), esHex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const esOda = async g => esHex(await esSha('oda:' + g)).slice(0, 40), esAnh = async g => crypto.subtle.importKey('raw', await esSha('anahtar:' + g), 'AES-GCM', false, ['encrypt', 'decrypt']);
const esSifre = async (g, t) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await esAnh(g), new TextEncoder().encode(t))); let s = ''; for (const b of [...iv, ...c]) s += String.fromCharCode(b); return btoa(s); };
const esCoz = async (g, t) => { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await esAnh(g), b.slice(12))); };
const esYaz = () => { try { ES.c ? localStorage.setItem(ESK, JSON.stringify(ES.c)) : localStorage.removeItem(ESK); } catch (e) {} };
const esIst = async (yol, o) => { const r = await fetch(`${ES.c.u}/t/${await esOda(ES.c.g)}${yol}.json${o ? '?print=silent' : ''}`, { cache: 'no-store', signal: AbortSignal.timeout(15000), ...o }); if (r.status === 401 || r.status === 403) throw new Error('izin'); if (!r.ok) throw new Error('sunucu ' + r.status); return o ? null : r.json(); };
const esLink = () => 'RAIDTAKIM1-' + btoa(ES.c.u + '|' + ES.c.g);
const esEsitle = async () => {
  if (!ES.c || !D || UST || ES.mesgul) return; ES.mesgul = true; const c = ES.c;
  try {
    if (S.name.trim()) {
      const js = JSON.stringify(['s', 'r', 'p'].filter(m => m === S.mode || ['done', 'have', 'pin'].some(k => Object.keys(S.m[m][k]).length)).map(payload));
      if (js !== ES.son || Date.now() - (ES.yt || 0) > 6 * 3600e3) { await esIst('/' + c.i, { method: 'PUT', body: JSON.stringify(await esSifre(c.g, JSON.stringify({ t: Date.now(), l: JSON.parse(js) }))) }); ES.son = js; ES.yt = Date.now(); }
    }
    const v = await esIst('') || {}, L = []; if (ES.c !== c) return;
    for (const [i, x] of Object.entries(v)) { if (i === c.i || typeof x !== 'string') continue; try { const o = JSON.parse(await esCoz(c.g, x)); o.l.forEach(p => L.push(fromPayload(p, o.t))); } catch (e) {} }
    const iz = JSON.stringify(L.map(f => [f.n, f.mode, f.at])), yeni = iz !== ES.iz; LV = L; ES.iz = iz; ES.at = Date.now(); ES.err = '';
    if (!typing()) { if (tab === 'takim') vTeam(); else if (yeni) upd(); }
  } catch (e) { ES.err = e.message === 'izin' ? 'izin' : 'ag'; if (tab === 'takim' && !typing()) vTeam(); } finally { ES.mesgul = false; }
};
const ES_KURAL = `{
  "rules": {
    "t": {
      "$oda": {
        ".read": "$oda.length === 40",
        ".write": "$oda.length === 40",
        "$kisi": {
          ".validate": "newData.isString() && newData.val().length < 200000"
        }
      }
    }
  }
}`;
const esKatil = s => { const p = atob(s.trim().slice(11)).split('|'), u = esU(p[0]); if (!u || !/^[a-z2-9]{32}$/.test(p[1] || '')) throw 0; ES.c = { u, g: p[1], i: esRnd(16) }; ES.son = ''; ES.iz = ''; ES.kur = false; esYaz(); esEsitle(); return 'Takıma katıldın'; };
const esHtml = () => {
  if (!RA && !window.__ESTEST) return '';
  const ad = `<input id="nm" placeholder="Oyundaki adın" aria-label="Oyundaki adın" maxlength="24" value="${esc(S.name)}">`;
  if (ES.c) return `<h2>Takım eşitlemesi</h2><p class="${ES.err ? 'hot' : S.name.trim() ? 'ok' : 'hot'}" role="status" style="margin:6px 0 10px">${ES.err === 'izin' ? 'Veritabanı izin vermedi. Kuralları yapıştırıp Publish’e bastın mı?' : ES.err ? 'Veritabanına ulaşılamadı. Yarım dakika sonra yeniden denenecek.' : !S.name.trim() ? 'Arkadaşların seni görsün diye aşağıya oyundaki adını yaz.' : ES.at ? `Açık. Son eşitleme ${new Date(ES.at).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' })}` : 'Bağlanıyor…'}</p>
  <div class="bar">${ad}<button class="btn p" data-a="eslink">Takım bağlantısını kopyala</button><button class="btn" data-a="essimdi">Şimdi eşitle</button><button class="btn" data-a="escik">Takımdan ayrıl</button></div>${ES.err === 'izin' ? '<button class="btn" data-a="eskural">Kuralları kopyala</button>' : ''}<p class="mut">Bağlantıyı yalnız takım arkadaşlarına ver; o bağlantıyı alan herkes takımın ilerlemesini görür ve değiştirebilir.</p>`;
  return `<h2>Takım eşitlemesi</h2><p style="margin:6px 0 12px">Bir kere kurulur, sonra herkesin ilerlemesi yarım dakikada bir kendiliğinden gelir. Arkadaşın kurduysa gönderdiği takım bağlantısını aşağıdaki kutuya yapıştır.</p>${ES.kur ? `<div class="band"><h3>Takımı kur</h3><ol style="margin:8px 0 12px;padding-left:20px"><li>Firebase’de veritabanını aç.</li><li>Rules sekmesine bu kuralları yapıştır, Publish’e bas. <button class="btn" data-a="eskural">Kuralları kopyala</button></li><li>Data sekmesindeki adresi kopyalayıp buraya yapıştır.</li></ol><div class="bar"><input id="esu" placeholder="https://…firebasedatabase.app" aria-label="Veritabanı adresi" style="flex:1 1 260px"><button class="btn p" data-a="eskur">Kur</button></div><p id="eserr" class="hot" role="alert"></p></div>` : '<button class="btn p" data-a="esac">Takım kur</button>'}`;
};
Object.assign(A, {
  esac: () => { ES.kur = true; vTeam(); }, eskural: () => copy(ES_KURAL, 'Kurallar kopyalandı'), eslink: () => copy(esLink(), 'Takım bağlantısı kopyalandı'), essimdi: () => { ES.son = ''; esEsitle(); },
  eskur: async () => { const u = esU($('#esu').value); if (!u) { $('#eserr').textContent = 'Adres firebasedatabase.app ya da firebaseio.com ile bitmeli.'; return; } $('#esu').blur(); ES.c = { u, g: esRnd(32), i: esRnd(16) }; ES.kur = false; ES.son = ES.iz = ''; esYaz(); vTeam(); await esEsitle(); },
  escik: async () => { try { await esIst('/' + ES.c.i, { method: 'DELETE' }); } catch (e) {} ES.c = null; ES.at = 0; ES.err = ''; ES.son = ES.iz = ''; LV = []; esYaz(); vTeam(); toast('Takımdan ayrıldın'); }
});
if (!UST && (RA || window.__ESTEST)) { setTimeout(esEsitle, 4000); setInterval(esEsitle, 30000); }

/* ---------- ekipman ---------- */
let EK = null, ekErr = false;
TABS.splice(TABS.findIndex(t => t[0] === 'gunsmith'), 0, ['ekipman', IN ? 'Gear' : 'Ekipman']);
VIEW.ekipman = () => vEkip();
const eL = (t, e) => IN ? e : t;
const EKT = [['kit', eL('Ucuz kitler', 'Budget kits')], ['mermi', eL('Mermi', 'Ammo')], ['silah', eL('Silah', 'Weapons')], ['zirh', eL('Zırh', 'Armor')], ['plaka', eL('Plaka', 'Plates')], ['kask', eL('Kask', 'Helmets')], ['kulak', eL('Kulaklık', 'Headsets')], ['rig', eL('Göğüslük', 'Rigs')], ['canta', eL('Çanta', 'Backpacks')], ['ilac', eL('İlaç', 'Meds')], ['bomba', eL('Bomba', 'Grenades')], ['diger', eL('Diğer takaslar', 'Other barters')]];
const EKTU = ['54cb50c76803fa8b248b4571', '54cb57776803fa99248b456e', '58330581ace78e27b8b10cee', '5935c25fb3acc3127c3d8cd9', '5a7c2eca46aef81a7ca2145d', '5ac3b934156ae10c4430e83c', '5c0647fdd443bc2504c2d371', '6617beeaa9cfa777ca915b7c'], EKYZ = ['54cb50c76803fa8b248b4571', '54cb57776803fa99248b456e', '579dc571d53a0658a154fbec', '58330581ace78e27b8b10cee', '5935c25fb3acc3127c3d8cd9', '5a7c2eca46aef81a7ca2145d', '5ac3b934156ae10c4430e83c', '5c0647fdd443bc2504c2d371', '638f541a29ffd1183d187f57', '6617beeaa9cfa777ca915b7c'];
const ekYuz = (t, b = 26) => { const n = EKYZ.indexOf(t); return n < 0 ? '' : `<i class="yz" aria-hidden="true" style="width:${b}px;height:${b}px;background-size:1000% 100%;background-position:${n * 100 / 9}% 0"></i>`; };
const ekAd = i => { const n = EK.n[i]; return (IN ? n[0] : n[1] || n[0]).replace(/ (Default|Varsayılan)$/, ''); };
const ekWi = (i, c = '') => { const w = (EK.wx ??= new Map(EK.wl.map((x, n) => [x, n]))).get(i); return w === undefined ? '' : `<span class="ic sil ${c}" aria-hidden="true" style="background-image:url(wicons.webp);background-size:1000% ${EK.wr * 100}%;background-position:${w % 10 * 100 / 9}% ${Math.floor(w / 10) * 100 / Math.max(1, EK.wr - 1)}%"></span>`; };
const ekIc = i => { const w = ekWi(i); if (w) return w; const k = EK.n[i][3]; return `<span class="ic" aria-hidden="true" style="background-image:url(dicons.webp);background-size:2000% ${EK.r * 100}%;background-position:${k % 20 * 100 / 19}% ${Math.floor(k / 20) * 100 / Math.max(1, EK.r - 1)}%"></span>`; };
const ekSv = t => ui.el && ui.el !== 'me' ? +ui.el : ll(t);
// Eşyanın bu seviyede alınabildiği yerler: önce para, sonra takas
const ekAl = (i, hep) => {
  const m = S.mode === 's' ? 's' : 'r', ok = (t, l, g) => hep || (l <= ekSv(t) && (!g || ui.ekg || me().done[g]));
  const a = ((EK.s[m] || {})[i] || []).filter(q => ok(q[0], q[1], q[3])).map(q => ({ t: q[0], l: q[1], r: q[2], g: q[3], c: q[4], p: q[5], n: q[6] })).sort((x, y) => x.r - y.r);
  const b = ui.ekt === false && !hep ? [] : ((EK.t[m] || {})[i] || []).filter(q => ok(q[0], q[1], q[2])).map(q => ({ t: q[0], l: q[1], g: q[2], b: q[3], k: q[4], n: q[5] }));
  return ui.ekt === 'b' && !hep ? b : [...a, ...b];
};
// En ucuz satış ve takaslar birlikte; aynı eşyanın renkleri (ids) da bakılır
const ekHepsi = (i, ids, tam) => { const H = ekAl(i), p = H.find(q => !q.b), T = []; [i, ...(ids || [])].forEach((j, n) => { if (!n || j !== i) ekAl(j).forEach(q => { if (q.b && T.length < 3) T.push([q, j]); }); }); const rk = j => j === i ? '' : (ekAd(j).match(/\(([^)]*)\)\s*$/) || [])[1] || ''; return `<div class="ekyl">${p ? ekYer(p, tam) : ''}${T.map(([q, j]) => ekYer(q, tam, rk(j))).join('')}</div>`; };
const ekFy = q => q.b ? eL('Takas', 'Barter') : q.c === 'RUB' ? `${nf(q.r)} ₽` : `${nf(q.p)} ${q.c === 'USD' ? '$' : '€'}`;
const ekYer = (q, tam, rk = '') => `<div class="eky">${ekYuz(q.t)}<div><b>${ekFy(q)}</b>${rk ? ` (${esc(rk)})` : ''} <span>${esc(D.traders[q.t] || '')} ${q.l}</span>${q.b ? `<small>${q.b.map(([e, t, n]) => `${esc(IN ? e : t || e)} ×${nf(Math.ceil(n))}`).join(', ')}${q.k > 1 ? ` → ×${q.k}` : ''}</small>` : q.c !== 'RUB' ? `<small>${eL('yaklaşık', 'about')} ${nf(q.r)} ₽</small>` : ''}${q.g ? `<small>${me().done[q.g] ? eL('Açan görev:', 'Unlocked by:') : `<em>${eL('Önce görev:', 'Finish first:')}</em>`} ${gsGor(q.g)}</small>` : ''}${tam && q.n && q.n < 20 ? `<small>${eL('tek seferde en çok', 'limit')} ${q.n}</small>` : ''}</div></div>`;
// Mermi puanları: NoFoodAfterMidnight, eft-ammo.com. [hasar, delme, zırh 1-6]. Oyunda merminin değeri değişirse ya da tabloda yoksa kendi hesabımız kullanılır
const EFA = {".300blackoutap":[51,48,"666654"],".300blackoutbcpfmj":[60,30,"666320"],".300blackoutcbj":[58,43,"666653"],".300blackoutm62tracer":[54,36,"666542"],".300blackoutv-max":[72,20,"664310"],".300whisper":[90,14,"642100"],".308melokt":[96,24,"663200"],".308me":[80,42,"666643"],".338lapuamagnumap":[115,79,"666666"],".338lapuamagnumfmj":[122,47,"666655"],".338lapuamagnumtac-x":[196,18,"653100"],".338lapuamagnumucw":[142,32,"666542"],".357magnumfmj":[70,35,"666210"],".357magnumhp":[99,18,"630000"],".357magnumjhp":[88,24,"662000"],".357magnumsp":[108,12,"610000"],".366tkmap-m":[90,42,"666654"],".366tkmeko":[73,30,"666310"],".366tkmfmj":[98,23,"664100"],".366tkmgeksa":[110,14,"630000"],".45acpap":[66,38,"666542"],".45acphydra-shok":[100,13,"630000"],".45acplasermatchfmj":[76,19,"651000"],".45acpmatchfmj":[72,25,"663100"],".45acprip":[130,3,"100000"],".50aecoppersolid":[94,33,"666532"],".50aefmj":[85,40,"666643"],".50aehawkjsp":[122,26,"664100"],".50aejhp":[147,12,"610000"],".50bmghp":[260,34,"666431"],".50bmgm21":[220,45,"666654"],".50bmgm33":[190,56,"666665"],".50bmgm903slap":[160,115,"666666"],"12.7x55mmps12a":[165,10,"600000"],"12.7x55mmps12b":[102,46,"666654"],"12.7x55mmps12":[115,28,"665210"],"12/705.25mmbuckshot":[37,1,"333333"],"12/706.5mmexpressbuckshot":[35,3,"333333"],"12/707mmbuckshot":[39,3,"333333"],"12/708.5mmmagnumbuckshot":[50,2,"333333"],"12/70ap-20armor-piercingslug":[164,37,"666543"],"12/70coppersabotpremierhpslug":[206,14,"631000"],"12/70dualsabotslug":[85,17,"652000"],"12/70ftxcustomliteslug":[183,20,"662000"],"12/70grizzly40slug":[190,12,"620000"],"12/70piranha":[25,24,"665444"],"12/70poleva-3slug":[140,17,"651000"],"12/70poleva-6uslug":[150,20,"662000"],"12/70rip":[265,2,"000000"],"12/70superformancehpslug":[220,5,"000000"],"12/70flechette":[25,31,"666555"],"12/70leadslug":[167,15,"641000"],"12/70makeshift.50bmgslug":[197,26,"665310"],"20/705.6mmbuckshot":[26,1,"333333"],"20/706.2mmbuckshot":[22,2,"333333"],"20/707.3mmbuckshot":[23,3,"333333"],"20/707.5mmbuckshot":[25,3,"333333"],"20/70dangerousgameslug":[143,25,"665310"],"20/70devastatorslug":[198,5,"100000"],"20/70poleva-3slug":[120,14,"620000"],"20/70poleva-6uslug":[135,17,"651000"],"20/70starslug":[154,16,"651000"],"20/70tssarmorpiercingslug":[155,30,"666310"],"20/70flechette":[20,24,"665444"],"23x75mmbarrikadaslug":[192,39,"666644"],"23x75mmshrapnel-10buckshot":[87,11,"643333"],"23x75mmshrapnel-25buckshot":[78,10,"643333"],"23x75mmzvezdaflashbanground":[0,0,"000000"],"4.6x30mmapsx":[35,53,"666665"],"4.6x30mmactionsx":[65,18,"651000"],"4.6x30mmfmjsx":[43,40,"666643"],"4.6x30mmjspsx":[46,32,"666421"],"4.6x30mmsubsonicsx":[52,23,"663000"],"5.45x39mm7n40":[55,42,"666643"],"5.45x39mmbpgs":[48,45,"666654"],"5.45x39mmbsgs":[45,54,"666665"],"5.45x39mmbtgs":[54,37,"666532"],"5.45x39mmfmj":[55,24,"663200"],"5.45x39mmhp":[76,9,"500000"],"5.45x39mmppgs":[51,34,"666431"],"5.45x39mmppbsgsigolnik":[37,62,"666666"],"5.45x39mmprsgs":[70,13,"610000"],"5.45x39mmpsgs":[56,28,"665310"],"5.45x39mmsp":[67,15,"620000"],"5.45x39mmtgs":[59,20,"661000"],"5.45x39mmusgs":[65,17,"651000"],"5.56x45mmfmj":[57,23,"664100"],"5.56x45mmhp":[79,7,"400000"],"5.56x45mmm855a1":[49,44,"666654"],"5.56x45mmm855":[54,31,"665320"],"5.56x45mmm856a1":[52,38,"666532"],"5.56x45mmm856":[60,18,"651000"],"5.56x45mmm995":[42,53,"666665"],"5.56x45mmmk255mod0(rrlp)":[72,11,"610000"],"5.56x45mmmk318mod0(sost)":[53,33,"666421"],"5.56x45mmssaap":[38,57,"666665"],"5.56x45mmwarmageddon":[88,3,"100000"],"5.7x28mml191":[51,38,"666532"],"5.7x28mmr37.f":[98,8,"400000"],"5.7x28mmr37.x":[78,14,"610000"],"5.7x28mmsb193":[52,24,"665210"],"5.7x28mmss190":[47,42,"666643"],"5.7x28mmss197sr":[64,20,"664100"],"5.7x28mmss198lf":[70,17,"641000"],"5.7x28mmss201":[55,30,"666421"],"5.8x42mmdbp191":[53,39,"666532"],"5.8x42mmdbx95":[57,33,"666421"],"5.8x42mmdvc12":[46,52,"666665"],"5.8x42mmdvx12":[48,47,"666655"],"6.8x51mmsigfmj":[80,36,"666542"],"6.8x51mmsighybrid":[72,47,"666655"],"7.62x25mmttakbs":[58,12,"620000"],"7.62x25mmttfmj43":[60,11,"610000"],"7.62x25mmttlrnpc":[66,7,"500000"],"7.62x25mmttlrn":[64,8,"500000"],"7.62x25mmttm855a1":[34,31,"665320"],"7.62x25mmttm856a1":[36,27,"665310"],"7.62x25mmttm995":[32,37,"666543"],"7.62x25mmttpgl":[58,14,"630000"],"7.62x25mmttptgzh":[55,18,"640000"],"7.62x25mmttpstgzh":[50,25,"666410"],"7.62x39mmbpgzh":[58,47,"666654"],"7.62x39mmfmj":[63,26,"664100"],"7.62x39mmhp":[80,15,"641000"],"7.62x39mmmaiap":[53,58,"666665"],"7.62x39mmppgzh":[59,41,"666643"],"7.62x39mmpsgzh":[61,35,"666532"],"7.62x39mmsp":[68,20,"662000"],"7.62x39mmt-45m1gzh":[65,30,"666310"],"7.62x39mmusgzh":[56,29,"665310"],"7.62x51mmbcpfmj":[83,37,"666432"],"7.62x51mmball11longrange":[95,63,"666666"],"7.62x51mmm61":[73,60,"666666"],"7.62x51mmm62tracer":[82,42,"666654"],"7.62x51mmm80a1":[75,55,"666665"],"7.62x51mmm80":[80,43,"666655"],"7.62x51mmm993":[70,65,"666666"],"7.62x51mmtcwsp":[85,30,"666320"],"7.62x51mmultranosler":[105,15,"640000"],"7.62x54mmrbsgs":[72,70,"666666"],"7.62x54mmrbtgzh":[78,55,"666665"],"7.62x54mmrfmj":[84,36,"666532"],"7.62x54mmrhpbt":[102,26,"663100"],"7.62x54mmrlpsgzh":[81,42,"666643"],"7.62x54mmrpsgzh":[84,45,"666655"],"7.62x54mmrsnbgzh":[75,62,"666666"],"7.62x54mmrspbt":[92,31,"665421"],"7.62x54mmrt-46mgzh":[82,41,"666643"],"7.62x54mmrtungstencarbideap":[98,66,"666666"],"9.3x64mm7n33":[108,56,"666655"],"9.3x64mmfmj":[115,44,"666654"],"9.3x64mmsp":[129,37,"666432"],"9x18mmpmbzhtgzh":[53,18,"651000"],"9x18mmpmpgzh":[50,5,"200000"],"9x18mmpmpbmgzh":[40,28,"665100"],"9x18mmpmpptgzh":[59,8,"510000"],"9x18mmpmppegzh":[61,7,"400000"],"9x18mmpmprsgs":[58,6,"300000"],"9x18mmpmpsgsppo":[55,6,"300000"],"9x18mmpmpsogzh":[54,5,"200000"],"9x18mmpmpsv":[69,3,"000000"],"9x18mmpmpstgzh":[50,12,"610000"],"9x18mmpmrg028gzh":[65,13,"620000"],"9x18mmpmsp7gzh":[77,2,"000000"],"9x18mmpmsp8gzh":[67,1,"000000"],"9x18mmpmmpstmgzh":[58,24,"664000"],"9x19mmap6.3":[52,30,"666421"],"9x19mmfmjm882":[56,18,"652000"],"9x19mmgreentracer":[58,14,"631000"],"9x19mmlugercci":[70,10,"620000"],"9x19mmpbpgzh":[44,41,"666543"],"9x19mmpsogzh":[59,10,"620000"],"9x19mmpstgzh":[54,20,"662000"],"9x19mmquakemaker":[85,8,"610000"],"9x19mmrip":[102,2,"000000"],"9x21mm7u4":[53,27,"665310"],"9x21mmbtgzh":[52,32,"666431"],"9x21mmpgzh":[65,18,"630000"],"9x21mmpegzh":[80,15,"620000"],"9x21mmpsgzh":[59,22,"663100"],"9x39mmbpgs":[58,54,"666665"],"9x39mmfmj":[75,17,"652000"],"9x39mmpab-9gs":[62,43,"666654"],"9x39mmsp-5gs":[71,28,"665210"],"9x39mmsp-6gs":[60,48,"666655"],"9x39mmsppgs":[68,35,"666532"]};
const efa = m => m.e ??= (e => e && e[0] === m[2] && e[1] === m[3] ? e[2] : 0)(EFA[EK.n[m[0]][0].toLowerCase().replace(/ /g, '')]);
const ekHes = v => v < .4 ? 6 : v < 2.6 ? 5 : v < 4.8 ? 4 : v < 9 ? 3 : v < 12.7 ? 2 : v < 18 ? 1 : 0, ekPu = (m, c) => efa(m) ? +efa(m)[c - 1] : ekHes(m[6][c - 1][0]);
const ekTah = m => efa(m) ? '' : `<small class="ekf">${eL('tahminimiz, eft-ammo’da yok ya da değeri değişti', 'our estimate: not on eft-ammo, or its stats changed')}</small>`;
const ekKu = (p, e = '') => `<b class="pu p${p}"${e}>${p}</b>`, EKD = ['20+', '13–20', '9–13', '5–9', '3–5', '1–3', eL('1’den az', 'under 1')];
const EKP = [eL('işe yaramaz', 'pointless'), eL('çok zor', 'very poor'), eL('zayıf', 'poor'), eL('idare eder', 'passable'), eL('iyi', 'good'), eL('çok iyi', 'very good'), eL('zırhı deler geçer', 'goes straight through')];
const ekKal = c => calN(c);
const ekMermi = () => {
  const z = Math.max(1, Math.min(6, ui.ekz || 4)), T = EK.o.mermi.filter(m => !/^(40mm|40x46|26x75|20x1mm|Signal|23x75mm Zvezda)/.test(EK.n[m[0]][0])), AL = T.map(m => ({ m, q: ekAl(m[0])[0] })).filter(x => x.q), sr = (a, b) => ekPu(b.m, z) - ekPu(a.m, z) || (z < 6 ? ekPu(b.m, z + 1) - ekPu(a.m, z + 1) : 0) || (z > 1 ? ekPu(b.m, z - 1) - ekPu(a.m, z - 1) : 0) || (a.q.r || 1e9) - (b.q.r || 1e9);
  const gor = `<div class="bar">${seg('ekv', [['en', eL('Alınacak en iyiler', 'Best to buy')], ['tab', eL('Bütün mermiler', 'Full chart')]], ui.ekv === 'tab' ? 'tab' : 'en')}</div>`;
  if (ui.ekv === 'tab') {
    const C = [...new Set(T.map(m => m[1]))].sort((a, b) => ekKal(a).localeCompare(ekKal(b), LOC, { numeric: true })), c = C.includes(ui.ekc) ? ui.ekc : 'Caliber545x39', L = T.filter(m => m[1] === c).sort((a, b) => a[3] - b[3] || b[2] - a[2]);
    const isa = (v, iyi) => v ? `<span class="${(v > 0) === iyi ? 'ok' : 'hot'}">${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%</span>` : '–';
    return `${gor}<div class="bar"><select id="ekc" aria-label="${eL('Kalibre', 'Caliber')}">${C.map(k => opt(k, IN ? ekKal(k).replace('kalibre', 'gauge') : ekKal(k), c)).join('')}</select></div>
    <div class="scroll"><table class="ekt"><thead><tr><th class="name">${eL('Mermi', 'Round')}</th><th>${eL('Hasar', 'Damage')}</th><th>${eL('Delme', 'Pen')}</th>${[1, 2, 3, 4, 5, 6].map(n => `<th class="k">${eL('Zırh', 'Class')} ${n}</th>`).join('')}<th>${eL('Parça­lanma', 'Frag')}</th><th>${eL('Tepme', 'Recoil')}</th><th>${eL('İsabet', 'Accuracy')}</th><th>${eL('Hız', 'Speed')}</th><th class="name">${eL('Nereden', 'Where')}</th></tr></thead><tbody>${L.map(m => { const q = ekAl(m[0])[0], h = q || ekAl(m[0], 1)[0]; return `<tr${q ? '' : ' class="yok"'}><td class="name"><div class="ekn">${ekIc(m[0])}<div><b>${esc(EK.n[m[0]][0])}</b>${ekTah(m)}</div></div></td><td>${m[5] > 1 ? `${m[5]}×` : ''}${m[2]}</td><td><b>${m[3]}</b></td>${[1, 2, 3, 4, 5, 6].map(c => `<td class="k">${ekKu(ekPu(m, c), ` title="${eL('zırhın durdurduğu atış', 'shots the armor stops')}: ${EKD[ekPu(m, c)]}"`)}</td>`).join('')}<td>${m[7]}%</td><td>${isa(m[8], false)}</td><td>${isa(m[9], true)}</td><td>${nf(m[10])}</td><td class="name">${q ? ekHepsi(m[0]) : h ? ekYer(h) : `<span class="mut">${eL('tüccarda yok', 'no trader sells it')}</span>`}</td></tr>`; }).join('')}</tbody></table></div><p class="mut" style="margin-top:8px">${eL('Soluk satırları şu anki tüccar seviyenle alamazsın.', 'Faded rows can’t be bought at the selected trader levels.')}</p>${ekNot()}`;
  }
  const L = [...AL].sort(sr), K = {}; L.forEach(x => { (K[x.m[1]] ??= []).push(x); });
  const kart = x => { const v = ekPu(x.m, z); return `<article class="ekk">${ekIc(x.m[0])}<div class="puk">${ekKu(v)}<small>/6</small></div><h3>${esc(EK.n[x.m[0]][0])}</h3><p>${eL('Zırhın durdurduğu atış:', 'Armor stops')} <b>${EKD[v]}</b>${eL('', ' shots')}<span class="mut"> · ${eL('delme', 'pen')} ${x.m[3]}, ${eL('hasar', 'damage')} ${x.m[5] > 1 ? `${x.m[5]}×` : ''}${x.m[2]}</span></p>${ekTah(x.m)}${ekHepsi(x.m[0])}</article>`; };
  return `${gor}<div class="bar"><span>${eL('Karşındaki zırh', 'Enemy armor')}</span>${seg('ekz', [2, 3, 4, 5, 6].map(n => [String(n), `${eL('Sınıf', 'Class')} ${n}`]), String(z))}</div>
  ${L.length ? `<h2>${eL(`Sınıf ${z} zırha karşı en iyi 8`, `Top 8 against class ${z}`)}</h2><div class="ekg">${L.slice(0, 8).map(kart).join('')}</div>
  <h2 style="margin-top:22px">${eL('Silahına göre: her kalibrenin en iyisi', 'For your gun: best of each caliber')}</h2><div class="scroll"><table class="ekt"><thead><tr><th class="name">${eL('Kalibre', 'Caliber')}</th><th class="name">${eL('Mermi', 'Round')}</th>${[3, 4, 5, 6].map(n => `<th class="k${n === z ? ' sc' : ''}">${eL('Zırh', 'Class')} ${n}</th>`).join('')}<th class="name">${eL('Nereden', 'Where')}</th></tr></thead><tbody>${Object.entries(K).sort((a, b) => sr(a[1][0], b[1][0])).map(([c, [x]]) => `<tr><td class="name"><button class="lk" data-a="ekka" data-k="${c}">${esc(IN ? ekKal(c).replace('kalibre', 'gauge') : ekKal(c))}</button></td><td class="name"><div class="ekn">${ekIc(x.m[0])}<div><b>${esc(EK.n[x.m[0]][0])}</b>${ekTah(x.m)}</div></div></td>${[3, 4, 5, 6].map(n => `<td class="k">${ekKu(ekPu(x.m, n))}</td>`).join('')}<td class="name">${ekHepsi(x.m[0])}</td></tr>`).join('')}</tbody></table></div>` : `<p>${eL('Bu seviyede mermi satan yok.', 'No ammo for sale at these levels.')}</p>`}${ekNot()}`;
};
const ekNot = () => `<details class="ms" style="margin-top:14px"><summary><b>${eL('Puan ne demek?', 'What do the scores mean?')}</b></summary><div class="ekl">${[6, 5, 4, 3, 2, 1, 0].map(n => `<span><b class="pu p${n}">${n}</b> ${EKP[n]}</span>`).join('')}</div><p class="mut">${eL('Puan, zırhın rakip ölene kadar ortalama kaç atışı durdurduğunu anlatır: 6 birden az, 5 1–3, 4 3–5, 3 5–9, 2 9–13, 1 13–20, 0 20’den fazla. Puanlar', 'The score tells how many shots the armor stops on average before the kill: 6 under 1, 5 1–3, 4 3–5, 3 5–9, 2 9–13, 1 13–20, 0 over 20. Scores by')} <a href="https://www.eft-ammo.com/">NoFoodAfterMidnight, eft-ammo.com</a>${eL('’dan alındı', '')} (28.12.2026). ${eL('Tabloda olmayan ya da oyunda değeri değişen mermilerde yanında yazar ve kendi tahminimiz kullanılır. Mesafe ve vurduğun yer sonucu değiştirir.', 'Rounds missing there, or whose stats have changed in game since, are marked and use our own estimate. Distance and hit location change the result.')}</p></details>`;
const ekSat = (i, et, q, rz = '', ids) => `<div class="it ekr" data-eb="${i}">${ekIc(i)}<div><h3>${esc(ekAd(i))}${rz ? ` <span class="tag h">${rz}</span>` : ''}</h3><div class="src">${et.filter(Boolean).map(t => `<span>${t}</span>`).join('')}</div></div>${ekHepsi(i, ids, 1)}</div>`;
const ekYz = v => v ? `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 1000) / 10).toLocaleString(LOC)}%` : '';
const ekMal = { ArmoredSteel: eL('çelik', 'steel'), Ceramic: eL('seramik', 'ceramic'), UHMWPE: eL('polietilen', 'polyethylene'), Titan: eL('titanyum', 'titanium'), Combined: eL('karma', 'combined'), Aluminium: eL('alüminyum', 'aluminium'), Aramid: 'aramid', Glass: eL('cam', 'glass') };
const ekKg = k => `${k.toLocaleString(LOC)} kg`, ekUc = (a, b) => (a.q.r || 1e9) - (b.q.r || 1e9);
// Aynı eşyanın renkleri tek satırda
const ekTek = (L, key) => { const o = new Map(); L.sort(ekUc).forEach(x => { const k = EK.n[x.v[0]][0].replace(/\s*\([^)]*\)\s*$/, '') + '|' + key(x.v); o.has(k) ? (o.get(k).n++, o.get(k).y.push(x.v[0])) : o.set(k, { ...x, n: 0, y: [x.v[0]] }); }); return [...o.values()]; };
const ekRenk = n => n ? eL(`${n} rengi daha var`, `${n} more ${n > 1 ? 'colors' : 'color'}`) : '';
const ekGrup = (L, g, ad, sat, sr) => { const G = {}; L.forEach(x => { (G[g(x.v)] ??= []).push(x); }); return Object.keys(G).sort((a, b) => b - a).map((k, i) => { const Q = G[k].sort(sr || ekUc), u = [...Q].sort(ekUc)[0]; return `<h2${i ? ' style="margin-top:20px"' : ''}>${ad(k)}${i ? '' : ` <span class="ok" style="font-size:15px">${eL('alabildiğin en iyi sınıf', 'best class you can buy')}</span>`}</h2><div class="ekli">${Q.map(x => sat(x, Q.length > 1 && x === u && u.q.r ? eL('en ucuz', 'cheapest') : '')).join('')}</div>`; }).join(''); };
const EKB = {
  silah: [['taarruz', eL('Taarruz tüfeği', 'Assault rifles')], ['karabina', eL('Karabina', 'Carbines')], ['smg', eL('Hafif makineli', 'SMGs')], ['pompali', eL('Pompalı', 'Shotguns')], ['dmr', eL('Nişancı tüfeği', 'Marksman rifles')], ['keskin', eL('Keskin nişancı', 'Sniper rifles')], ['lmg', eL('Makineli', 'Machine guns')], ['tabanca', eL('Tabanca', 'Pistols')], ['bombaatar', eL('Bombaatar', 'Launchers')], ['diger', eL('Diğer', 'Other')], ['govde', eL('Yalnız gövde', 'Bare receivers')]],
  diger: [['kasa', eL('Kasa ve çantalar', 'Cases')], ['anahtar', eL('Anahtar ve kartlar', 'Keys and cards')], ['nisan', eL('Dürbün ve nişangâh', 'Sights and scopes')], ['parca', eL('Silah parçası', 'Weapon parts')], ['sarjor', eL('Şarjör', 'Magazines')], ['yuz', eL('Maske, gözlük, kask parçası', 'Masks, eyewear, helmet parts')], ['ilac', eL('Yiyecek ve iğne', 'Food and stims')], ['bicak', eL('Yakın dövüş', 'Melee')], ['diger', eL('Mermi paketi ve geri kalanı', 'Ammo packs and the rest')]] };
// Bu kalibrede şu an alınabilen en iyi mermi
const ekMer = () => { const z = Math.max(1, Math.min(6, ui.ekz || 4)), o = {}, E = ui.ekt; if (E === 'b') ui.ekt = true; EK.o.mermi.forEach(m => { if (!ekAl(m[0]).length) return; const e = o[m[1]], f = e && (ekPu(m, z) - ekPu(e, z) || m[3] - e[3]); if (!e || f > 0) o[m[1]] = m; }); ui.ekt = E; return c => o[c] ? `${eL('en iyi mermin', 'best ammo')}: ${esc(EK.n[o[c][0]][2] || EK.n[o[c][0]][0])} (${eL('delme', 'pen')} ${o[c][3]})` : `<em class="hot">${eL('mermisini satan yok', 'no ammo for sale')}</em>`; };
const ekBol = (k, L) => {
  if (k === 'silah') L = L.filter(x => !/26x75|20x1mm/.test(x.v[2])).map(x => x.v[9] ? { ...x, v: [x.v[0], 'govde', ...x.v.slice(2)] } : x); const B = EKB[k].filter(([g]) => L.some(x => x.v[1] === g)), c = B.some(b => b[0] === (ui.ekb || {})[k]) ? ui.ekb[k] : 'hep', mr = k === 'silah' && ekMer();
  const sat = x => { const v = x.v; return ekSat(v[0], mr ? [`${esc(IN ? ekKal(v[2]).replace('kalibre', 'gauge') : ekKal(v[2]))}`, v[9] ? `<em class="hot">${eL('dipçik, şarjör gibi parçalar yok, kendin takarsın', 'no stock, magazine or other parts; you add them')}</em>` : `ergo ${v[3]}`, v[4] ? `${eL('tepme', 'recoil')} ${v[4]}` : '', !v[9] && v[5] > 60 ? `${v[5]} ${eL('atış/dk', 'rpm')}` : '', v[6] ? eL('seri atar', 'full auto') : eL('tek tek atar', 'no full auto'), ekKg(v[8]), mr(v[2])] : [], x.q); };
  const ip = `<p class="mut">${eL('Büyük resim ve takılı parçalar için üstüne gel.', 'Hover a gun to see it larger with its parts.')}</p>`;
  return `<div class="bar">${seg('ekb', [['hep', eL('Hepsi', 'All')], ...B.map(([g, a]) => [g, `${a} <small>${L.filter(x => x.v[1] === g).length}</small>`])], c)}</div>${mr ? `<p class="mut">${eL(`Ucuzdan pahalıya, sonra takaslar. Yandaki mermi, seçtiğin tüccar seviyesinde o silaha alabildiğin en iyisi.`, `Cheapest first, then barters. The ammo shown is the best you can buy for that gun at these trader levels.`)}</p>${ip}` : ''}${B.filter(b => c === 'hep' || b[0] === c).map(([g, a], i) => `<h2${i ? ' style="margin-top:20px"' : ''}>${a}</h2><div class="ekli">${L.filter(x => x.v[1] === g).sort((p, q) => ekUc(p, q) || ekAd(p.v[0]).localeCompare(ekAd(q.v[0]))).map(sat).join('')}</div>`).join('')}`;
};
const ekList = k => {
  const L = (EK.o[k] || []).map(v => ({ v, q: ekAl(v[0])[0] })).filter(x => x.q && (k !== 'diger' || ekAl(x.v[0]).some(q => q.b))), bos = `<p>${eL('Bu seviyede satan yok. Takasları ya da görevle açılanları da göstermeyi dene.', 'Nothing for sale at these levels. Try including barters or task-locked items.')}</p>`;
  if (!L.length) return bos;
  if (k === 'silah' || k === 'diger') return ekBol(k, L);
  const sn = c => `${eL('Sınıf', 'Class')} ${c}`;
  if (k === 'zirh') return `<p class="mut">${eL('Sınıf, göğse gelen mermiyi durduran ön korumadır. Plakasız satılanlarda yalnız yumuşak zırh sayılır; plakayı ayrıca takarsın.', 'Class is the front protection for the chest. Armor sold without plates counts its soft armor only; you add plates yourself.')}</p>` + ekGrup(ekTek(L, v => [v[1], v[2], v[3], v[6], v[7]].join()), v => v[1], sn, (x, rz) => { const v = x.v; return ekSat(v[0], [`${eL('ön', 'front')} ${v[1]}`, `${eL('arka', 'back')} ${v[2] || '–'}`, v[3] ? `${eL('yan', 'sides')} ${v[3]}` : eL('yan yok', 'no sides'), v[5] ? (v[6] ? eL('plakalı', 'plates included') : `<em class="hot">${eL('plakasız', 'no plates')}</em>`) : '', v[7] ? `${v[7]} ${eL('göz', 'slots')}` : '', ekKg(v[8]), v[9] ? `${eL('hız', 'speed')} ${ekYz(v[9])}` : '', v[10] ? `ergo ${ekYz(v[10])}` : '', ekRenk(x.n)], x.q, rz, x.y); });
  if (k === 'plaka') { const Y = { on: eL('ön', 'front'), arka: eL('arka', 'back'), iki: eL('ön ya da arka', 'front or back'), yan: eL('yan', 'side') }; return `<p class="mut">${eL('Plaka her zırha uymaz: almadan önce oyunda zırhın plaka yuvasına bak.', 'Not every plate fits every armor: check the plate slot in game before buying.')}</p>` + ekGrup(L, v => v[1], sn, (x, rz) => { const v = x.v; return ekSat(v[0], [Y[v[5]], `${eL('dayanıklılık', 'durability')} ${v[2]}`, ekMal[v[3]] || v[3], ekKg(v[4]), v[6] ? `${eL('hız', 'speed')} ${ekYz(v[6])}` : ''], x.q, rz); }, (a, b) => 'iki on arka yan'.indexOf(a.v[5]) - 'iki on arka yan'.indexOf(b.v[5]) || ekUc(a, b)); }
  if (k === 'kask') { const Y = { ust: eL('tepe', 'top'), arka: eL('ense', 'back'), kulak: eL('kulak', 'ears'), goz: eL('göz', 'eyes'), yuz: eL('yüz', 'face') }; return ekGrup(ekTek(L, v => [v[1], v[3], v[5]].join()), v => v[1], sn, (x, rz) => { const v = x.v; return ekSat(v[0], [`${eL('korur:', 'covers')} ${['ust', 'arka', 'kulak', 'goz', 'yuz'].filter(y => v[3].includes(y)).map(y => Y[y]).join(', ')}`, `${eL('dayanıklılık', 'durability')} ${v[2]}`, ekKg(v[4]), v[5] ? `<em class="hot">${eL('kulaklık takılmaz', 'no headset')}</em>` : '', v[6] === 'High' ? eL('sesi çok kısar', 'muffles sound a lot') : v[6] === 'Low' ? eL('sesi az kısar', 'muffles sound a little') : '', ekRenk(x.n)], x.q, rz, x.y); }, (a, b) => b.v[3].length - a.v[3].length || ekUc(a, b)); }
  const duz = (Q, f) => `<div class="ekli">${Q.map(f).join('')}</div>`;
  if (k === 'kulak') return `<p class="mut">${eL('Duyma mesafesine göre sıralı. Ses tadı kişisel; aynı mesafede ucuz olanı al.', 'Sorted by hearing distance. Sound is a matter of taste; at the same distance, take the cheaper one.')}</p>` + duz(ekTek(L, v => v[1]).sort((a, b) => b.v[1] - a.v[1] || ekUc(a, b)), (x, i) => ekSat(x.v[0], [`${eL('duyma mesafesi', 'hearing distance')} ${ekYz(x.v[1] - 1) || eL('normal', 'normal')}`, ekKg(x.v[2]), ekRenk(x.n)], x.q, i ? '' : eL('en uzağı duyuran', 'hears farthest'), x.y));
  if (k === 'canta' || k === 'rig') { const Q = ekTek(L, v => v[1]).sort((a, b) => b.v[1] - a.v[1] || ekUc(a, b)), pa = Q.filter(x => x.q.r).sort((a, b) => a.q.r / a.v[1] - b.q.r / b.v[1])[0]; return duz(Q, (x, i) => ekSat(x.v[0], [`${x.v[1]} ${eL('göz', 'slots')}`, `${eL('kapladığı yer', 'takes up')} ${x.v[2]}`, ekKg(x.v[3]), ekRenk(x.n)], x.q, i ? x === pa ? eL('göz başına en ucuz', 'cheapest per slot') : '' : eL('en büyük', 'biggest'), x.y)); }
  if (k === 'ilac') { const Y = { LightBleeding: eL('hafif kanama', 'light bleeding'), HeavyBleeding: eL('ağır kanama', 'heavy bleeding'), Fracture: eL('kırık', 'fractures'), LostLimb: eL('kararmış uzuv', 'blacked-out limbs'), Pain: eL('ağrı', 'pain'), Contusion: eL('sersemlik', 'contusion'), DestroyedPart: eL('kararmış uzuv', 'blacked-out limbs'), RadExposure: eL('radyasyon', 'radiation'), Intoxication: eL('zehirlenme', 'toxins') }; return [['kit', eL('İlk yardım', 'First aid kits')], ['tedavi', eL('Kanama ve kırık', 'Bleeding and fractures')], ['ameliyat', eL('Ameliyat', 'Surgery')], ['agri', eL('Ağrı kesici', 'Painkillers')]].map(([t, ad], i) => { const Q = L.filter(x => x.v[1] === t).sort((a, b) => t === 'agri' ? b.v[5] * b.v[2] - a.v[5] * a.v[2] : b.v[2] - a.v[2] || ekUc(a, b)); return Q.length ? `<h2${i ? ' style="margin-top:20px"' : ''}>${ad}</h2>` + duz(Q, x => ekSat(x.v[0], [t === 'kit' ? `${nf(x.v[2])} HP` : `${x.v[2]} ${eL('kullanım', x.v[2] > 1 ? 'uses' : 'use')}`, `${x.v[3]} ${eL('sn', 's')}`, x.v[5] ? `${eL('etkisi', 'lasts')} ${nf(x.v[5])} ${eL('sn', 's')}` : '', x.v[4].length ? `${eL('iyileştirir:', 'treats')} ${x.v[4].map(c => Y[c] || c).join(', ')}` : ''], x.q)) : ''; }).join(''); }
  return duz(L.sort((a, b) => b.v[5] - a.v[5] || ekUc(a, b)), x => ekSat(x.v[0], [x.v[2] ? `${eL('patlama', 'fuse')} ${x.v[2].toLocaleString(LOC)} ${eL('sn', 's')}` : '', x.v[4] ? `${eL('etki', 'radius')} ${x.v[3]}–${x.v[4]} m` : '', x.v[5] ? `${x.v[5]} ${eL('parça', 'fragments')}` : ''], x.q));
};
// Üstüne gelince büyük resim ve parçalar
let EBI = '', EBZ = 0;
const ebKapat = () => { clearTimeout(EBZ); EBI = ''; const e = $('#eb'); if (e) e.hidden = true; };
const ebHtml = i => {
  const w = EK.wl.includes(i), rs = EK.n[i][3] < 0 ? i : EK.l[EK.n[i][3]], v = w && EK.o.silah.find(x => x[0] === i), P = (EK.p[i] || []).map(n => [...EK.pn[n].slice(0, 2), EK.pn[n][2], n]); if (!LP.on && !w && !P.length) return '';
  const ic = !window.raidApp, bn = EK.wl.indexOf(i), im = ic && w ? `<div class="ebr">${ekWi(i, 'bu')}<i class="bs" style="background-image:url(resim/b${Math.floor(bn / 10)}.webp);background-position:${bn % 2 * 100}% ${Math.floor(bn % 10 / 2) * 25}%"></i><img hidden src="resim/b${Math.floor(bn / 10)}.webp" alt="" onload="this.parentNode.classList.add('ok')"></div>` : LP.on ? `<div class="ebr">${w ? ekWi(i, 'bu') : ''}<img src="${`https://assets.tarkov.dev/${i}-${w ? '8x' : '512'}.webp`}" alt="" onload="this.parentNode.classList.add('ok')" onerror="if(!this.dataset.y){this.dataset.y=1;this.src='https://assets.tarkov.dev/${rs}-512.webp'}else this.remove()"></div>` : '';
  return `${im}<h3>${esc(ekAd(i))}</h3>${v && v[9] ? `<p class="hot">${eL('Yalnız gövde: dipçik, şarjör ve diğer parçalar yok.', 'Receiver only: no stock, magazine or other parts.')}</p>` : ''}${P.length ? `<p class="mut">${w ? eL('Takılı parçalar', 'Parts on it') : eL('İçinden çıkanlar', 'Comes with')} (${P.length})</p><ul>${P.map(([j, e, t, n]) => `<li>${ic ? `<i class="pi" style="background-position:${n % 40 * 100 / 39}% ${Math.floor(n / 40) * 100 / Math.max(1, Math.ceil(EK.pn.length / 40) - 1)}%;background-size:4000% ${Math.ceil(EK.pn.length / 40) * 100}%"></i>` : `<img src="https://assets.tarkov.dev/${j}-icon.webp" alt="" onerror="this.style.visibility='hidden'">`}<span>${esc(IN ? e : t || e)}</span></li>`).join('')}</ul>` : ''}`;
};
const ebAc = el => {
  const i = el.dataset.eb; if (!EK || !EK.n[i] || EBI === i) return; const h = ebHtml(i); if (!h) { ebKapat(); return; } let e = $('#eb'); if (!e) { e = document.createElement('div'); e.id = 'eb'; e.setAttribute('role', 'tooltip'); document.body.append(e); }
  EBI = i; e.innerHTML = h; e.hidden = false; const r = el.getBoundingClientRect(), W = e.offsetWidth, H = e.offsetHeight, x = r.right + 10 + W < innerWidth ? r.right + 10 : r.left - 10 - W > 0 ? r.left - 10 - W : Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2)), yan = r.right + 10 + W < innerWidth || r.left - 10 - W > 0;
  const y = yan ? r.top + r.height / 2 - H / 2 : r.bottom + 8 + H < innerHeight ? r.bottom + 8 : r.top - 8 - H > 0 ? r.top - 8 - H : innerHeight - H - 8; e.style.left = x + 'px'; e.style.top = Math.max(8, Math.min(innerHeight - H - 8, y)) + 'px';
};
document.addEventListener('mouseover', e => { if (!matchMedia('(hover:hover)').matches) return; const el = e.target.closest && e.target.closest('[data-eb]'); clearTimeout(EBZ); if (el) { if (EBI !== el.dataset.eb) EBZ = setTimeout(() => el.isConnected && ebAc(el), EBI ? 40 : 160); } else if (EBI) EBZ = setTimeout(ebKapat, 80); });
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-eb]'); if (el && !e.target.closest('button,a') && EBI !== el.dataset.eb) ebAc(el); else if (EBI) ebKapat(); });
addEventListener('scroll', () => { if (EBI) ebKapat(); }, { passive: true }); addEventListener('keydown', e => { if (e.key === 'Escape') ebKapat(); }); addEventListener('hashchange', ebKapat);

// Ucuz kitler: seçimler Gigabeef'in iki videosundan (28 ve 31 Aralık 2026), fiyat ve takaslar oyunun güncel verisinden
const KIT = {
  1: [['5c06c6a80db834001b735491', 1, eL('Sınıf 3, kulakları da korur. GSSh-01 ile takılır, M32 ile takılmaz.', 'Class 3 and covers the ears. Works with the GSSh-01, not with the M32.')],
    ['5b432b965acfc47a8774094e', 1, ''],
    ['64be79e2bf8412471d0d9bcc', 1, eL('Sınıf 3. Para yoksa PACA da pompalı ve tabancaya karşı iş görür. UNTAR’lardan mavi bere (Beret Blue) düşerse aşağıdaki takas çok daha ucuz.', 'Class 3. If money is tight, a PACA still helps against shotguns and pistols. If you find a blue beret on UNTAR, the barter below is far cheaper.'), ['5ab8e4ed86f7742d8e50c7fa', '5648a7494bdc2d9d488b4583']],
    ['6034d0230ca681766b6a0fb5', 1, eL('Çantaya koyunca 6 göz kaplar, içinde 10 göz var: raidde daha iyi göğüslük bulursan bunu çantana at.', 'Takes 6 slots in a backpack but holds 10: when you find a better rig in raid, put this one in your bag.')],
    ['56e33680d2720be2748b4576', 1, eL('2×2 eşya taşıyacaksan VKBO daha iyi: 1 göz az ama iki tane 2×2 sığar.', 'For 2×2 items the VKBO is better: one slot less, but it fits two 2×2 items.'), ['5ab8ee7786f7742d8f33f0b9']],
    ['584149c42459775a77263510', 1, eL('Ucuz, 900 atış/dk. Yanına 30’luk şarjör al (Prapor 1).', 'Cheap and fast at 900 rpm. Get the 30-round magazines too (Prapor 1).')],
    ['573719df2459775a626ccbc2', 120, eL('Sınıf 3’ü deler, sınıf 4’te zorlanır.', 'Gets through class 3, struggles with class 4.')],
    ['5755356824597772cb798962', 2, ''], ['60098af40accd37ef2175f27', 1, eL('Ağır kanamayı hızlı durdurur.', 'Stops heavy bleeding fast.')], ['544fb37f4bdc2dee738b4567', 1, '']],
  2: [['5a7c4850e899ef00150be885', 1, eL('Sınıf 3, kulakları korur ve çoğu kulaklıkla takılır. Alex Green posteri bulursan takas et; posterler Customs ve Reserve’de olur.', 'Class 3, covers the ears and fits most headsets. Trade an Alex Green poster if you find one; look on Customs and Reserve.'), ['5aa7cfc0e5b5b00015693143']],
    ['6033fa48ffd42c541047f728', 1, eL('Army cap bulursan ComTac II takası daha iyi.', 'If you find army caps, the ComTac II barter is better.'), ['5645bcc04bdc2d363b8b4572']],
    ['65765f39526e320fbe0357b1', 1, eL('Sınıf 4. Görev bitmediyse takma bıyıkla Interceptor al ya da yalnız önü ve kasığı sınıf 4 olan 6B3TM’yi takasla.', 'Class 4. If the task is not done, barter fake mustaches for the Interceptor, or the 6B3TM, which is class 4 only on the chest and groin.'), ['657127126d197c216005b402', '5d5d646386f7742797261fd9']],
    ['6034d0230ca681766b6a0fb5', 1, eL('Hâlâ yer kazandırır. Daha çok göz lazımsa bir kutu av kibritiyle Tarzan.', 'Still the best for space. Need more slots? Barter hunting matches for the Tarzan.'), ['5e4abfed86f77406a2713cf7']],
    ['618cfae774bb2d036a049e7c', 1, eL('Lavatory’de: iki Tactical sling bag’den iki Cordura çıkar, her biri bir çanta eder.', 'Lavatory craft: two Tactical sling bags make two Cordura, and each one is a backpack.'), ['67458794e21e5d724e066976']],
    ['59ef24b986f77439987b8762', 1, eL('Workbench 1’de Leatherman ile AKM’ye çevrilir, seri atar hale gelir.', 'At Workbench 1 a Leatherman turns it into a full-auto AKM.')],
    ['59e4cf5286f7741778269d8a', 120, eL('Ucuz, sert vurur, sınıf 4’ü bazen deler.', 'Cheap and hits hard; sometimes gets through class 4.')],
    ['590c661e86f7741e566b646a', 1, eL('Bu sezon Peacekeeper satıyor.', 'Sold by Peacekeeper this season.')], ['60098af40accd37ef2175f27', 1, ''],
    ['5d02778e86f774203e7dedbe', 1, eL('Pahalı ama güvenli kutuda durur, kaybolmaz. Takası çok daha ucuz.', 'Pricey, but it stays in your secure container. The barter is much cheaper.')], ['544fb37f4bdc2dee738b4567', 1, '']]
};
const KITG = [
  [eL('Al', 'Worth buying'), [['59ef24b986f77439987b8762', '59e4cf5286f7741778269d8a', eL('1. seviyenin en iyisi: Workbench 1’de AKM’ye çevir.', 'The best pick at level 1: convert it to an AKM at Workbench 1.')], ['584149c42459775a77263510', '573719df2459775a626ccbc2', eL('Paraya göre en iyisi.', 'Best value for money.')], ['59b81f7386f77421ac688a0a', '', eL('Kontrolü kolay. 61 binlik OKP-7’li olan pek bir şey katmıyor.', 'Easy to control. The 61k OKP-7 version adds little.')], ['5bd05f1186f774572f181678', '', eL('Susturuculu, nişangâhlı, 40’lık şarjörlü gelir. Mermisini raidde bulman lazım (JSP, Streets).', 'Comes with a suppressor, a sight and a 40-round mag. You need to find ammo in raid (JSP, Streets).')]]],
  [eL('Duruma göre', 'Depends'), [['584147732459775a2b6d9f12', '', eL('Yalnız iyi mermi bulduysan (PP, BT ve üstü). Mechanic’teki 17 binlik olan çıplak gövde, parçası yok.', 'Only if you found good ammo (PP, BT or better). The 17k one at Mechanic is a bare receiver without parts.')], ['5c10fcb186f774533e5529ab', '', eL('5.56 isteyen görevler için en ucuz seçenek.', 'The cheapest way to do 5.56 tasks.')], ['5fd2517dbdd50d684f73a474', '5e81f423763d9f754677bf2e', eL('Sınıf 4’te zorlanır.', 'Struggles against class 4.')], ['59dcdbb386f77417b03f350d', '59e4cf5286f7741778269d8a', eL('Yandan dürbün takabilirsin. Tek tek atar.', 'Takes a side-mounted scope. Semi-auto only.')]]]
];
const kitKay = (i, l) => { const m = S.mode === 's' ? 's' : 'r', a = ((EK.s[m] || {})[i] || []).filter(q => q[1] <= l).sort((x, y) => x[2] - y[2])[0], b = ((EK.t[m] || {})[i] || []).filter(q => q[1] <= l && q[0] !== '6617beeaa9cfa777ca915b7c').slice(0, 2); return [a && { t: a[0], l: a[1], r: a[2], g: a[3], c: a[4], p: a[5], n: a[6] }, ...b.map(q => ({ t: q[0], l: q[1], g: q[2], b: q[3], k: q[4], n: q[5] }))].filter(Boolean); };
const kitYer = (i, l) => `<div class="ekyl">${kitKay(i, l).map(q => ekYer(q)).join('') || `<span class="mut">${eL('bu modda satılmıyor', 'not sold in this mode')}</span>`}</div>`;
const ekKit = () => {
  const l = ui.kit === '2' ? 2 : 1, v = (i, n) => { const q = kitKay(i, l).find(q => !q.b); return q ? q.r * n : 0; }, K = KIT[l].filter(x => EK.n[x[0]]), top = K.reduce((a, x) => a + v(x[0], x[1]), 0), mer = i => { const m = EK.o.mermi.find(m => m[0] === i); return m ? `${eL('delme', 'pen')} ${m[3]}, ${eL('hasar', 'damage')} ${m[2]}` : ''; };
  const sat = (i, n, not, alt) => `<div class="it ekr" data-eb="${i}">${ekIc(i)}<div><h3>${esc(ekAd(i))}${n > 1 ? ` ×${n}` : ''}</h3><div class="src">${mer(i) ? `<span>${mer(i)}</span>` : ''}</div>${not ? `<p class="mut">${not}</p>` : ''}</div>${kitYer(i, l)}</div>${(alt || []).filter(j => EK.n[j]).map(j => `<div class="it ekr alt" data-eb="${j}">${ekIc(j)}<div><h3><span class="mut">${eL('ya da', 'or')}</span> ${esc(ekAd(j))}</h3></div>${kitYer(j, l)}</div>`).join('')}`;
  return `<div class="bar">${seg('kit', [['1', eL('Tüccar 1 kiti', 'Trader level 1 kit')], ['2', eL('Tüccar 2 kiti', 'Trader level 2 kit')]], String(l))}</div>${S.mode === 's' ? '' : `<p class="hot">${eL('Bu öneriler sezon için. Diğer modlarda flea açık, fiyat ve takaslar farklı olabilir.', 'These picks are for the season. Other modes have the flea market, and prices and barters can differ.')}</p>`}
  <p><b>${eL('Hepsi parayla yaklaşık', 'All bought with cash, about')} ${nf(Math.round(top / 1000) * 1000)} ₽</b> <span class="mut">${l === 1 ? eL('(şarjör ve maske hariç)', '(without magazines and mask)') : eL('(çanta takasla alınır; CMS’i bir kere alman yeter)', '(the backpack is a barter; you only buy the CMS once)')}</span></p>
  <div class="ekli kitl">${K.map(x => sat(x[0], x[1], x[2], x[3])).join('')}</div>
  <p class="mut" style="margin-top:8px">${eL('Yanına al: UNTAR radio (yoksa UNTAR sana saldırabilir), bazı çıkışlar için GPS, Jaeger 1’den yeşil işaret fişeği, bir balaclava.', 'Also bring: an UNTAR radio (without it UNTAR may shoot you), a GPS for some extracts, green flares from Jaeger 1 and a balaclava.')}</p>
  ${l === 1 ? KITG.map(([a, G]) => `<h2 style="margin-top:22px">${eL('1. seviye silahlar:', 'Level 1 guns:')} ${a}</h2><div class="ekli">${G.filter(x => EK.n[x[0]]).map(([i, m, not]) => `<div class="it ekr" data-eb="${i}">${ekIc(i)}<div><h3>${esc(ekAd(i))}</h3><p class="mut">${not}</p>${m && EK.n[m] ? `<p>${eL('Mermisi:', 'Ammo:')} ${esc(EK.n[m][0])} <span class="mut">(${mer(m)})</span></p>` : ''}</div>${kitYer(i, 1)}</div>`).join('')}</div>`).join('') + `<p class="mut" style="margin-top:8px">${eL('Şimdilik alma: 9A-91 (çok teper, 20’lik şarjör), Saiga-9 ve UZI (Vityaz daha iyi), pompalılar (çoğu kişide sınıf 4 zırh var).', 'Skip for now: the 9A-91 (heavy recoil, 20-round mag), Saiga-9 and UZI (the Vityaz is better) and shotguns (many players wear class 4).')}</p>` : ''}
  <section class="band" style="margin-top:20px"><h2>${eL('Harcamadan önce', 'Before you spend them')}</h2><ul class="sl"><li>${eL('<b>Apollo Soyuz sigarası:</b> End of the Line yolunda 3 Killer’s knife için 12 tane lazım. O iş bitmeden silah ya da zırh takasında harcama.', '<b>Apollo Soyuz cigarettes:</b> you need 12 for the three Killer’s knives on the way to End of the Line. Do not barter them for guns or armor before that.')}</li><li>${eL('<b>Can of green peas:</b> Christmas Dinner görevi FIR istiyor.', '<b>Can of green peas:</b> the Christmas Dinner task wants them found in raid.')}</li><li>${eL('<b>Rye croutons:</b> Jaeger 1’de Scav Vest’e, o da Lavatory’de kumaşa dönüyor; 6B3TM takası için lazım.', '<b>Rye croutons:</b> trade for a Scav Vest at Jaeger 1, which becomes fabric in the Lavatory for the 6B3TM barter.')}</li><li>${eL('<b>DVD drive:</b> Workbench’te devre kartına çevrilir, MP7 takasına gider.', '<b>DVD drives:</b> craft them into circuit boards for the MP7 barter.')}</li></ul>
  <h2 style="margin-top:14px">${eL('İşe yarayan numaralar', 'Handy tricks')}</h2><ul class="sl"><li>${eL('<b>Plakaları bölüştür:</b> arkadaki iyi plakayı başka bir zırhın önüne tak. İki zırhın da önü sınıf 4 olur.', '<b>Split your plates:</b> move the good back plate to the front of another armor, so both have class 4 in front.')}</li><li>${eL('<b>Nut can:</b> Workbench’te Majaica kahve ve düz tornavidayla yapılır. Güvenli kutuda 1 göze 9 göz somun, cıvata, vida ve çivi sığar.', '<b>Nut can:</b> crafted at the Workbench from Majaica coffee and a flat screwdriver. Holds 9 slots of nuts, bolts, screws and nails in one secure container slot.')}</li></ul></section>
  <p class="mut" style="margin-top:10px">${eL('Öneriler Gigabeef’in videolarından:', 'Picks from Gigabeef’s videos:')} <a href="https://www.youtube.com/watch?v=AFFVF_OkZZM">Budget Kits</a>, <a href="https://www.youtube.com/watch?v=3p5_Z34K4VI">LL1 Guns & Ammo</a>. ${eL('Fiyatlar ve takaslar oyunun güncel verisinden.', 'Prices and barters come from current game data.')}</p>`;
};
function vEkip() {
  ebKapat();
  if (!EK) { $('#main').innerHTML = `<p>${ekErr ? eL('Ekipman verisi yüklenemedi. Sayfayı yenile.', 'Gear data could not be loaded. Refresh the page.') : eL('Yükleniyor…', 'Loading…')}</p>`; if (!ekErr) fetch('donanim.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { EK = j; }).catch(() => { ekErr = true; }).finally(() => { if (tab === 'ekipman') vEkip(); }); return; }
  const k = ui.ek === 'kit' || EK.o[ui.ek] ? ui.ek : 'mermi', el = ['1', '2', '3', '4'].includes(ui.el) ? ui.el : 'me';
  $('#main').innerHTML = `<div class="ekip"><div class="bar">${seg('ek', EKT, k)}</div>${k === 'kit' ? ekKit() : `
  <section class="band eks"><div class="bar">${seg('el', [['me', eL('Benim tüccarlarım', 'My traders')], ...[1, 2, 3, 4].map(n => [String(n), `${eL('Hepsi', 'All')} ${n}`])], el)}</div>
  ${el === 'me' ? `<div class="ektu">${EKTU.map(t => `<div role="group" aria-label="${esc(D.traders[t])}">${ekYuz(t, 38)}<div><span>${esc(D.traders[t])}</span><div class="lv">${[1, 2, 3, 4].map(n => `<button data-a="ekll" data-k="${t}|${n}" aria-pressed="${ll(t) === n}" aria-label="${esc(D.traders[t])} ${n}">${n}</button>`).join('')}</div></div></div>`).join('')}</div>` : `<p class="mut">${eL(`Bütün tüccarların ${el}. seviyedeyken ne alabileceğini gösterir; kendi seviyelerin değişmez.`, `Shows what you could buy with every trader at level ${el}; your own levels stay as they are.`)}</p>`}
  <div class="row">${seg('ekt', [['hep', eL('Para ve takas', 'Cash and barters')], ['p', eL('Yalnız para', 'Cash only')], ['b', eL('Yalnız takas', 'Barters only')]], ui.ekt === false ? 'p' : ui.ekt === 'b' ? 'b' : 'hep')}<label class="row"><input type="checkbox" data-a="ekg"${ui.ekg ? ' checked' : ''}>${eL('Görevle açılanlar da olsun', 'Include task-locked')}</label></div></section>
  ${k === 'mermi' ? ekMermi() : ekList(k)}`}</div>`;
}
const ekYen = () => { saveUi(); keepScroll(vEkip); };
Object.assign(A, {
  kit: k => { ui.kit = k; saveUi(); keepScroll(vEkip); }, ek: k => { ui.ek = k; saveUi(); vEkip(); }, el: k => { ui.el = k; ekYen(); }, ekz: k => { ui.ekz = +k; ekYen(); }, ekv: k => { ui.ekv = k; ekYen(); }, ekka: k => { ui.ekc = k; ui.ekv = 'tab'; saveUi(); vEkip(); scrollTo(0, 0); },
  ekt: k => { ui.ekt = k === 'p' ? false : k === 'b' ? 'b' : true; ekYen(); }, ekb: k => { ui.ekb = { ...ui.ekb, [EK.o[ui.ek] ? ui.ek : 'silah']: k }; ekYen(); }, ekg: (k, e) => { ui.ekg = e.checked; ekYen(); }, ekll: k => { const [t, n] = k.split('|'); me().tr[t] = +n; save(); keepScroll(vEkip); }
});
document.addEventListener('change', e => { if (e.target.id === 'ekc') { ui.ekc = e.target.value; ekYen(); } });

/* ---------- raid: sayaç, özet, takımın yeri, hangi harita ---------- */
const RDK = KEY + '-raid', RD = { b: 0, k: '', sc: false, m: '', sk: 0, H: [] };
try { Object.assign(RD, JSON.parse(localStorage.getItem(RDK) || '{}')); } catch (e) {}
if (RD.b && Date.now() - RD.b > 75 * 60000) RD.b = 0;
const rdYaz = () => { if (!UST) try { localStorage.setItem(RDK, JSON.stringify(RD)); } catch (e) {} };
const dk = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const onc = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? eL('şimdi', 'just now') : eL(`${m} dk önce`, `${m} min ago`); };
// Kısa uyarı sesi
let SES = null;
const bip = L => { if (UST || ui.ses === false) return; try { SES ??= new AudioContext(); let t = SES.currentTime + .03; for (const [f, d] of L) { const o = SES.createOscillator(), g = SES.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(SES.destination); o.start(t); o.stop(t + d); t += d * .8; } } catch (e) {} };
const SCB = { s: 14400, r: 1500, p: 1500 };
const scSn = m => { if (ui.skd && ui.skd[m]) return ui.skd[m] * 60; const l = S.m[m].hid['intelligence-center'] || 0; return SCB[m] * (1 - (l >= 1 ? .15 : 0) - (l >= 3 ? .2 : 0)); };
const rzMet = () => {
  const P = [], n = Date.now();
  if (RD.b) { const g = (n - RD.b) / 1000, top = RD.sc ? 0 : ((MAPS[RD.k] || {}).d || 0) * 60; P.push(`${UST ? '' : `<b>${esc(MN[RD.k] || '')}</b> `}<b class="sy">${dk(g)}</b>`); if (g < 420) P.push(`<span class="hot">${eL(`Run-through ${dk(420 - g)} sonra biter`, `Run-through ends in ${dk(420 - g)}`)}</span>`); else P.push(`<span class="ok">${eL('Run-through bitti', 'Run-through over')}</span>`); if (top) P.push(`<span${top - g < 600 ? ' class="hot"' : ''}>${eL('yaklaşık', 'about')} ${dk(top - g)} ${eL('kaldı', 'left')}</span>`); }
  if (!RD.sc && RD.sk > n || RD.sc && !RD.b && RD.sk > n) P.push(`<span>Scav: ${dk((RD.sk - n) / 1000)}</span>`); else if (RD.sk && n - RD.sk < 15 * 60000 && !RD.b) P.push(`<span class="ok">${eL('Scav hazır', 'Scav is ready')}</span>`);
  return P.join('');
};
const rzTik = () => {
  const el = document.querySelectorAll('.rz'), h = rzMet(); el.forEach(e => { if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; e.hidden = !h; } });
  if (UST) return; const n = Date.now(), bir = (k, f) => { RD.u ??= {}; if (!RD.u[k]) { RD.u[k] = 1; rdYaz(); f(); } };
  if (RD.b) { const g = (n - RD.b) / 1000, top = RD.sc ? 0 : ((MAPS[RD.k] || {}).d || 0) * 60; if (g >= 420 && g < 440) bir('r', () => bip([[660, .18], [880, .25]])); if (top) { if (top - g <= 600 && top - g > 580) bir('10', () => bip([[520, .25]])); if (top - g <= 300 && top - g > 280) bir('5', () => bip([[520, .2], [520, .2]])); } }
  if (RD.sk && n >= RD.sk && n - RD.sk < 60000) bir('s', () => { bip([[520, .15], [660, .15], [880, .3]]); toast(eL('Scav hazır', 'Scav is ready')); });
};
const rzKur = () => { if (UST || $('#rzb')) return; const d = document.createElement('div'); d.id = 'rzb'; d.innerHTML = '<div class="w rz" role="timer" hidden></div>'; $('#main').before(d); };
// Kayıtlardan gelen raid olayları (iki pencerede de)
const rdOlay = e => {
  if (!D) return; const t = e.t ? new Date(e.t.replace(' ', 'T')).getTime() || Date.now() : Date.now();
  if (e.k === 'harita') { if (e.eski && RD.b && RD.k === e.v) return; RD.k = e.v; RD.sc = !!e.sc; RD.m = e.m || S.mode; RD.b = 0; rdYaz(); konDur(); }
  if (e.k === 'basla' && RD.k) { if (e.eski && RD.b) return; if (Date.now() - t > 75 * 60000) return; RD.b = t; RD.m = e.m || RD.m || S.mode; RD.u = {}; const st = S.m[RD.m] || me(); RD.s0 = { d: Object.keys(st.done), o: Object.keys(st.obj), h: { ...st.have } }; rdYaz(); konDur(); if (!UST) { ui.oz = 0; rustCiz(); } }
  if (e.k === 'bitti' && RD.b) {
    const s = Math.round((t - RD.b) / 1000), m = RD.m; RD.H = [{ k: RD.k, t: RD.b, s, sc: RD.sc, m, d0: (RD.s0 || {}).d || [], o0: (RD.s0 || {}).o || [], h0: (RD.s0 || {}).h || {} }, ...RD.H.map(({ d0, o0, h0, ...x }) => x)].slice(0, 60);
    if (RD.sc) { RD.sk = t + scSn(m) * 1000; delete (RD.u ??= {}).s; } RD.b = 0; delete RD.s0; rdYaz(); konDur(); if (!UST) { ui.oz = 1; saveUi(); if (tab === 'raid') rustCiz(); else if (!typing()) go('raid'); }
  }
  rzTik();
};
const ozBul = r => { const st = S.m[r.m] || me(), d0 = new Set(r.d0), o0 = new Set(r.o0); return { st, G: D.tasks.filter(t => st.done[t.id] && !d0.has(t.id)), O: Object.keys(st.obj).filter(o => !o0.has(o)), E: Object.entries(st.have).map(([k, n]) => [k, n - (r.h0[k] || 0)]).filter(x => x[1] > 0) }; };
const ozHtml = () => {
  const r = RD.H[0]; if (!ui.oz || !r || !r.d0 || r.m !== S.mode) return '';
  const { st, G, O, E } = ozBul(r), os = new Set(O), bu = mapTasks(r.k).filter(t => st.pin[t.id] && !st.done[t.id]).map(t => [t, t.o.filter(o => (!st.obj[o.id] || os.has(o.id)) && (o.m || []).includes(r.k === 'night-factory' ? 'factory' : r.k))]).filter(x => x[1].length), az = r.s < 420;
  return `<section class="band oz"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h2>${eL('Raid özeti:', 'Raid summary:')} ${esc(MN[r.k] || '')}${r.sc ? ' (Scav)' : ''}</h2><button class="btn" data-a="ozk">${eL('Kapat', 'Close')}</button></div><p class="mut">${dk(r.s)}${az ? ` · <span class="hot">${eL('7 dakikadan kısa: 200 XP toplamadıysan Run Through olabilir', 'under 7 minutes: may count as a Run Through unless you earned 200 XP')}</span>` : ''}</p>
  ${G.length ? `<p class="ok" style="margin-top:8px"><b>${eL('Biten görevler:', 'Tasks finished:')}</b> ${G.map(t => esc(t.n)).join(', ')}</p>` : ''}${E.length ? `<p style="margin-top:6px"><b>${eL('Bulduğun eşyalar:', 'Items found:')}</b> ${E.slice(0, 12).map(([k, n]) => `${esc(iname(k))} ×${nf(n)}`).join(', ')}</p>` : ''}
  ${!r.sc && bu.length ? `<h3 style="margin-top:12px">${eL('Bunlardan yaptığın var mı?', 'Did you do any of these?')}</h3><p class="mut">${eL('Oyun ara hedefleri kayda yazmaz, o yüzden sen işaretle.', 'The game does not log single objectives, so tick them yourself.')}</p>${bu.slice(0, 8).map(([t, L]) => `<p style="margin:8px 0 2px"><b>${esc(t.n)}</b></p><ul class="sl">${L.map(o => `<li><label><input type="checkbox" data-a="obj" data-k="${o.id}"${st.obj[o.id] ? ' checked' : ''}><span>${esc(od(o))}</span></label></li>`).join('')}</ul>`).join('')}` : ''}</section>`;
};
const gecHtml = () => { const H = RD.H.filter(r => r.m === S.mode); if (!H.length) return ''; const P = H.filter(r => !r.sc), o = P.length ? P.reduce((a, r) => a + r.s, 0) / P.length : 0, C = {}; H.forEach(r => { C[r.k] = (C[r.k] || 0) + 1; }); return `<details class="ms"><summary><b>${eL('Son raidlerin', 'Your last raids')}</b> <span class="cnt">${H.length}</span></summary><p class="mut">${P.length ? `${eL('Ortalama raid', 'Average raid')} ${dk(o)}. ` : ''}${eL('En çok:', 'Most played:')} ${Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${esc(MN[k] || k)} ${n}`).join(', ')}</p><ul class="pl">${H.slice(0, 15).map(r => `<li>${esc(MN[r.k] || r.k)}${r.sc ? ' (Scav)' : ''}, ${dk(r.s)} <span class="mut">${new Date(r.t).toLocaleString(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></li>`).join('')}</ul></details>`; };
// Hangi haritaya girelim: takımın elindeki görevlere göre
const hanSay = (st, k) => { const kk = k === 'night-factory' ? 'factory' : k; return tasks().filter(t => st.pin[t.id] && !st.done[t.id] && t.o.some(o => !st.obj[o.id] && !o.op && (o.m || []).includes(kk) && o.m.length <= 3)); };
const hanHtml = () => {
  const st = me(), F = TEAM(), L = D.maps.filter(m => m.k !== 'night-factory').map(m => { const a = hanSay(st, m.k), f = F.map(x => [x.n, hanSay(x.st, m.k)]), ks = new Map(); a.forEach(t => { if (!t.km || t.km.includes(m.k)) kys(t).forEach(k => { if (!k.some(i => st.have[i] || st.have[k.join('|')])) ks.set(k.join('|'), 1); }); }); const or = a.filter(t => f.some(x => x[1].includes(t))).length; return { m, a, f, ks: [...ks.keys()], or, p: a.length + f.reduce((q, x) => q + x[1].length, 0) + or * .5 }; }).filter(x => x.p).sort((a, b) => b.p - a.p);
  if (!L.length) return ''; return `<details class="ms han"${ui.han === false ? '' : ' open'}><summary data-a="han"><b>${eL('Hangi haritaya girelim?', 'Which map next?')}</b></summary><div class="hang">${L.slice(0, 5).map((x, i) => `<button data-a="hanm" data-k="${x.m.k}" aria-pressed="${ui.map === x.m.k}"><b>${esc(x.m.n)}${i ? '' : ` <em>${eL('en iyisi', 'best')}</em>`}</b><span>${eL('Sen', 'You')} ${x.a.length}${x.f.map(([n, q]) => `, ${esc(n)} ${q.length}`).join('')} ${eL('görev', F.length || x.a.length !== 1 ? 'tasks' : 'task')}</span>${x.or ? `<span class="ok">${x.or} ${eL('görev ortak', 'shared')}</span>` : ''}${x.ks.length ? `<span class="hot">${eL('Anahtar eksik:', 'Missing key:')} ${esc(iname(x.ks[0]))}${x.ks.length > 1 ? ` +${x.ks.length - 1}` : ''}</span>` : ''}</button>`).join('')}</div><p class="mut">${eL('Görevlerim’deki görevlere bakar; her yerde yapılabilenler sayılmaz.', 'Counts the tasks in My tasks; ones you can do anywhere are left out.')}</p></details>`;
};
// Goons: oyuncu bildirimleri, açık modun kendi bildirimi (tarkov.dev; eftboss.com da aynısını gösterir)
const GN = { L: {}, at: {}, bad: {}, busy: '' }, GNID = { '56f40101d2720b2a4d8b45d6': 'customs', '5704e3c2d2720bac5b8b4567': 'woods', '5704e4dad2720bb55b8b4567': 'lighthouse', '5704e554d2720bac5b8b456e': 'shoreline', '69af492a4819ea4ba10a69c5': 'icebreaker' }, GNMOD = { s: ['season', 'Season'], r: ['pvp', 'PvP'], p: ['pve', 'PvE'] };
const gnYer = () => D.maps.map(m => [m, S.mode === 's' ? (m.b.find(b => b[0] === 'Knight') || [])[1] : (((D.boss || {})[S.mode] || {})[m.k] || {}).Knight]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
const gnOnce = t => { const d = Math.max(0, Math.round((Date.now() - t) / 60000)), h = Math.floor(d / 60); return d < 60 ? onc(t) : h < 48 ? eL(`${h} saat önce`, h === 1 ? '1 hour ago' : `${h} hours ago`) : eL(`${Math.floor(h / 24)} gün önce`, `${Math.floor(h / 24)} days ago`); };
const gnHtml = () => {
  const m = S.mode, L = GN.L[m], y = gnYer(), ad = k => `<button class="lk" data-a="hanm" data-k="${k}">${esc(MN[k] || k)}</button>`, son = L && L[0], taze = son && Date.now() - son[1] < 3 * 36e5; if (!y.length) return '';
  const dur = !LP.on ? '' : son ? `<p><b>${eL('Son görülen:', 'Last seen:')}</b> ${ad(son[0])}, <span class="${taze ? 'ok' : 'hot'}">${gnOnce(son[1])}</span>${taze ? '' : ` <span class="mut">${eL('(eski, yer değiştirmiş olabilirler)', '(old, they may have moved)')}</span>`}</p>${L.length > 1 ? `<p class="mut">${eL('Ondan önce:', 'Before that:')} ${L.slice(1, 4).map(x => `${esc(MN[x[0]] || x[0])} ${gnOnce(x[1])}`).join(', ')}</p>` : ''}` : `<p class="mut">${GN.bad[m] ? eL('Bildirimlere ulaşılamadı, birazdan yeniden denenecek.', 'Could not get the reports; trying again soon.') : L ? eL('Bu modda yeni bildirim yok.', 'No recent reports in this mode.') : eL('Bildirimler alınıyor…', 'Getting reports…')}</p>`;
  return `<section class="band gn"><h3>Goons <span class="mut">${GNMOD[m][1]}</span></h3>${dur}<p class="mut">${eL('Çıkma şansı:', 'Spawn chance:')} ${y.map(([q, c]) => `${esc(q.n)} ${eL('%' + Math.round(c * 100), Math.round(c * 100) + '%')}`).join(', ')}. <a href="https://eftboss.com/${GNMOD[m][0]}" target="_blank" rel="noopener noreferrer">${eL('eftboss.com’da aç', 'Open eftboss.com')}</a></p></section>`;
};
const gnCiz = () => { const e = $('#gn'); if (e) { const h = gnHtml(); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } } };
const gnAl = async () => {
  const m = S.mode; if (UST || !LP.on || !D || GN.busy || tab !== 'raid' || document.hidden || Date.now() - (GN.at[m] || 0) < 6e5 || Date.now() - (GN.bad[m] || 0) < 12e4) return; GN.busy = m;
  try { const r = await fetch(`https://json.tarkov.dev/${LP.ms[m]}/maps`, { cache: 'no-cache', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw 0; const g = (await r.json()).data.goonReports; if (!Array.isArray(g)) throw 0; GN.L[m] = g.map(x => [GNID[x.map], +x.timestamp]).filter(x => x[0] && x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6); GN.at[m] = Date.now(); GN.bad[m] = 0; } catch (e) { GN.bad[m] = Date.now(); }
  GN.busy = ''; gnCiz();
};
setInterval(() => { if (!D || UST || tab !== 'raid') return; gnCiz(); gnAl(); }, 5000);
const rustCiz = () => { const e = $('#rust'); if (!e || UST) return; e.innerHTML = `<div id="osa" role="group" aria-label="${eL('Oyun saati', 'In-game time')}">${oySaat()}</div>` + ozHtml() + hanHtml() + '<div id="gn"></div>' + gecHtml() + `<div id="kon">${konHtml()}</div>`; gnCiz(); gnAl(); };

/* ---------- takımın yeri ve işaretler ---------- */
// Yer bilgisi ayrı ve küçük bir odada, aynı gizli anahtarla şifreli durur
const KON = { L: {}, es: null, g: '', w: [], yer: null }, KRK = ['#4fb3e8', '#f0b73f', '#c07be6', '#6fcf7c'];
const konOda = async () => esHex(await esSha('yer:' + ES.c.g)).slice(0, 40);
const konAl = async (i, x) => { if (i === ES.c.i) return; if (typeof x !== 'string') { delete KON.L[i]; return; } try { const o = JSON.parse(await esCoz(ES.c.g, x)), e = KON.L[i]; if (!o || typeof o.t !== 'number') return; o.n = String(o.n || '?').slice(0, 24); o.w = (Array.isArray(o.w) ? o.w : []).filter(w => typeof w.x === 'number' && typeof w.z === 'number').slice(-5); const y = o.w.filter(w => Date.now() - w.t < 180000 && !(e && e.w || []).some(q => q.t === w.t)); KON.L[i] = o; if (!UST && y.length && Date.now() - y[y.length - 1].t < 30000) { toast(eL(`${o.n} işaret koydu: ${MN[y[0].k] || ''}`, `${o.n} placed a ping: ${MN[y[0].k] || ''}`)); bip([[990, .12], [990, .2]]); } } catch (e) {} };
const konCiz = () => { const e = $('#kon'); if (e) e.innerHTML = konHtml(); if (tab === 'raid' && $('.pins') && !$('.mapbox.sur')) draw(); };
const konAc = async () => {
  const g = ES.c ? ES.c.g + ES.c.i : ''; if (KON.g === g) return; KON.g = g; if (KON.es) KON.es.close(); KON.es = null; KON.L = {}; if (!g || UST && (ui.ug || 'gorev') === 'gorev') return;
  const s = new EventSource(`${ES.c.u}/t/${await konOda()}.json`); if (KON.g !== g) { s.close(); return; } KON.es = s;
  const al = async e => { let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (!d || !ES.c) return; const p = String(d.path).split('/')[1]; if (!p) { if (e.type === 'put') KON.L = {}; for (const [i, x] of Object.entries(d.data || {})) await konAl(i, x); } else await konAl(p, d.data); konCiz(); };
  s.addEventListener('put', al); s.addEventListener('patch', al);
};
let konZ = 0, konS = '';
const konYaz = () => { if (UST || !ES.c || !S.name.trim()) return; clearTimeout(konZ); konZ = setTimeout(async () => { const c = ES.c; if (!c) return; KON.w = KON.w.filter(w => Date.now() - w.t < 180000); const o = { t: Date.now(), n: S.name.trim(), k: RD.k || ui.map, b: RD.b, sc: RD.sc ? 1 : 0, y: KON.yer, w: KON.w }; const iz = JSON.stringify({ ...o, t: 0 }); if (iz === konS) return; try { await fetch(`${c.u}/t/${await konOda()}/${c.i}.json?print=silent`, { method: 'PUT', body: JSON.stringify(await esSifre(c.g, JSON.stringify(o))), signal: AbortSignal.timeout(10000) }); konS = iz; } catch (e) {} }, 250); };
// Raid durumu değişince: eski yer silinir, takıma haber gider
const konDur = () => { KON.yer = null; konYaz(); };
const konTaze = o => o.y && Date.now() - o.y.t < 20 * 60000, konRenk = i => KRK[Object.keys(KON.L).sort().indexOf(i) % KRK.length];
const konHtml = () => {
  if (!ES.c) return window.raidApp ? `<p class="mut">${eL('Takım kurarsan arkadaşlarının yeri ve işaretleri burada çıkar.', 'Set up a team to see where your friends are and share pings here.')} <button class="lk" data-a="tab" data-k="takim">${eL('Takım sekmesi', 'Team tab')}</button></p>` : '';
  const L = Object.entries(KON.L).filter(([, o]) => Date.now() - o.t < 90 * 60000); return `<p class="konl">${L.map(([i, o]) => `<span><i style="background:${konRenk(i)}"></i><b>${esc(o.n)}</b> ${o.b && Date.now() - o.b < 75 * 60000 ? `${esc(MN[o.k] || '')}${o.sc ? ' (Scav)' : ''}, ${Math.max(0, Math.round((Date.now() - o.b) / 60000))} ${eL('dk', 'min')}` : eL('raidde değil', 'not in a raid')}${konTaze(o) ? `, ${eL('yeri', 'seen')} ${onc(o.y.t)}` : ''}${o.b && MAPS[o.k] && o.k !== ui.map ? ` <button class="lk" data-a="hanm" data-k="${o.k}">${eL('haritasını aç', 'open map')}</button>` : ''}</span>`).join('') || `<span class="mut">${eL('Arkadaşların program açıkken raide girince burada görünür.', 'Friends show up here when they enter a raid with the app running.')}</span>`}</p><p class="mut">${eL('Yerin, oyunda ekran görüntüsü alınca paylaşılır. Haritada sağ tık: takıma işaret koy.', 'Your position is shared when you take a screenshot in game. Right-click the map to ping your team.')}</p>`;
};
const konPin = (at, k) => {
  const P = [], ay = (a, b) => a === b || a === 'night-factory' && b === 'factory' || a === 'factory' && b === 'night-factory', koy = (x, z, h) => { const s = at(x, z); if (s) P.push(h(s)); };
  const isr = (w, n, r) => { if (Date.now() - w.t < 180000 && ay(w.k, k)) koy(w.x, w.z, s => `<span class="ping" style="left:${s[0].toFixed(0)}px;top:${s[1].toFixed(0)}px;--r:${r}"><b>${esc(n)}</b></span>`); };
  Object.entries(KON.L).forEach(([i, o]) => { const r = konRenk(i); if (konTaze(o) && ay(o.y.k, k)) koy(o.y.x, o.y.z, s => `<span class="ark${Date.now() - o.y.t > 180000 ? ' eski' : ''}" style="left:${s[0].toFixed(0)}px;top:${s[1].toFixed(0)}px;--r:${r}" title="${esc(onc(o.y.t))}"><b>${esc(o.n)}</b></span>`); o.w.forEach(w => isr(w, o.n, r)); });
  KON.w.forEach(w => isr(w, eL('sen', 'you'), '#fff')); return P.join('');
};
// Ekran noktasından oyun koordinatı (haritanın dönüşümünü sayısal olarak tersine çevirir)
const tersi = (m, a, b) => { let x = 0, z = 0; for (let i = 0; i < 40; i++) { const q = loc(m, x, z), h = .5, qx = loc(m, x + h, z), qz = loc(m, x, z + h), A1 = (qx[0] - q[0]) / h, B1 = (qz[0] - q[0]) / h, C1 = (qx[1] - q[1]) / h, D1 = (qz[1] - q[1]) / h, t = A1 * D1 - B1 * C1, e = a - q[0], f = b - q[1]; if (!t || !isFinite(t)) return null; const dx = (D1 * e - B1 * f) / t, dz = (A1 * f - C1 * e) / t; x += dx; z += dz; if (Math.hypot(dx, dz) < .05) return Math.abs(x) < 3000 && Math.abs(z) < 3000 ? { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 } : null; } return null; };
document.addEventListener('contextmenu', e => {
  const b = e.target.closest && e.target.closest('.mapbox'); if (!b || UST || tab !== 'raid') return; e.preventDefault(); if (ui.d3) return; const m = MAPS[ui.map];
  if (!ES.c) { toast(eL('İşaret koymak için önce Takım sekmesinden takım kur', 'Set up a team on the Team tab to place pings')); return; } if (!S.name.trim()) { toast(eL('Önce Takım sekmesinde adını yaz', 'Enter your name on the Team tab first')); return; }
  if (ui.d3 || isPh(m) && !PH(m).H) { toast(eL('Bu görünümde işaret konmuyor, 2D haritaya geç', 'Pings do not work in this view; switch to the 2D map')); return; }
  const r = b.getBoundingClientRect(), p = tersi(m, (e.clientX - r.left - b.clientLeft - M.x) / (M.w * M.s), (e.clientY - r.top - b.clientTop - M.y) / (M.h * M.s)); if (!p) return;
  KON.w = [...KON.w.slice(-4), { ...p, k: ui.map, t: Date.now() }]; konYaz(); draw(); bip([[990, .1]]);
});
Object.assign(A, {
  ozk: () => { ui.oz = 0; saveUi(); rustCiz(); }, han: () => { ui.han = ui.han === false; saveUi(); }, hanm: k => { haritaAc(k); $('.mapbox') && $('.mapbox').scrollIntoView({ block: 'nearest' }); },
  ses: (k, e) => { ui.ses = e.checked; saveUi(); if (e.checked) bip([[660, .15], [880, .2]]); }, skd: (k, e) => { ui.skd = { ...ui.skd, [S.mode]: Math.max(0, +e.value || 0) }; saveUi(); }
});
addEventListener('storage', e => { if (e.key === RDK && e.newValue && UST) try { const { b, k, sc, m, sk } = JSON.parse(e.newValue); Object.assign(RD, { b, k, sc, m, sk }); rzTik(); } catch (x) {} });
setInterval(() => { if (!D) return; rzKur(); rzTik(); konAc(); }, 1000); setInterval(() => { if (D && (Object.keys(KON.L).length || KON.w.length)) konCiz(); }, 15000);

/* ---------- stash tarama ---------- */
// Ekran görüntüsünden ızgarayı bulur, eşyaları ayırır, kısa adları okur. Görüntü bilgisayardan çıkmaz.
const STS = { S: [], n: 0, t: 0, is: '', acik: false, h: '' };
const stIzgara = (d, W, H) => {
  // çizgi rengi: mavimsi gri
  const cz = i => { const r = d[i], g = d[i + 1], b = d[i + 2]; return r > 62 && r < 96 && g - r > 3 && g - r < 26 && b >= g && b - g < 22 && b - r > 4; };
  const X = new Float32Array(W), Y = new Float32Array(H), x1 = Math.floor(W * .3); for (let y = 0; y < H; y += 2) for (let x = x1; x < W; x++) if (cz((y * W + x) * 4)) X[x]++;
  const bul = (A, n0, n1, P0, P1, az) => { let best = null; for (let p = P0; p <= P1; p += .25) for (let o = n0; o < n0 + p; o++) { let run = 0, top = 0, bos = 0, bas = o, bb = o, bt = 0, bn = 0; for (let k = 0; o + k * p < n1; k++) { const q = Math.round(o + k * p), v = Math.max(A[q] || 0, A[q - 1] || 0, A[q + 1] || 0); if (v > az) { if (!run) bas = o + k * p; run += 1 + bos; bos = 0; top += v; if (run > bn || run === bn && top > bt) { bn = run; bt = top; bb = bas; } } else if (run && bos < 2) bos++; else { run = 0; top = 0; bos = 0; } } if (bn >= 6 && (!best || bt > best.t)) best = { p, o: bb, n: bn, t: bt }; } return best; };
  const tp = 63 * H / 1080, gx = bul(X, x1, W, Math.max(36, tp * .88), tp * 1.12, H * .07); if (!gx) return null;
  // stash 10 göz: en sağdaki 11 çizgi
  let n = gx.n - 1, x0 = gx.o; if (n > 10) { x0 += (n - 10) * gx.p; n = 10; } const xs = x0 + n * gx.p; for (let y = 0; y < H; y++) for (let x = Math.ceil(x0); x < xs; x++) if (cz((y * W + x) * 4)) Y[y]++;
  const gy = bul(Y, 0, H, gx.p - .5, gx.p + .5, (xs - x0) * .18); if (!gy) return null; // en küçük kareler: çizgilerin gerçek yerine oturt
  const otur = (A, o, p, k) => { let n = 0, a = 0, b = 0, c = 0, e = 0; for (let i = 0; i <= k; i++) { const q = Math.round(o + i * p); let t = 0, w = 0; for (let j = -2; j <= 2; j++) { const v = A[q + j] || 0; t += v * (q + j); w += v; } if (w < 20) continue; const y = t / w; n++; a += i; b += y; c += i * i; e += i * y; } const m = (n * e - a * b) / (n * c - a * a); return [(b - m * a) / n, m]; };
  const [ox, px] = otur(X, x0, gx.p, n), [oy, py] = otur(Y, gy.o, gy.p, gy.n - 1); let yy = oy, mm = gy.n - 1; const var_ = (q, o) => Math.max(...[-1, 0, 1].map(j => Y[Math.round(q) + j] || 0)) > (xs - x0) * o; while (yy - py > 2 && var_(yy - py, .03)) { yy -= py; mm++; } while (yy + (mm + 1) * py < H - 2 && var_(yy + (mm + 1) * py, .4)) mm++; return { x: ox, y: yy, p: px, q: py, n, m: mm, cz };
};
const stEsya = (d, W, G) => {
  const { x, y, p, q, n, m, cz } = G, on = (x0, y0, dik) => { let v = 0, t = 0; for (let k = Math.round(p * .15); k < p * .85; k++) { t++; let h = 0; for (let a = -1; a <= 1; a++) { const X = Math.round(dik ? x0 + a : x0 + k), Y = Math.round(dik ? y0 + k : y0 + a); if (cz((Y * W + X) * 4)) h = 1; } v += h; } return v / t > .42; };
  const U = Array.from({ length: n * m }, (_, i) => i), kok = i => { while (U[i] !== i) i = U[i]; return i; };
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { if (c + 1 < n && !on(x + (c + 1) * p, y + r * q, true)) U[kok(r * n + c + 1)] = kok(r * n + c); if (r + 1 < m && !on(x + c * p, y + (r + 1) * q, false)) U[kok((r + 1) * n + c)] = kok(r * n + c); }
  const K = {}; for (let i = 0; i < n * m; i++) { const k = kok(i), r = Math.floor(i / n), c = i % n, e = K[k] ??= { r0: r, r1: r, c0: c, c1: c, s: 0 }; e.r0 = Math.min(e.r0, r); e.r1 = Math.max(e.r1, r); e.c0 = Math.min(e.c0, c); e.c1 = Math.max(e.c1, c); e.s++; }
  return Object.values(K).map(e => ({ ...e, w: e.c1 - e.c0 + 1, h: e.r1 - e.r0 + 1 })).filter(e => e.s === e.w * e.h).map(e => ({ ...e, X: x + e.c0 * p, Y: y + e.r0 * q, X1: x + (e.c1 + 1) * p, Y1: y + (e.r1 + 1) * q }));
};
// Raidde bulundu işareti: sağ altta, sayının üstündeki açık gri daire
const stFir = (d, W, e, p) => { const s = p / 63; let n = 0, t = 0; for (let y = Math.round(e.Y1 - 29 * s); y < e.Y1 - 16 * s; y++) for (let x = Math.round(e.X1 - 15 * s); x < e.X1 - 3 * s; x++) { const i = (y * W + x) * 4, a = Math.min(d[i], d[i + 1], d[i + 2]), b = Math.max(d[i], d[i + 1], d[i + 2]); t++; if (a > 120 && b - a < 34) n++; } return n / t > .16 && n / t < .72; };
const stKes = (src, E, p, alt) => {
  // her eşyanın ad (ya da sayı) şeridi alt alta tek resimde, siyah beyaz
  const s = p / 63, bh = Math.round(13.5 * s), k = Math.max(2, Math.round(4 / s * 1)), sat = bh * k + 22, c = document.createElement('canvas'), gw = Math.round(4 * p); c.width = gw * k + 40; c.height = E.length * sat + 20; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  E.forEach((e, i) => { const w = Math.min(gw, Math.round(e.X1 - e.X - 3 * s)), sx = e.X1 + .5 - w, sy = alt ? e.Y1 - 16 * s : e.Y + 1 * s; g.drawImage(src, sx, sy, w, bh, 20, 12 + i * sat, w * k, bh * k); });
  const I = g.getImageData(0, 0, c.width, c.height), q = I.data; for (let i = 0; i < q.length; i += 4) { const a = Math.min(q[i], q[i + 1], q[i + 2]), b = Math.max(q[i], q[i + 1], q[i + 2]), v = Math.max(0, Math.min(255, (a - 85) * 2.4 - Math.max(0, b - a - 45) * 3)); q[i] = q[i + 1] = q[i + 2] = 255 - v; } g.putImageData(I, 0, 0); return { c, sat };
};
let SKN = null; const stAd = () => SKN ??= MK.items.map((x, i) => [i, sade(x[3] || ''), x[4]]).filter(x => x[1]);
const stLev = (a, b, m) => { if (Math.abs(a.length - b.length) > m) return 9; let P = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const Q = [i]; for (let j = 1; j <= b.length; j++) Q[j] = Math.min(P[j] + 1, Q[j - 1] + 1, P[j - 1] + (a[i - 1] !== b[j - 1])); P = Q; } return P[b.length]; };
const stBul1 = (t, sl) => { const s = sade(t.replace(/\$/g, 's').replace(/\|/g, 'i')), ks = karis(s); if (s.length < 2) return null; const C = []; for (const e of stAd()) { if (e[2] !== sl) continue; const n = e[1], kn = e[3] ??= karis(n); let v = n === s ? 1 : kn === ks ? .97 : s.length >= 5 && n.startsWith(s) ? .95 : s.length >= 5 && kn.startsWith(ks) ? .93 : 0; if (!v && s.length >= 5) { const m = s.length >= 8 ? 2 : 1, d = Math.min(stLev(ks, kn, m), kn.length > ks.length && s.length > 6 ? stLev(ks, kn.slice(0, ks.length), m) + .3 : 9); if (d <= m + .3) v = .9 - d * .05; } if (v) C.push([v, e[0]]); } C.sort((a, b) => b[0] - a[0]); return C.length ? { v: C[0][0], L: C.filter(c => c[0] >= C[0][0] - .015).map(c => c[1]) } : null; };
// Resmin parlak yeri yazının soluna karışabilir: sağdan başlayarak kelimeleri dener
const stBul = (t, sl) => { const W = t.split(/\s+/).filter(Boolean); let best = null; for (let i = 0; i < W.length; i++) { const k = W.slice(i).join(' '); if (i && sade(k).length < 3) break; const r = stBul1(k, sl); if (r && (!best || r.v - i * .01 > best.v)) best = { ...r, v: r.v - i * .01 }; } return best; };
const stTara = async (src, de) => {
  const W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, W, H).data, G = stIzgara(d, W, H); if (!G || G.n < 8) throw new Error('izgara');
  const E = stEsya(d, W, G); de(eL(`${E.length} yer bulundu, adlar okunuyor…`, `${E.length} places found, reading names…`)); if (!window.Tesseract) await isci();
  const B = new URL('lib/tess/', location.href).href, w = await Tesseract.createWorker(['eng'], 1, { workerPath: B + 'worker.min.js', corePath: B + 'core', langPath: B + 'dil', workerBlobURL: false, cacheMethod: 'none' }); await w.setParameters({ tessedit_pageseg_mode: '6' });
  try { for (let i = 0; i < E.length; i += 40) { const P = E.slice(i, i + 40), { c: im, sat } = stKes(c, P, G.p); if (window.__STD) window.__STD.push(im.toDataURL()); const r = await w.recognize(im, {}, { blocks: true, text: false }); for (const b of r.data.blocks || []) for (const q of b.paragraphs) for (const l of q.lines) { const k = Math.floor(((l.bbox.y0 + l.bbox.y1) / 2 - 6) / sat); if (P[k]) P[k].t = ((P[k].t || '') + ' ' + l.text.trim()).trim(); } de(eL(`Okunuyor: ${Math.min(E.length, i + 40)} / ${E.length}`, `Reading: ${Math.min(E.length, i + 40)} / ${E.length}`)); } } finally { await w.terminate(); }
  E.forEach(e => { e.f = stFir(d, W, e, G.p); e.b = e.t ? stBul(e.t, e.w * e.h) : null; }); E.sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0); return { G: { n: G.n, m: G.m, p: G.p, x: G.x, y: G.y }, E };
};

// "ammo pack" ile merminin kısa adı aynı: paket olmayanı say
const stAday = e => { if (!e.b) return []; const L = e.b.L.map(i => MK.items[i]), q = L.filter(x => !/ammo pack/.test(x[1])); return q.length ? q : L; };
// Arka arkaya iki görüntüde aynı kalan satırları bulur, iki kere saymaz
// Her görüntü stash'teki yerine oturtulur; aynı yer kaç kere çekilirse çekilsin bir kere sayılır
const stIm = e => `${e.c0}:${e.w}x${e.h}:${karis(sade(e.t || '')).slice(0, 5)}`;
const stUyum = (P, N) => {
  const M1 = new Map(); P.E.forEach(e => { (M1.get(e.r0) || M1.set(e.r0, new Set()).get(e.r0)).add(stIm(e)); }); const B = Array.from({ length: N.m }, (_, r) => N.E.filter(e => e.r0 === r).map(stIm)); let en = null;
  for (let o = -N.m + 1; o < P.m; o++) { let v = 0, t = 0; for (let i = Math.max(0, -o); i < N.m && i + o < P.m; i++) { const a = M1.get(i + o), b = B[i], ic = i > 1 && i < N.m - 1 && i + o > 1 && i + o < P.m - 1, n = a ? b.filter(x => a.has(x)).length : 0; v += n; t += ic ? Math.max(a ? a.size : 0, b.length) : n; } if (v > 3 && v / t > .65 && (!en || v > en.v)) en = { o, v }; } return en;
};
const stKat = (P, N, o) => {
  const Y = N.E.map(e => ({ ...e, r0: e.r0 + o })), ic = r => r >= o + 2 && r < o + N.m - 1, kes = (a, b) => a.c0 < b.c0 + b.w && b.c0 < a.c0 + a.w && a.r0 < b.r0 + b.h && b.r0 < a.r0 + a.h;
  let E = P.E.filter(e => !(ic(e.r0) && ic(e.r0 + e.h - 1))); for (const e of Y) { const X = E.filter(x => kes(x, e)); if (X.length && !(ic(e.r0) && ic(e.r0 + e.h - 1))) continue; E = E.filter(x => !X.includes(x)); E.push(e); }
  const k = Math.min(0, o); return { E: E.map(e => ({ ...e, r0: e.r0 - k })), m: Math.max(P.m, o + N.m) - k };
};
const stEkle = r => {
  const N = { E: r.E, m: r.G.m }; let b = -1, u = null; STS.S.forEach((P, i) => { const q = stUyum(P, N); if (q && (!u || q.v > u.v)) { b = i; u = q; } }); STS.n++; STS.ay = b < 0 && STS.S.length > 0;
  if (b < 0) { STS.S.push(N); return; } STS.S[b] = stKat(STS.S[b], N, u.o);
  for (let i = STS.S.length - 1; i >= 0; i--) if (i !== b) { const q = stUyum(STS.S[b], STS.S[i]); if (q) { const x = stKat(STS.S[b], STS.S[i], q.o); STS.S[b] = x; STS.S.splice(i, 1); if (i < b) b--; } }
};
const stHepsi = () => STS.S.flatMap((s, b) => s.E.map(e => ({ ...e, bk: b })));
// Birleşmeyen parçalar toplanmaz, en yükseği alınır: fazla saymaktansa eksik saysın
const stEn = L => { const o = {}; L.forEach(x => { const b = (x.e || x).bk || 0; o[b] = (o[b] || 0) + 1; }); return Math.max(0, ...Object.values(o)); };
const stRapor = () => {
  const st = me(), N = needs(st, '', 'all'), E = stHepsi().map(e => ({ e, A: stAday(e) })), kul = new Set(), L = [];
  for (const [k, r] of Object.entries(N)) { const ids = k.split('|'); if (ids.some(i => MONEY[i])) continue; const Q = E.filter(x => x.A.some(a => ids.includes(a[0]))); if (!Q.length) continue; Q.forEach(x => kul.add(x.e)); const kes = Q.every(x => x.A.length === 1) && !Q.some(x => x.A.some(a => a[12] === 'ammo')), tum = r.fir >= r.n && r.n > 0, say = stEn(Q.filter(x => !tum || x.e.f)), ay = Object.entries((st.ay || {})[k] || {}).filter(([i]) => rsvAc(st, i)).reduce((a, [, v]) => a + v[0], 0); L.push({ k, r, top: stEn(Q), fir: stEn(Q.filter(x => x.e.f)), say: Math.max(0, say - ay), kes, tum, var: st.have[k] || 0 }); }
  const S2 = {}; E.forEach(({ e, A }) => { if (kul.has(e) || A.length !== 1) return; const x = A[0]; if (x[12] === 'ammo') return; const o = S2[x[0]] ??= { x, n: 0, Q: [] }; o.Q.push(e); o.n = stEn(o.Q); }); return { L: L.sort((a, b) => b.kes - a.kes || b.say - a.say), S2: Object.values(S2).map(o => ({ ...o, v: valOf(o.x) })).sort((a, b) => a.v / a.x[4] - b.v / b.x[4]), yok: E.filter(x => x.e.t && !x.A.length).length, n: E.filter(x => x.e.t).length };
};
const stHtml = () => {
  if (!window.raidApp || !OY.api) return ''; if (!STS.acik) return `<button class="btn" data-a="stac" style="margin-bottom:12px">${eL('Stash’i ekrandan tara', 'Scan my stash')}</button>`;
  const R = STS.S.length && MK ? stRapor() : null;
  return `<section class="band" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h2>${eL('Stash tarama', 'Stash scan')}</h2><button class="btn" data-a="stka">${eL('Kapat', 'Close')}</button></div><ol style="margin:8px 0 10px;padding-left:20px"><li>${eL('Oyunda stash’ini aç, fareyi eşyaların üstünden çek.', 'Open your stash in game and move the mouse off the items.')}</li>${OY.st && OY.st.kis && OY.st.kis.stash ? `<li><b>${eL(`En kolayı: ${esc(OY.st.kis.stash)} tuşuna bas.`, `Easiest: press ${esc(OY.st.kis.stash)}.`)}</b> ${eL('Ekranı okur ve sana lazım olanları kendisi işaretler. Tuşu Oyun sekmesinden değiştirebilirsin.', 'It reads the screen and marks what you need by itself. You can change the key on the Game tab.')}</li>` : ''}<li>${eL('Ya da Windows + Shift + S ile ekranın tamamını seç, buraya dön ve Ctrl + V’ye bas.', 'Or press Windows + Shift + S, select the whole screen, come back here and press Ctrl + V.')}</li><li>${eL('Stash’i aşağı kaydır, aynısını yap; en az 3 satır üst üste gelsin. Aynı yeri kaç kere çekersen çek bir kere sayılır.', 'Scroll the stash down and do it again, with at least 3 rows overlapping. However many times you capture the same place, it counts once.')}</li></ol>
  <div class="row"><label class="btn p">${eL('Görüntü seç', 'Choose pictures')}<input type="file" id="stf" accept="image/*" multiple hidden></label>${STS.S.length ? `<button class="btn" data-a="stsil">${eL('Baştan başla', 'Start over')}</button>` : ''}<span role="status" class="${STS.h ? 'hot' : 'mut'}">${esc(STS.h || STS.is || (STS.S.length ? eL(`${STS.n} görüntü, ${R.n} eşya okundu${R.yok ? `, ${R.yok} tanesi tanınmadı` : ''}`, `${STS.n} picture${STS.n > 1 ? 's' : ''}, ${R.n} items read${R.yok ? `, ${R.yok} not recognized` : ''}`) : ''))}</span></div>
  ${R ? `<h3 style="margin-top:16px">${eL('Sana lazım olanlar', 'Items you need')}</h3>${R.L.length ? `<p class="mut">${eL('Kontrol et, sonra Kaydet’e bas. Sayın azalmaz, yalnız artar. Kutuların içindekiler görünmez.', 'Check the numbers, then press Save. Your counts only go up, never down. Items inside cases are not visible.')}</p><div class="ekli" style="margin:8px 0">${R.L.map(x => `<label class="it sti"><input type="checkbox" data-st="${esc(x.k)}" data-n="${x.say}"${x.kes && x.say > x.var ? ' checked' : ''}${x.say > x.var ? '' : ' disabled'}>${icon(x.k)}<span><b>${esc(iname(x.k))}</b><small>${eL(`stash’te ${x.top}`, `${x.top} in stash`)}${x.fir ? `, ${x.fir} FIR` : ''}${x.tum ? eL(', yalnız FIR sayılır', ', only FIR counts') : ''}${x.kes ? '' : ` · <em class="hot">${eL('emin değilim, aynı adda başka eşya var', 'not sure, other items share this name')}</em>`}</small></span><span class="stn">${nf(x.var)} → <b class="${x.say > x.var ? 'ok' : ''}">${nf(Math.max(x.var, x.say))}</b> / ${nf(x.r.n)}</span></label>`).join('')}</div><button class="btn p" data-a="stkay">${eL('Kaydet', 'Save')}</button>` : `<p>${eL('Görüntüde sana lazım olan bir şey yok.', 'Nothing you need in these pictures.')}</p>`}
  ${R.S2.length ? `<details class="ms" style="margin-top:14px"><summary><b>${eL('Hiçbir iş için lazım olmayanlar', 'Not needed for anything')}</b> <span class="cnt">${R.S2.length}</span></summary><p class="mut">${eL('Görev ve hideout’a göre. Kullandığın ilaç ve ekipmanı satma. En az eden üstte.', 'Based on tasks and hideout. Keep the meds and gear you use. Cheapest per slot first.')}</p><ul class="pl">${R.S2.slice(0, 40).map(o => { const [t, p] = sellOf(o.x); return `<li>${esc(IN ? o.x[1] : mn(o.x))}${o.n > 1 ? ` ×${o.n}` : ''} <span class="mut">${p ? `${esc(D.traders[t])} ${nf(p)} ₽` : eL('tüccar almaz', 'no trader buys it')}</span></li>`; }).join('')}</ul></details>` : ''}` : ''}</section>`;
};
const stCiz = () => { const e = $('#stp'); if (e) e.innerHTML = stHtml() + colHtml(); };
// Kısayol ya da oyunun ekran görüntüsü: stash'i okur, emin olduğu sayıları kendisi kaydeder
const stIz = () => { const st = me(); return S.mode + JSON.stringify([st.hid, Object.keys(st.done).length, Object.keys(st.obj).length]); };
const stKaydet = R => { const st = me(), Q = R.L.filter(x => x.kes && x.say > x.var); if (Q.length) { mark(); Q.forEach(x => { st.have[x.k] = Math.max(st.have[x.k] || 0, x.say); }); save(); } return Q; };
const stOto = async e => {
  const sonuc = (ad, s) => { if (!e.dosya) OY.api.sonuc({ stash: 1, ad, s }); };
  if (STS.mes) { sonuc(eL('Önceki görüntü hâlâ okunuyor', 'Still reading the last picture')); return; } if (!MK || !D) { sonuc(eL('Pazar verisi yüklenmedi, birazdan dene', 'Market data is not loaded yet, try again soon')); return; }
  // Arada hideout kurulduysa, görev bittiyse ya da 15 dakika geçtiyse eski görüntüler sayılmaz
  if (Date.now() - STS.t > 9e5 || STS.iz !== stIz()) { STS.S = []; STS.n = 0; }
  STS.mes = 1; STS.h = '';
  try {
    const b = await createImageBitmap(new Blob([e.png], { type: 'image/png' })); let r; try { r = await stTara(b, () => {}); } finally { b.close(); } stEkle(r); STS.acik = true; const R = stRapor(), Q = stKaydet(R); STS.t = Date.now(); STS.iz = stIz();
    const em = R.L.filter(x => !x.kes && x.say > x.var).length, ad = eL(`Stash okundu: ${r.E.filter(x => x.t).length} eşya`, `Stash read: ${r.E.filter(x => x.t).length} items`), yz = [Q.length ? eL(`${Q.length} lazım olan işaretlendi`, `${Q.length} needed items marked`) : eL('Yeni işaretlenecek bir şey yok', 'Nothing new to mark'), em ? eL(`${em} tanesinden emin değilim, Malzemeler’de bak`, `${em} unsure, check Items needed`) : '', STS.ay ? eL('Öncekiyle birleşmedi: 3 satır üst üste gelsin', 'Did not join the last one: overlap 3 rows') : ''].filter(Boolean).join('. ');
    sonuc(ad, yz); toast(`${ad}. ${yz}`, Q.length > 0); stats(); if (tab === 'esya') keepScroll(() => itemList());
  } catch (x) { let ho = null; if (x.message === 'izgara') try { const b = await createImageBitmap(new Blob([e.png], { type: 'image/png' })), O = await hoAl(b); b.close(); if (O) ho = hoYaz(O); } catch (q) {}
    if (ho) { sonuc(ho.ad, ho.yz); toast(`${ho.ad}. ${ho.yz}`, ho.Y.length > 0); stats(); if (tab === 'hideout') keepScroll(render); else if (tab === 'esya') keepScroll(() => itemList()); } else if (x.message === 'izgara') sonuc(eL('Ekranda stash ya da hideout bulunamadı', 'No stash or hideout on screen'), eL('Stash açıkken, fare eşyaların üstünde değilken bas', 'Press it with the stash open and the mouse off the items')); else sonuc(eL('Görüntü okunamadı, tekrar dene', 'Could not read the screen, try again')); } finally { STS.mes = 0; if (tab === 'esya') stCiz(); }
};
const stAl = async F => { if (STS.mes) return; STS.mes = 1; STS.h = ''; try { for (const f of F) { STS.is = eL('Okunuyor…', 'Reading…'); stCiz(); const b = await createImageBitmap(f); const r = await stTara(b, t => { STS.is = t; const e = $('#stp [role=status]'); if (e) e.textContent = t; }); b.close(); stEkle(r); STS.t = Date.now(); STS.iz = stIz(); } } catch (e) { STS.h = e.message === 'izgara' ? eL('Görüntüde stash bulunamadı. Ekranın tamamını al, stash sağda açık olsun.', 'No stash found in the picture. Capture the whole screen with the stash open on the right.') : eL('Görüntü okunamadı, tekrar dene.', 'Could not read the picture, try again.'); } finally { STS.is = ''; STS.mes = 0; stCiz(); } };
document.addEventListener('paste', e => { if (tab !== 'esya' || !STS.acik) return; const F = [...(e.clipboardData || {}).items || []].filter(i => /^image\//.test(i.type)).map(i => i.getAsFile()); if (F.length) { e.preventDefault(); stAl(F); } });
document.addEventListener('change', e => { if (e.target.id === 'stf') { const F = [...e.target.files]; if (F.length) stAl(F); } });
// Collector: 44 eşya, tıklayınca sende
const colHtml = acik => { const t = tasks().find(t => t.n === 'Collector'); if (!t || me().done[t.id]) return ''; const st = me(), L = [...new Set(t.o.filter(o => o.i).map(o => o.i.join('|')))], v = L.filter(k => st.have[k] > 0).length, pre = (t.q || []).map(([i]) => tById(i)).filter(q => q && !st.done[q.id]); return `<details class="ms"${acik || ui.col ? ' open' : ''} style="margin-bottom:12px"><summary${acik ? '' : ' data-a="col"'}><b>${eL('Collector (streamer) eşyaları', 'Collector (streamer) items')}</b> <span class="cnt">${v}/${L.length}</span></summary><p class="mut">${eL('Kappa için hepsi FIR olmalı. Bulduğuna tıkla.', 'All must be found in raid for Kappa. Click the ones you have.')}${pre.length ? ` ${eL('Görev için önce:', 'To get the task, finish:')} ${pre.map(q => esc(q.n)).join(', ')}.` : ''}</p><div class="colg">${L.map(k => `<button data-a="colt" data-k="${esc(k)}" aria-pressed="${st.have[k] > 0}" title="${esc(iname(k))}">${icon(k)}<span>${esc(iname(k))}</span></button>`).join('')}</div></details>`; };
// Oyun saati: gerçek saatin 7 katı hızlı, UTC'den
// Oyun saati: oyunda 12 saat arayla iki seçenek, zaman 7 kat hızlı akar
const SEV = h => h >= 22 || h < 5 ? 'gece' : h < 7 ? 'safak' : h < 20 ? 'gun' : 'aksam', SEVA = { gece: eL('gece', 'night'), safak: eL('şafak', 'dawn'), gun: eL('gündüz', 'day'), aksam: eL('akşam', 'dusk') };
const GUNES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', AY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" fill="currentColor"/></svg>';
const oySaat = () => {
  const q = [0, 12].map(o => (Date.now() / 1000 * 7 + o * 3600) % 86400), iki = n => String(Math.floor(n)).padStart(2, '0'), fab = /factory/.test(ui.map || ''), d = h => { const m = Math.max(1, Math.round(h * 3600 / 7 / 60)); return m < 60 ? eL(`${m} dk`, `${m} min`) : eL(`${Math.floor(m / 60)} sa ${m % 60} dk`, `${Math.floor(m / 60)} h ${m % 60} min`); };
  const S2 = (fab ? [55680, 12480] : q).map(s => { const h = s / 3600, v = SEV(h), g = h >= 5 && h < 20, k = ((g ? 20 : 5) - h + 24) % 24; return { s, h, v, g, t: fab ? eL('hep bu saatte başlar', 'always starts at this time') : g ? eL(`kararmasına ${d(k)}`, `gets dark in ${d(k)}`) : eL(`aydınlanmasına ${d(k)}`, `gets light in ${d(k)}`) }; }).sort((a, b) => b.g - a.g);
  return `<div class="oss">${S2.map(x => `<div class="os ${x.v}">${x.g ? GUNES : AY}<b>${iki(x.h)}:${iki(x.s % 3600 / 60)}${fab ? '' : `<small>:${iki(x.s % 60)}</small>`}</b><span>${SEVA[x.v]}<em>${x.t}</em></span></div>`).join('')}</div><div class="ost" aria-hidden="true">${S2.map(x => `<i class="${x.g ? 'g' : 'n'}" style="left:${(x.h / 24 * 100).toFixed(2)}%"></i>`).join('')}</div><div class="osh" aria-hidden="true">${['00', '06', '12', '18', '24'].map(h => `<span>${h}</span>`).join('')}</div>`;
};
setInterval(() => { const e = $('#osa'); if (e) { const h = oySaat(); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } } }, 1000);
Object.assign(A, {
  stac: () => { STS.acik = true; stCiz(); }, stka: () => { STS.acik = false; stCiz(); }, stsil: () => { STS.S = []; STS.n = 0; STS.h = ''; stCiz(); }, col: () => { ui.col = !ui.col; saveUi(); },
  colt: k => { const st = me(); mark(); if (st.have[k] > 0) delete st.have[k]; else st.have[k] = 1; save(); keepScroll(() => { stCiz(); itemList(); stats(); }); },
  stkay: () => { const st = me(), Q = [...document.querySelectorAll('[data-st]:checked')]; if (!Q.length) { toast(eL('Seçili eşya yok', 'Nothing selected')); return; } mark(); Q.forEach(e => { st.have[e.dataset.st] = Math.max(st.have[e.dataset.st] || 0, +e.dataset.n); }); save(); keepScroll(() => { stCiz(); itemList(); stats(); }); toast(eL(`${Q.length} eşya kaydedildi`, `${Q.length} items saved`), true); }
});

// ---- görev ağacı ve Kappa ----
const AGF = '579dc571d53a0658a154fbec', agOn = (t, hep) => (t.q || []).filter(([i, s]) => (hep || !/^failed$/.test(s)) && tasks().includes(tById(i))).map(([i, s]) => [tById(i), s]);
const agUst = (t, K = new Set()) => { agOn(t).forEach(([p]) => { if (!K.has(p)) { K.add(p); agUst(p, K); } }); return K; };
const agAlt = (t, K = new Set()) => { AGC.get(t.id).forEach(c => { if (!K.has(c)) { K.add(c); agAlt(c, K); } }); return K; };
let AGC = new Map(), AGM = '';
const agKur = () => { const T = tasks(); AGC = new Map(T.map(t => [t.id, []])); T.forEach(t => agOn(t).forEach(([p]) => AGC.get(p.id).push(t))); };
const agKal = t => { const st = me(), K = [...agUst(t)].filter(x => !st.done[x.id]), D2 = new Map(), d = x => { if (!D2.has(x.id)) { D2.set(x.id, 0); D2.set(x.id, 1 + Math.max(0, ...agOn(x).map(([p]) => d(p)))); } return D2.get(x.id); }; return K.sort((a, b) => d(a) - d(b) || (a.l || 1) - (b.l || 1)); };
const agDurum = (t, st) => st.done[t.id] ? 'bt' : (t.l || 1) <= st.lv && agOn(t).every(([p, s]) => st.done[p.id] || !/complete/.test(s)) ? 'ac' : 'kl';
const agSart = (t, st) => [(t.l || 1) > st.lv ? eL(`${t.l}. seviye`, `level ${t.l}`) : '', ...(t.tl || []).filter(([a, b, c]) => b !== 'level' || (st.tr[a] || 1) < c).map(([a, b, c]) => `${esc(D.traders[a])} ${b === 'level' ? eL('sadakat', 'loyalty') : eL('itibar', 'reputation')} ${c}`)].filter(Boolean);
// Kutuları sütun (kaçıncı adım) ve satıra yerleştirir
const agYer = N => {
  const S3 = new Set(N), dp = new Map(), d = t => { if (!dp.has(t)) { dp.set(t, 0); const P = agOn(t).map(x => x[0]).filter(p => S3.has(p)); dp.set(t, P.length ? 1 + Math.max(...P.map(d)) : 0); } return dp.get(t); }; N.forEach(d);
  const ana = new Map(), cc = new Map(N.map(t => [t, []])); N.forEach(t => { const P = agOn(t).map(x => x[0]).filter(p => S3.has(p)).sort((a, b) => dp.get(b) - dp.get(a)); if (P.length) { ana.set(t, P[0]); cc.get(P[0]).push(t); } });
  const boy = t => 1 + cc.get(t).reduce((a, c) => a + boy(c), 0), row = new Map(); let r = 0;
  const ko = t => { const C = cc.get(t).sort((a, b) => boy(b) - boy(a) || (a.l || 1) - (b.l || 1)); if (!C.length) { row.set(t, r++); return; } C.forEach(ko); row.set(t, (row.get(C[0]) + row.get(C[C.length - 1])) / 2); };
  const KK = N.filter(t => !ana.has(t)).sort((a, b) => boy(b) - boy(a) || (a.l || 1) - (b.l || 1)), ust = new Map(KK.map(t => [t, t])); const bul = t => { while (ust.get(t) !== t) t = ust.get(t); return t; }, kok = t => { while (ana.has(t)) t = ana.get(t); return t; };
  N.forEach(t => agOn(t).forEach(([p]) => { if (S3.has(p)) { const a = bul(kok(p)), b = bul(kok(t)); if (a !== b) ust.set(KK.indexOf(a) < KK.indexOf(b) ? b : a, KK.indexOf(a) < KK.indexOf(b) ? a : b); } }));
  const G = new Map(); KK.forEach(t => { const k = bul(t); G.has(k) ? G.get(k).push(t) : G.set(k, [t]); }); [...G.values()].sort((a, b) => b.reduce((s, t) => s + boy(t), 0) - a.reduce((s, t) => s + boy(t), 0)).forEach(g => { g.forEach(ko); r += .35; });
  return { dp, row, r, w: 1 + Math.max(0, ...dp.values()) };
};
const AGW = 196, AGH = 58, AGX = 46, AGY = 12;
const agCiz = (N, tr) => {
  const st = me(), { dp, row, r, w } = agYer(N), S3 = new Set(N), sel = tById(ui.ags), yol = sel && S3.has(sel) ? new Set([sel, ...agUst(sel)]) : null, alt = yol ? agAlt(sel) : null, x = t => dp.get(t) * (AGW + AGX), y = t => row.get(t) * (AGH + AGY);
  const E = N.flatMap(t => agOn(t).filter(([p]) => S3.has(p)).map(([p, s]) => { const x1 = x(p) + AGW, y1 = y(p) + AGH / 2, x2 = x(t), y2 = y(t) + AGH / 2, m = x2 - AGX / 2, on = yol && yol.has(t) && yol.has(p); return [on, `<path d="M${x1} ${y1}H${m}V${y2}H${x2}" class="${st.done[p.id] ? 'bt' : ''}${on ? ' on' : ''}"${/complete/.test(s) ? '' : ' stroke-dasharray="5 4"'}/>`]; })).sort((a, b) => a[0] - b[0]).map(e => e[1]).join('');
  return `<div class="agk" tabindex="0" role="group" aria-label="${eL('Görev ağacı', 'Task tree')}"><div class="agi" style="width:${w * (AGW + AGX) - AGX}px;height:${Math.ceil(r * (AGH + AGY))}px"><svg width="100%" height="100%" aria-hidden="true">${E}</svg>${N.map(t => { const u = agDurum(t, st), ya = tr && t.t !== tr; return `<button data-a="ags" data-k="${t.id}" class="${u}${yol && !yol.has(t) && !alt.has(t) ? ' sn' : ''}" aria-pressed="${sel === t}" style="left:${x(t)}px;top:${y(t)}px"><b>${u === 'bt' ? '✓ ' : st.pin[t.id] ? '★ ' : ''}${esc(t.n)}</b><small>${!tr || ya ? esc(D.traders[t.t]) + ' ' : ''}${(t.l || 1) > 1 ? eL('Sv ', 'Lv ') + t.l : ''}</small></button>`; }).join('')}</div></div>`;
};
const agKart = () => {
  const t = tById(ui.ags), st = me(); if (!t || !tasks().includes(t)) return `<div class="band agp"><p class="mut">${eL('Bir göreve tıkla: öncesinde ne kaldığını ve ne açtığını gör.', 'Click a task to see what is left before it and what it unlocks.')}</p></div>`;
  const K = agKal(t), dn = st.done[t.id], A2 = AGC.get(t.id) || [], s = agSart(t, st), b = x => `<button class="lk" data-a="ags" data-k="${x.id}">${esc(x.n)}</button>`;
  return `<div class="band agp"><div class="row" style="justify-content:space-between"><h3>${esc(t.n)} <span class="mut">${esc(D.traders[t.t])}</span></h3><div class="row">${dn ? `<button class="btn" data-a="gac" data-k="${t.id}">${eL('Yeniden aç', 'Reopen')}</button>` : `<button class="btn" data-a="pin" data-k="${t.id}" aria-pressed="${!!st.pin[t.id]}">${st.pin[t.id] ? eL('★ Görevlerimde', '★ In my tasks') : eL('☆ Görevlerime ekle', '☆ Add to my tasks')}</button><button class="btn" data-a="gbit" data-k="${t.id}">${K.length ? eL(`Bitir (önceki ${K.length} görevle birlikte)`, `Finish (with the ${K.length} before it)`) : eL('Görevi bitir', 'Finish task')}</button>`}<button class="btn p" data-a="gt" data-k="${t.id}">${eL('Göreve git', 'Open task')}</button></div></div>
  ${dn ? `<p class="ok">${eL('Bu görev bitti.', 'This task is done.')}</p>` : `<p>${K.length ? `<b>${eL(`Önce ${K.length} görev:`, K.length === 1 ? '1 task first:' : `${K.length} tasks first:`)}</b> ${K.map(b).join(' → ')}` : `<span class="ok">${eL('Önündeki görevler tamam.', 'No tasks left before it.')}</span>`}</p>${s.length ? `<p class="hot">${eL('Ayrıca lazım:', 'Also needs:')} ${s.join(', ')}</p>` : ''}`}${A2.length ? `<p class="mut">${eL('Açtığı görevler:', 'Unlocks:')} ${A2.map(b).join(', ')}</p>` : ''}</div>`;
};
const agKapDurum = c => {
  const st = me(), Q = [...agUst(c)], n = Q.filter(t => st.done[t.id]).length, TL = (c.tl || []).filter(x => x[1] === 'level'), R = (c.tl || []).find(x => x[1] === 'reputation'), E = [...new Set(c.o.filter(o => o.i).map(o => o.i.join('|')))], v = E.filter(k => st.have[k] > 0).length, tl = TL.filter(([a, , l]) => (st.tr[a] || 1) >= l).length, ku = (ad, a, b, ek) => `<div class="kpu${a >= b ? ' ok2' : ''}"><span>${ad}</span><b>${a >= b ? '✓ ' : ''}${nf(a)}<small>/${nf(b)}</small></b><i style="--p:${Math.min(100, a / b * 100)}%"></i>${ek || ''}</div>`;
  return `<div class="kpg">${ku(eL('Önceki görevler', 'Tasks before it'), n, Q.length)}${ku(eL('Seviye', 'Level'), Math.min(st.lv, c.l || 1), c.l || 1)}${ku(eL(`Sadakati ${(TL[0] || [])[2] || 4} olan tüccar`, `Traders at loyalty ${(TL[0] || [])[2] || 4}`), tl, TL.length)}${R ? ku(eL('Fence itibarı', 'Fence reputation'), Math.max(0, Math.min(R[2], +ui.fr || 0)), R[2], `<input type="number" id="agfr" min="-7" max="15" step="0.1" value="${esc(String(ui.fr ?? ''))}" placeholder="${eL('seninki', 'yours')}" aria-label="${eL('Fence itibarın', 'Your Fence reputation')}">`) : ''}${ku(eL('Streamer eşyası', 'Streamer items'), v, E.length)}</div>
  <div class="kpt"><span class="mut">${eL('Tüccar sadakatin:', 'Your trader loyalty:')}</span>${TL.map(([a, , l]) => `<label class="${(st.tr[a] || 1) >= l ? 'ok' : ''}">${esc(D.traders[a])} <select data-a="ll" data-k="${a}">${[1, 2, 3, 4].map(n => opt(n, n, st.tr[a] || 1)).join('')}</select></label>`).join('')}</div>`;
};
const agHtml = () => {
  const T = tasks(); agKur(); const q = ui.q.trim().toLocaleLowerCase('tr'), st = me();
  if (ui.ts === 'kap') { const c = T.find(t => t.n === 'Collector'); if (!c) return `<p>${eL('Bu modda Collector görevi yok.', 'No Collector task in this mode.')}</p>`;
    const N = [...agUst(c), c]; return `<div class="agw"><p class="mut">${eL('Kappa’yı Fence’in Collector görevi verir. Görevin açılması için aşağıdakiler tamam olmalı; eşyalar Collector’da teslim edilir.', 'Fence’s Collector task gives the Kappa container. Everything below must be done to get the task; the items are handed in during Collector.')}</p>${st.done[c.id] ? `<p class="ok" style="font-size:18px">${eL('Collector bitti, Kappa senin.', 'Collector is done. Kappa is yours.')}</p>` : ''}${agKapDurum(c)}${agKart()}${agCiz(N)}${colHtml(1)}</div>`; }
  const TT = [...new Set(T.filter(t => agOn(t).length || AGC.get(t.id).length).map(t => t.t))].map(k => [k, T.filter(t => t.t === k && (agOn(t).length || AGC.get(t.id).length))]).sort((a, b) => b[1].length - a[1].length), sel = tById(ui.ags);
  let g = ui.ag, N, not = ''; if (g !== 'yol' && !TT.some(x => x[0] === g)) g = TT[0][0]; if (g === 'yol' && !(sel && T.includes(sel))) g = TT[0][0];
  if (q) { const M = T.filter(t => (t.n + ' ' + (t.tr || '')).toLocaleLowerCase('tr').includes(q)).slice(0, 8), Z = new Set(M); M.forEach(t => { agUst(t, Z); agAlt(t, Z); }); N = [...Z]; g = ''; }
  else if (g === 'yol') N = [...new Set([...agUst(sel), sel, ...agAlt(sel)])];
  else { const B = TT.find(x => x[0] === g)[1]; N = [...new Set([...B, ...B.flatMap(t => agOn(t).map(x => x[0]))])]; const y = T.filter(t => t.t === g).length - B.length; if (y) not = eL(`${y} görev daha var, hiçbir zincire bağlı değil; onları listede bulursun.`, `${y} more tasks are not part of any chain; find them in the list.`); }
  const tum = N.length; if (ui.agb) N = N.filter(t => !st.done[t.id]);
  return `<div class="agw"><div class="hl tc">${TT.map(([k, B]) => `<button data-a="ag" data-k="${k}" aria-pressed="${g === k}"><span>${esc(D.traders[k])}</span><i style="--p:${Math.round(B.filter(t => st.done[t.id]).length / B.length * 100)}%"></i><small>${B.filter(t => st.done[t.id]).length}/${B.length}</small></button>`).join('')}</div>
  <div class="row agl"><span><i class="bt"></i>${eL('bitti', 'done')}</span><span><i class="ac"></i>${eL('sırası geldi', 'ready')}</span><span><i class="kl"></i>${eL('kilitli', 'locked')}</span><label class="row"><input type="checkbox" data-a="agb"${ui.agb ? ' checked' : ''}>${eL('Bitenleri gizle', 'Hide finished')}</label>${g === 'yol' ? '' : sel && N.includes(sel) ? `<button class="btn" data-a="ag" data-k="yol">${eL('Yalnız bu zinciri göster', 'Show only this chain')}</button>` : ''}</div>
  ${agKart()}${N.length ? agCiz(N, q || g === 'yol' ? '' : g) : `<p style="padding:16px 0">${tum ? eL('Buradaki görevlerin hepsi bitti.', 'All tasks here are done.') : eL('Böyle bir görev bulunamadı.', 'No task found.')}</p>`}${not ? `<p class="mut">${not}</p>` : ''}</div>`;
};
const agCizim = () => {
  const o = $('.agk'), k = [ui.ts, ui.ag, ui.q, ui.agb, S.mode].join(), y = o && AGM === k ? [o.scrollLeft, o.scrollTop] : null; AGM = k; $('#tl').innerHTML = agHtml();
  const n = $('.agk'); if (!n) return; if (y) { n.scrollLeft = y[0]; n.scrollTop = y[1]; } else { const s = n.querySelector('[aria-pressed=true]'); if (s) { n.scrollLeft = s.offsetLeft - n.clientWidth / 2 + AGW / 2; n.scrollTop = s.offsetTop - n.clientHeight / 2; } }
};
document.addEventListener('change', e => { if (e.target.id === 'agfr') { ui.fr = e.target.value === '' ? '' : +e.target.value; saveUi(); agCizim(); } });
// Boş yerden tutup sürükleme
document.addEventListener('pointerdown', e => { const k = e.target.closest && e.target.closest('.agk'); if (!k || e.pointerType !== 'mouse' || e.button || e.target.closest('button')) return; const x = e.clientX, y = e.clientY, a = k.scrollLeft, b = k.scrollTop, m = v => { k.scrollLeft = a - v.clientX + x; k.scrollTop = b - v.clientY + y; }, u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); k.classList.remove('sr'); }; k.classList.add('sr'); addEventListener('pointermove', m); addEventListener('pointerup', u); });
Object.assign(A, { ags: k => { ui.ags = ui.ags === k ? '' : k; saveUi(); agCizim(); }, ag: k => { ui.ag = k; ui.q = ''; const q = $('#q'); if (q) q.value = ''; saveUi(); agCizim(); }, agb: (k, e) => { ui.agb = e.checked ? 1 : 0; saveUi(); agCizim(); }, agg: k => { ui.ts = 'agac'; ui.ags = k; ui.ag = 'yol'; ui.q = ''; saveUi(); tab === 'gorev' ? vTasks() : go('gorev'); scrollTo(0, 0); } });

// Saf fonksiyon: piksel (RGBA), genişlik, yükseklik, ikon kalıpları (32x32), rakam kalıpları (12x18)
const hoBak = (d, W, H, T, R) => {
  const b64 = s => { const b = atob(s), u = new Float32Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }, nor = u => { let m = 0; for (const v of u) m += v; m /= u.length; let s = 0; const o = new Float32Array(u.length); for (let i = 0; i < u.length; i++) { o[i] = u[i] - m; s += o[i] * o[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < o.length; i++) o[i] /= s; return o; };
  const kc = (u, n, k) => { const m = n / k, o = new Float32Array(k * k); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[Math.floor(y / m) * k + Math.floor(x / m)] += u[y * n + x] / m / m; return o; };
  const A = Object.entries(T).map(([k, v]) => { const u = b64(v); return { k, b: nor(u), s: nor(kc(u, 32, 16)) }; }), RK = Object.entries(R).map(([k, v]) => [k, nor(b64(v))]), f = H / 1080;
  const L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const al = (cx, cy, w, h, gw, gh) => { const o = new Float32Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = cx + ((i + .5) / gw - .5) * w - .5, y = cy + ((j + .5) / gh - .5) * h - .5, x0 = Math.floor(x), y0 = Math.floor(y); if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue; const a = x - x0, b = y - y0, p = y0 * W + x0; o[j * gw + i] = (L[p] * (1 - a) + L[p + 1] * a) * (1 - b) + (L[p + W] * (1 - a) + L[p + W + 1] * a) * b; } return o; };
  const ncc = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }, C = [];
  for (const q of [44, 50, 56, 62, 70, 80].map(x => x * f)) {
    const sk = 16 / q, w = Math.floor(W * sk), h = Math.floor(H * sk), I = new Float32Array(w * h), N = new Float32Array(w * h); for (let y = 0; y < H; y++) { const Y = Math.floor(y * sk); if (Y >= h) continue; for (let x = 0; x < W; x++) { const X = Math.floor(x * sk); if (X < w) { I[Y * w + X] += L[y * W + x]; N[Y * w + X]++; } } } for (let i = 0; i < w * h; i++) I[i] /= N[i] || 1;
    for (let y = 0; y + 16 <= h; y++) for (let x = 0; x + 16 <= w; x++) { let m = 0, s = 0; for (let j = 0; j < 16; j++) { const p = (y + j) * w + x; for (let i = 0; i < 16; i++) { const v = I[p + i]; m += v; s += v * v; } } m /= 256; const sd = Math.sqrt(Math.max(0, s / 256 - m * m)); if (sd < 17 || m > 130) continue;
      let en = .52, ek = null; for (const a of A) { let v = 0; for (let j = 0; j < 16; j++) { const p = (y + j) * w + x, r = j * 16; for (let i = 0; i < 16; i++) v += a.s[r + i] * I[p + i]; } v /= sd * 16; if (v > en) { en = v; ek = a; } } if (ek) C.push({ a: ek, v: en, x: (x + 8) / sk, y: (y + 8) / sk, q }); }
  }
  C.sort((a, b) => b.v - a.v); const S = []; for (const c of C) { if (S.length > 160) break; if (S.filter(s => Math.hypot(s.x - c.x, s.y - c.y) < 14 * f).length < 3) S.push(c); }
  const E = []; for (const c of S) { let e = { ...c, v: 0 }; for (const a of new Set([c.a, ...A.filter(a => a.k !== c.a.k)])) { let z = { x: c.x, y: c.y, q: c.q, v: -1 }; const dn = (x, y, q) => { const v = ncc(nor(al(x, y, q, q, 32, 32)), a.b); if (v > z.v) z = { x, y, q, v }; }; dn(z.x, z.y, z.q); if (z.v < .45) continue; for (const ad of [3, 1.5, .7]) for (let t = 0; t < 3; t++) { const o = z.v, { x, y, q } = z; for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1.4], [0, 0, -1.4]]) dn(x + i * ad * f, y + j * ad * f, q + k * ad * f); if (z.v <= o) break; } if (z.v > e.v) e = { a, ...z }; } if (e.v > .62) E.push(e); }
  const ky = e => { let n = 0, t = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = Math.round(e.x + Math.cos(a) * e.q * .46), y = Math.round(e.y + Math.sin(a) * e.q * .46); if (Math.cos(a) > .3 && Math.sin(a) > .3) continue; if (x < 0 || y < 0 || x >= W || y >= H) continue; t++; if (L[y * W + x] < 46) n++; } return t ? n / t : 0; };
  E.sort((a, b) => b.v - a.v); const gu = E.filter(e => e.v > .8 && e.x > 90 * f && ky(e) > .8).map(e => e.q).sort((a, b) => a - b), or = gu[gu.length >> 1] || 0, O = []; if (gu.length < 3) return O;
  // Seviye yazısı olan her istasyon "0" rakamından bulunur, ikon onun sol üstünde aranır
  const u = or / 60, z0 = RK.find(r => r[0] === '0')[1], sek = (x, y, q) => { let e = { v: -1 }, iki = -1; const P = []; for (const a of A) { let m = -1, z = null; for (const t of [.9, .97, 1.04, 1.12]) for (const i of [-5, -2.5, 0, 2.5, 5]) for (const k of [-5, -2.5, 0, 2.5, 5]) { const X = x + i * u, Y = y + k * u, Q = q * t, key = X + ',' + Y + ',' + Q, n = P[key] ??= nor(al(X, Y, Q, Q, 32, 32)), v = ncc(n, a.b); if (v > m) { m = v; z = { a, v, x: X, y: Y, q: Q }; } } if (m > e.v) { iki = e.v; e = z; } else if (m > iki) iki = m; } return { ...e, iki }; };
  const Z = [], gw = Math.round(12 * u), gh = Math.round(18 * u); for (let y = Math.ceil(gh / 2); y < H - gh; y++) for (let x = Math.round(90 * f); x < W - gw; x++) { let a = 0, b = 0; for (let k = 1; k <= 6 * u; k++) { a = Math.max(a, L[y * W + x - k]); b = Math.max(b, L[y * W + x + k]); } if (a < 110 || b < 110) continue; const v = ncc(nor(al(x, y, 12 * u, 18 * u, 12, 18)), z0); if (v > .7) Z.push({ x, y, v }); }
  Z.sort((a, b) => b.v - a.v); const ZZ = []; for (const z of Z) if (!ZZ.some(q => Math.abs(q.x - z.x) < 12 * u && Math.abs(q.y - z.y) < 12 * u)) ZZ.push(z);
  for (const z of ZZ) { let n = z; for (const t of [.92, 1, 1.08]) for (const i of [-.5, 0, .5]) for (const k of [-.5, 0, .5]) { const v = ncc(nor(al(z.x + i, z.y + k, 12 * u * t, 18 * u * t, 12, 18)), z0); if (v > n.v || !n.t) n = { v, x: z.x + i, y: z.y + k, t }; }
    let r = -1, rv = 0; for (const [k, t] of RK) if (k !== '0') for (const i of [-1, -.5, 0, .5, 1]) for (const q of [-.7, 0, .7]) { const v = ncc(nor(al(n.x + (12 * n.t + i) * u, n.y + q * u, 12 * u * n.t, 18 * u * n.t, 12, 18)), t); if (v > rv) { rv = v; r = +k; } }
    const e = sek(n.x - 20 * u, n.y - 26 * u, or); if ((e.v > .6 && e.v - e.iki > .06) || (e.v > .44 && e.v - e.iki > .15)) O.push({ k: e.a.k, v: e.v, iki: e.iki, x: e.x, y: e.y, q: e.q, s: rv > .72 ? r : -1, sv: n.v, rv }); }
  O.sort((a, b) => b.v - a.v); const SN = []; for (const o of O) if (!SN.some(x => x.k === o.k)) SN.push(o);
  // Sağ üstte ok (kurulabilir) ya da sağ altta kilit var mı
  const dolu = (e, a, b) => { const k = e.q / 60, p = al(e.x + a * k, e.y + b * k, 14 * k, 16 * k, 14, 16); let n = 0; for (const v of p) if (v > 120) n++; return n / p.length; };
  // Yazısız olanlar: yalnız ikonu çok net görünenler
  for (const e of E) if (e.v > .8 && e.x > 90 * f && Math.abs(e.q / or - 1) < .2 && ky(e) > .8 && !SN.some(o => o.k === e.a.k || Math.hypot(o.x - e.x, o.y - e.y) < 30 * f)) SN.push({ k: e.a.k, v: e.v, x: e.x, y: e.y, q: e.q, s: 0, tam: dolu(e, 21, -23) < .12 && dolu(e, 24, 26) < .12, sv: 0, rv: 0 });
  return SN;
};

// ---- hideout'u ekrandan okuma ----
let HOK = null; const hoAl = async src => {
  HOK ??= await (await fetch('hikon.json')).json(); const W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, W, H).data; await new Promise(r => setTimeout(r, 30));
  const O = hoBak(d, W, H, HOK.T, HOK.R); return O.length >= 3 && O.some(o => o.s > 0) ? O : null;
};
// Yalnız kesin okunan seviyeler yazılır ve seviye düşürülmez
const hoYaz = O => {
  const st = me(), Y = [], az = [], yok = []; let n = 0; for (const o of O) { const h = D.hideout.find(x => x.k === o.k); if (!h) continue; const s = o.s > 0 ? o.s : o.s === 0 && o.tam && h.l.length === 1 ? 1 : 0, a = lvl(st, h); if (o.s < 0 || s > h.l.length) { yok.push(h); continue; } if (!s) continue; n++; if (s > a) Y.push([h, s]); else if (s < a) az.push([h, s, a]); }
  if (Y.length) { mark(); Y.forEach(([h, s]) => { st.hid[h.k] = s; }); save(); }
  const ad = h => IN ? h.en || h.n : h.n, yz = [Y.length ? eL(`Güncellendi: ${Y.map(([h, s]) => `${ad(h)} ${s}`).join(', ')}`, `Updated: ${Y.map(([h, s]) => `${ad(h)} ${s}`).join(', ')}`) : eL('Hepsi zaten doğru', 'Everything was already right'), az.length ? eL(`Burada daha yüksek yazıyor: ${az.map(([h, s, a]) => `${ad(h)} ${a}, oyunda ${s}`).join('; ')}`, `Higher here than in game: ${az.map(([h, s, a]) => `${ad(h)} ${a}, in game ${s}`).join('; ')}`) : '', yok.length ? eL(`Seviyesi okunamadı: ${yok.map(ad).join(', ')}`, `Could not read: ${yok.map(ad).join(', ')}`) : ''].filter(Boolean).join('. ');
  return { ad: eL(`Hideout okundu: ${n} istasyon`, `Hideout read: ${n} stations`), yz, Y };
};
const hoDosya = async f => { const e = $('#hoS'); if (e) e.textContent = eL('Okunuyor…', 'Reading…'); let m = ''; try { const b = await createImageBitmap(f), O = await hoAl(b); b.close(); if (O) { const r = hoYaz(O); m = `${r.ad}. ${r.yz}.`; if (r.Y.length) { render(); toast(r.ad, true); } } else m = eL('Görüntüde hideout bulunamadı. İstasyon ikonları görünürken ekranın tamamını al.', 'No hideout found. Capture the whole screen while the station icons are visible.'); } catch (x) { m = eL('Görüntü okunamadı, tekrar dene.', 'Could not read the picture, try again.'); } const y = $('#hoS'); if (y) y.textContent = m; };
document.addEventListener('change', e => { if (e.target.id === 'hof' && e.target.files[0]) hoDosya(e.target.files[0]); });
document.addEventListener('paste', e => { if (tab !== 'hideout') return; const i = [...(e.clipboardData || {}).items || []].find(i => /^image\//.test(i.type)); if (i) { e.preventDefault(); hoDosya(i.getAsFile()); } });
const hoHtml = () => { const k = window.raidApp && OY.st && OY.st.kis && OY.st.kis.stash; return `<div class="band" style="margin-bottom:14px"><div class="row"><label class="btn p">${eL('Hideout’u ekran görüntüsünden oku', 'Read my hideout from a screenshot')}<input type="file" id="hof" accept="image/*" hidden></label><span id="hoS" role="status" class="mut"></span></div><p class="mut" style="margin-top:8px">${k ? eL(`Oyunda hideout’u aç, istasyon ikonları görünürken ${esc(k)} tuşuna bas; seviyeler kendiliğinden işaretlenir. `, `Open your hideout in game and press ${esc(k)} while the station icons are visible; levels get marked by themselves. `) : ''}${k ? eL('Ya da ', 'Or ') : ''}${eL((k ? 'e' : 'E') + 'kran görüntüsünü seç, istersen buraya Ctrl + V ile yapıştır. Ekrana sığmayanlar için görüntüyü kaydırıp tekrarla. Duvarın aşaması ikonda yazmaz, onu elle gir.', (k ? 'c' : 'C') + 'hoose a screenshot, or paste it here with Ctrl + V. Move the view and repeat for stations that do not fit. The wall’s stage is not shown on its icon, so set it by hand.')}</p></div>`; };

/* ---------- başlangıç ---------- */
(async () => {
  try { D = await fetch('data.json').then(r => { if (!r.ok) throw 0; return r.json(); }); } catch (e) { $('#load').textContent = 'Oyun verisi yüklenemedi. Sayfayı yenile.'; return; }
  if (IN) D.hideout.forEach(h => { h.n = h.en || h.n; });
  if (D.t) $('#veridt').textContent = new Date(D.t + 'T12:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
  for (const m of 'srp') { const list = D.tasks.filter(t => t.md.includes(m)); TM[m] = { list, by: Object.fromEntries(list.map(t => [t.id, t])) }; }
  if (RA) { RA.hazir(); setInterval(() => RA.hazir(), 4000); for (const e of ['hashchange', 'click', 'focus']) addEventListener(e, () => setTimeout(() => RA.hazir(), 300)); }
  fetch('loot.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { LT = j; if (tab === 'raid') { M.lo = null; lootUi(); draw(); } }).catch(() => {});
  fetch('degisim.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { CHG = j; if (tab === 'guncel') chgUi(); }).catch(() => {});
  fetch('guide.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { GD = j; if (tab === 'gorev') { if (!typing()) upd(); else taskList(); } if (tab === 'raid' && ui.sel) refreshRaid(); }).catch(() => {});
  fetch('market.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { MK = j; j.items.forEach((x, i) => { MI[x[0]] = i; }); if (tab === 'pazar') vMarket(); if (tab === 'esya') upd(); if (UST && $('.plan')) ustCiz(); }).catch(() => { mkErr = true; if (tab === 'pazar') mList(); });
  D.hideout.forEach(h => { STN[h.id] = h; }); D.maps.forEach(m => { MAPS[m.k] = m; MN[m.k] = m.n; });
  D.tasks.forEach(t => { H2T[hash(t.id)] = t.id; t.o.forEach(o => { if (o.i) { const k = o.i.join('|'); H2I[hash(k)] = k; } }); }); D.hideout.forEach(h => h.l.forEach(l => l.i.forEach(([i]) => { H2I[hash(i)] = i; })));
  let saved; try { saved = JSON.parse(localStorage.getItem(KEY + '-ui')).tab; } catch (e) {}
  if (typeof UST !== 'undefined' && UST) { ui.vw = ui.vw === '3d' ? 'game' : ui.vw; tab = 'raid'; ustCiz(true); } else go(location.hash.slice(1) || saved || 'raid');
  const use = async n => { try { return window.claude && window.claude.use ? await window.claude.use(n) : null; } catch (e) { return null; } };
  use('desktop').then(d => { desk = d; if (tab === 'takim') installUi(); });
  try {
    const [db, user] = await Promise.all([use('db'), use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress'), snap = await ref.get(), d = snap.exists ? snap.data() : null;
    if (d && d.t > S.t) { adopt(JSON.parse(d.json)); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} render(); cloudOk = true; }
    if (!d && snap.metadata && snap.metadata.fromCache) return;
    liveRef = db.doc('team/' + id); liveState = 'hazır'; pushLive();
    db.collection('team').onSnapshot(q => { const L = []; q.docs.forEach(d => { if (d.id === id) return; try { const v = d.data(); JSON.parse(v.json).forEach(o => L.push(fromPayload(o, v.t))); } catch (e) {} }); LV = L; if (typing()) return; if (tab === 'takim') vTeam(); else upd(); }, () => {});
    cloud = ref; if (S.t && (!d || S.t > d.t)) pushCloud(); else cloudOk = true;
  } catch (e) {}
})();
}
