'use strict';
// Oyunun resmî yakıt sayacı (sezon Flea Market'i). Yalnız herkese açık sayfa okunur; en sık 10 dakikada bir.
const URL_ = 'https://www.escapefromtarkov.com/site/api/v1/counter/untar-control';
const coz = h => {
  const t = String(h).replace(/data:[^"')]+/g, '').replace(/<(svg|style|script)[\s\S]*?<\/\1>/g, ''), say = s => +String(s).replace(/[^\d]/g, ''), yazi = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const c = /class="counter">([\s\S]*?)<\/div>/.exec(t), l = c ? say(yazi(c[1])) : 0; if (!(l > 1e5 && l < 1e10)) throw Error('sayaç');
  const b = n => { const m = new RegExp(n + '\\s*L\\.?\\s*[–-]\\s*([\\d\\s.,]+)').exec(yazi(t)); return m ? say(m[1]) : 0; }, g = []; let lim = 0;
  for (const p of t.split(/class="untar-goal(?: [^"]*)?"/).slice(1)) { const v = /__value">\s*([\d.,]+)\s*mil/.exec(p); if (!v) continue; const y = yazi(p), a = /limit (\+?)(\d+)/.exec(y), k = /comiss?ion (\d+)|commission (\d+)/.exec(y), m = /letters (\d+)/.exec(y); if (a) lim = a[1] ? lim + +a[2] : +a[2]; g.push([Math.round(parseFloat(v[1].replace(',', '.')) * 1e6), lim, k ? +(k[1] || k[2]) : 0, m ? +m[1] : 0]); }
  return { l, b5: b(5), b3: b(3), g, t: Date.now() };
};
let son = null, bek = null, hata = 0;
const al = net => {
  if (son && Date.now() - son.t < 6e5) return Promise.resolve(son); if (hata && Date.now() - hata < 12e4) return Promise.resolve(son);
  return bek ??= (async () => { try { const r = await net.fetch(URL_, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(45000) }); if (!r.ok) throw Error(r.status); son = coz((await r.json()).template); hata = 0; } catch (e) { hata = Date.now(); } bek = null; return son; })();
};
module.exports = { coz, al };
