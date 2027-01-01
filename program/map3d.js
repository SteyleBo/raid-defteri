'use strict';
// 3D harita: SVG çizimindeki zemin doku olur, bina ve kaya şekilleri yükseltilir. Yükseklikler temsilîdir.
const Map3D = (() => {
  const LIBS = ['lib/three.min.js', 'lib/SVGLoader.js', 'lib/OrbitControls.js'];
  let libs = null, cur = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const load = () => libs ??= (async () => { for (const l of LIBS) await script(l); })().catch(e => { libs = null; throw e; });
  const UP = /^(buildings?|roofs|walls?|wall|bunker_entr|plane)(-\d)?$/i, ROCK = /^(rocks|mountains)$/i, FLOOR = /^(buildings|floors?|walls?|structure)-\d$/i;
  const svgOf = (text, keep) => { const d = new DOMParser().parseFromString(text, 'image/svg+xml'); keep(d.documentElement); return d.documentElement; };
  const texture = async (text, base, W, H) => {
    const el = svgOf(text, r => { for (const g of [...r.children]) if (g.tagName === 'g' && g.id !== base) g.remove(); for (const g of [...r.querySelectorAll('g')]) if (UP.test(g.id)) g.remove(); });
    const k = Math.min(4096 / Math.max(W, H), 8), w = Math.round(W * k), h = Math.round(H * k); el.setAttribute('width', w); el.setAttribute('height', h);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el)); await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#2f4148'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  };
  // Detaylı harita (eğik görüntü) düz zemine ve binalara giydirilir; yazı ve ikonlar maskeyle silinip çevresinin rengiyle doldurulur
  const resim = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const fotoYukle = async (F, max) => {
    const p = F.ph, k = Math.min(1, max / Math.max(p.w, p.h)), c = tuval(p.w * k, p.h * k), x = c.getContext('2d'), T = []; for (let i = 0; i * p.t < p.w; i++) for (let j = 0; j * p.t < p.h; j++) T.push([i, j]);
    await Promise.all(T.map(async ([i, j]) => { const im = await resim(`photo/${p.s}-${i}-${j}.webp`); x.drawImage(im, i * p.t * k, j * p.t * k, im.width * k + 1, im.height * k + 1); }));
    x.drawImage(await resim(`maps/${F.k}-a.webp`), 0, 0, c.width, c.height); return c;
  };
  // Kapalı haritalar: çatısız, katlar üst üste. Duvarlar çizimdeki siyah duvarların ince dilimleriyle yükselir
  const katCiz = async (text, K, w, h, foto) => {
    // Gerçek görüntü: zemin oyundan, duvarlar çizimden ya da zeminin kenarından
    const G = K.gor; if (G) { const Z = tuval(w, h); Z.getContext('2d').drawImage(G, 0, 0, w, h); if (K.hazir) try { const i = await resim(`maps/${K.hazir}-${K.id}-v.webp`), c = tuval(w, h); c.getContext('2d').drawImage(i, 0, 0, w, h); return [Z, c]; } catch (e) {}
      // Duvarın rengi yanındaki zeminden gelir: kenar pikselleri dışa taşırılıp yumuşatılır; duvar dipleri zeminde gölgelenir
      if (!text) { const c = tuval(w, h), x = c.getContext('2d'), m = tuval(w, h), y = m.getContext('2d'), r = Math.max(2, w / K.en * .32), tas = (X, R, n) => { for (let i = 0; i < n; i++) X.drawImage(G, Math.cos(i * 2 * Math.PI / n) * R, Math.sin(i * 2 * Math.PI / n) * R, w, h); };
        tas(y, r, 20); y.globalCompositeOperation = 'destination-out'; y.drawImage(G, 0, 0, w, h);
        const b = tuval(w / 8, h / 8), q = b.getContext('2d'); q.filter = 'blur(2px)'; for (const R of [r * 3, r * 1.6, r * .6]) for (let i = 0; i < 12; i++) q.drawImage(G, Math.cos(i * Math.PI / 6) * R / 8, Math.sin(i * Math.PI / 6) * R / 8, b.width, b.height); q.filter = 'none';
        x.drawImage(b, 0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
        const g = tuval(w / 4, h / 4), v = g.getContext('2d'); v.filter = `blur(${Math.max(1, w / K.en * .5 / 4).toFixed(1)}px)`; v.drawImage(m, 0, 0, g.width, g.height); v.filter = 'none'; v.globalCompositeOperation = 'source-in'; v.fillStyle = '#000'; v.fillRect(0, 0, g.width, g.height);
        const zx = Z.getContext('2d'); zx.globalCompositeOperation = 'source-atop'; zx.globalAlpha = .85; zx.drawImage(g, 0, 0, w, h); zx.globalAlpha = 1; zx.globalCompositeOperation = 'source-over'; return [Z, c]; }
      const [, V] = await katCiz(text, { ...K, gor: null }, w, h, null); return [Z, V]; }
    const ciz = async sil => { const el = svgOf(text, r => { for (const g of [...r.children]) if (g.tagName === 'g') { if (g.id !== K.id) g.remove(); else { g.removeAttribute('style'); g.removeAttribute('class'); } } if (sil) sil(r); }); el.setAttribute('width', w); el.setAttribute('height', h); const i = await resim('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el))), c = tuval(w, h); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, w, h); return c; };
    const Z = await ciz(r => r.querySelectorAll('[id=Arrows],[id^=Stairs-]').forEach(g => foto && g.remove())), zx = Z.getContext('2d'), D = zx.getImageData(0, 0, w, h), d = D.data;
    const V = await ciz(r => { r.querySelectorAll('[id=Arrows]').forEach(g => g.remove()); if (foto) r.querySelectorAll('g').forEach(g => { if (/^(Floor|Ledge|Obstacles|Stairs|Connector)/.test(g.id)) g.remove(); }); }), vx = V.getContext('2d'), E = vx.getImageData(0, 0, w, h), e = E.data; let ph = null;
    if (foto) { const q = tuval(w, h), x = q.getContext('2d', { willReadFrequently: true }); foto(x, K.foto, w, h); ph = x.getImageData(0, 0, w, h).data; }
    // Detaylı çizimde duvarlar siyah çizgi: aydınlık zemine yakın olan siyahlar duvar sayılır
    let dv = null; if (ph) { const R = Math.max(3, Math.round(h / 300)), B = new Uint8Array(w * h), C = new Uint8Array(w * h); dv = new Uint8Array(w * h); const mx = i => Math.max(ph[i * 4], ph[i * 4 + 1], ph[i * 4 + 2]); for (let y = 0; y < h; y++) { let son = -99; for (let x = 0; x < w; x++) { const i = y * w + x; if (mx(i) > 88 && d[i * 4 + 3] > 128) son = x; if (x - son <= R) B[i] = 1; } son = 1e9; for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (mx(i) > 88 && d[i * 4 + 3] > 128) son = x; if (son - x <= R) B[i] = 1; } }
      for (let x = 0; x < w; x++) { let son = -99; for (let y = 0; y < h; y++) { const i = y * w + x; if (B[i]) son = y; if (y - son <= R) C[i] = 1; } son = 1e9; for (let y = h - 1; y >= 0; y--) { const i = y * w + x; if (B[i]) son = y; if (son - y <= R) C[i] = 1; } } for (let i = 0; i < w * h; i++) dv[i] = C[i] && mx(i) < 13 ? 1 : 0;
      // benek temizliği
      const E2 = dv.slice(); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (!E2[i]) continue; let n = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) n += E2[i + a * w + b]; if (n < 11) dv[i] = 0; } }
    for (let i = 0; i < d.length; i += 4) {
      // duvar: çizimde siyah olan yerler
      const a = e[i + 3], koyu = Math.max(e[i], e[i + 1], e[i + 2]) < 52; e[i + 3] = a > 110 && koyu || dv && dv[i >> 2] ? 255 : 0; if (!d[i + 3]) continue;
      if (ph) { const m = Math.max(ph[i], ph[i + 1], ph[i + 2]), yes = ph[i + 1] - ph[i] > 12 && ph[i + 1] - ph[i + 2] > 12, mavi = ph[i + 2] - ph[i] > 50, t = yes ? [1.0, 1.02, .8] : mavi ? [1, 1, 1] : [1.07, 1.03, .95]; for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, (18 + m * .0 + ph[i + j] * 1.06) * t[j]); }
      else if (!koyu) { const m = Math.max(d[i], d[i + 1], d[i + 2]), n = Math.min(d[i], d[i + 1], d[i + 2]), gri = m - n < 8; for (let j = 0; j < 3; j++) d[i + j] = Math.min(235, (gri ? d[i + j] * 1.5 * [.94, 1, 1.04][j] : n + (d[i + j] - n) * .85 + 42)); }
    }
    zx.putImageData(D, 0, 0); vx.putImageData(E, 0, 0); return [Z, V];
  };
  const katlar = async (me, scene, text, W, H, S, F, draw, maxT) => {
    const k = Math.min(Math.min(maxT, innerWidth < 800 ? 1536 : 2560) / Math.max(W, H), 18), w = Math.round(W * k), h = Math.round(H * k), ph = F.foto, yh = F.duvar, L = {}; let foto = null; if (F.al) { const R = await Promise.all(F.kat.map(q => F.al(q.ger).then(resim).catch(() => null))); if (me.dead) return null; if (R.every(Boolean)) F.kat.forEach((q, i) => { q.gor = R[i]; q.en = W; }); else if (F.zm) throw Error('harita inmedi'); else F.kat.forEach(q => { q.hazir = null; }); }
    if (ph && !F.kat.every(q => q.gor)) { const T = []; for (let i = 0; i * ph.t < ph.w; i++) for (let j = 0; j * ph.t < ph.h; j++) T.push(resim(`photo/${ph.s}-${i}-${j}.webp`).then(im => [i * ph.t, j * ph.t, im])); const R = await Promise.all(T); foto = (x, b, w, h) => { const X = b[0] * ph.w, Y = b[1] * ph.h, kx = w / (b[2] * ph.w), ky = h / (b[3] * ph.h); for (const [a, c, im] of R) x.drawImage(im, (a - X) * kx, (c - Y) * ky, im.width * kx + 1, im.height * ky + 1); }; }
    const tx = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.premultiplyAlpha = false; (me.ek ??= []).push(t); return t; }, geo = new THREE.PlaneGeometry(W, H), vs = 'varying vec2 vU, vP; void main() { vU = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    let govde = null; const vsD = 'varying vec2 vP; varying vec3 vW; void main() { vP = position.xy; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    for (const K of F.kat) {
      const [Z, V] = await katCiz(text, K, w, h, foto && K.foto ? foto : null); if (me.dead) return null; if (K.id === '0' && F.kat.length > 6) { const b = tuval(w / 6, h / 6), x = b.getContext('2d'); x.drawImage(Z, 0, 0, b.width, b.height); const D = x.getImageData(0, 0, b.width, b.height), d = D.data; for (let y = 0; y < b.height; y++) { let p = -1, r = -1; for (let i = 0; i < b.width; i++) if (d[(y * b.width + i) * 4 + 3] > 128) { if (p < 0) p = i; r = i; } for (let i = p; p >= 0 && i <= r; i++) d[(y * b.width + i) * 4 + 3] = 255; } x.putImageData(D, 0, 0); govde = tx(b); } const g = new THREE.Group(), kis = { value: 1 }, zt = tx(Z), vt = tx(V);
      const zem = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { kis, t: { value: zt }, doku: { value: K.foto || K.gor ? 0 : 1 } }, vertexShader: vs, fragmentShader: `uniform sampler2D t; uniform float doku, kis; varying vec2 vU, vP; float r(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main() { vec4 c = texture2D(t, vU); if (c.a < .5) discard; vec3 o = c.rgb / max(c.a, .01); vec2 q = vP / 2., f = abs(fract(q) - .5), w = fwidth(q); float ince = 1. - smoothstep(.15, .5, max(w.x, w.y)), d = max(smoothstep(.5 - w.x * 1.5, .5, f.x), smoothstep(.5 - w.y * 1.5, .5, f.y)); ${K.gor ? `o = pow(o, vec3(${F.zm ? '.96' : '.84'})) * ${((F.par || 1.3) * (F.zm ? 1.22 : 1)).toFixed(2)};${F.zm ? ' o = max(vec3(0.), mix(vec3(dot(o, vec3(.3, .55, .15))), o, 1.45));' : ''} o = o / (1. + max(0., max(o.r, max(o.g, o.b)) - .7) * .7);` : ''} o *= 1. + doku * ince * ((r(floor(q)) - .5) * .09 - d * .22); gl_FragColor = vec4((gl_FrontFacing ? o : o * .25) * kis, 1.); }` })); g.add(zem);
      const N = F.kat.length > 6 ? 14 : 28, zd = F.zm && K.gor, gemi = F.kat.length > 6, duz = i => { const t = i / N, y = yh * t; return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { kis, t: { value: vt } }, vertexShader: vs, fragmentShader: `uniform sampler2D t; uniform float kis; varying vec2 vU, vP; float r(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 a = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r(a), r(a + vec2(1., 0.)), f.x), mix(r(a + vec2(0., 1.)), r(a + 1.), f.x), f.y); }
        void main() { vec4 c = texture2D(t, vU); if (c.a < .5) discard; vec3 z = c.rgb / max(c.a, .01); float l = dot(z, vec3(.3, .55, .15)), y = ${y.toFixed(3)}, iz = n(vP * .9), ak = n(vP * 2.6); vec3 o;
          ${gemi ? `float kar = smoothstep(.30, .48, l) * (1. - smoothstep(.06, .16, max(z.r, max(z.g, z.b)) - min(z.r, min(z.g, z.b)))), kir = smoothstep(.05, .14, z.r - z.g);
          vec3 ic = mix(vec3(.50, .55, .47), vec3(.62, .55, .42), smoothstep(.02, .10, z.r - z.b)); ic = mix(ic, vec3(.47, .17, .13), kir * step(z.g, .34)); vec3 dis = y < ${(yh * .42).toFixed(2)} ? vec3(.52, .15, .11) : vec3(.74, .76, .76); o = mix(ic, dis, kar); o *= .80 + .28 * iz; o = mix(o, vec3(.38, .20, .10), smoothstep(.70, .95, ak) * .55); o = mix(o, vec3(.86, .89, .91), kar * ${i >= N - 1 ? '.85' : i > N - 4 ? 'smoothstep(.45, .75, iz)' : '0.'});`
          : `vec3 ton = z / max(l, .06); o = mix(vec3(.47, .45, .41), vec3(.43, .29, .22), smoothstep(.10, .22, (z.r - z.b) / max(l, .06) * .5)); o *= mix(vec3(1.), ton, .55); float sira = floor(y / .34), yat = vP.x * .8 + vP.y * .8 + mod(sira, 2.) * .35, tug = smoothstep(.62, .78, n(vP * .22 + 7.)) * .8; o = mix(o, vec3(.40, .27, .21) * (.88 + .24 * r(vec2(floor(yat / .7), sira))), tug); o *= 1. - tug * .45 * max(step(fract(y / .34), .24), step(fract(yat / .7), .08));
          float bant = (1. - tug) * step(y, 1.35); o = mix(o, vec3(.24, .35, .31), bant * .75); o = mix(o, vec3(.72, .56, .16), (1. - tug) * step(1.35, y) * step(y, 1.5) * .55); o *= .72 + .42 * iz; o = mix(o, vec3(.17, .14, .11), smoothstep(.52, .9, ak) * ${(.75 * t).toFixed(2)}); o = mix(o, vec3(.36, .18, .09), smoothstep(.72, .95, n(vP * 1.6 + 30.)) * .5);`}
          o *= ${(i === N ? (gemi ? 1.05 : .62) : .52 + .62 * t).toFixed(3)}; ${i === N && !gemi ? 'o = mix(o, vec3(.20, .19, .17), .45);' : ''} gl_FragColor = vec4(o * kis * ${gemi ? '1.08' : '1.25'}, 1.); }` }); }, duv = i => zd ? duz(i) : new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { kis, t: { value: vt }, g: { value: zt } }, vertexShader: vs, fragmentShader: `uniform sampler2D t, g; uniform float kis; varying vec2 vU, vP; void main() { vec4 c = texture2D(t, vU);${K.gor && K.hazir ? ` if (c.a < .87) c.rgb = pow(texture2D(g, vU).rgb, vec3(.84)) * ${(F.par || 1.3).toFixed(2)};` : ''} if (c.a < ${K.hazir && i > N * .62 ? '.87' : '.5'}) discard; gl_FragColor = vec4(${K.hazir ? `(c.a < .87 ? c.rgb * ${(i >= N * .6 ? 1.12 : .55 + .45 * i / N).toFixed(3)} : ${i === N ? 'vec3(.56, .53, .47)' : i < N * .46 ? `c.rgb * ${(.62 + .7 * i / N).toFixed(3)}` : i < N * .5 ? 'vec3(.20, .19, .17)' : `vec3(.70, .66, .56) * ${(.55 + .5 * i / N).toFixed(3)}`})` : i === N ? (ph || F.zm ? 'vec3(.80, .77, .70)' : 'vec3(.86, .88, .90)') : `vec3(${ph || K.gor && F.zm ? '.50, .47, .42' : '.46, .50, .54'}) * ${(0.5 + .6 * i / N).toFixed(3)}`} * kis, 1.); }` });
      for (let i = 1; i <= N; i++) { const p = new THREE.Mesh(geo, duv(i)); p.position.z = yh * i / N; g.add(p); }
      g.rotation.x = -Math.PI / 2; g.position.y = K.y; scene.add(g); L[K.id] = { g, kis, y: K.y };
    }
    scene.background = new THREE.Color('#121516'); let sec = null, deniz = null; const tek = { value: 1 }; const enAlt = Math.min(...F.kat.map(q => q.y));
    if (F.kat.length > 6) { scene.background = new THREE.Color(.114, .149, .169); deniz = new THREE.Mesh(new THREE.PlaneGeometry(H * 9, H * 9), new THREE.ShaderMaterial({ uniforms: { gov: { value: govde }, tek }, vertexShader: vsD, extensions: { derivatives: true }, fragmentShader: `uniform sampler2D gov; uniform float tek; varying vec2 vP; varying vec3 vW; float r(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 a = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r(a), r(a + vec2(1., 0.)), f.x), mix(r(a + vec2(0., 1.)), r(a + 1.), f.x), f.y); }
      float fb(vec2 p) { float v = 0., g = .5; for (int i = 0; i < 5; i++) { v += g * n(p); p = mat2(.8, .6, -.6, .8) * p * 2.07 + 3.1; g *= .5; } return v; }
      vec2 vo(vec2 q) { vec2 a = floor(q), f = fract(q), m = vec2(9.); float b = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), p = g + vec2(r(a + g), r(a + g + 31.)) - f; float d = dot(p, p); if (d < b) { b = d; m = p; id = r(a + g + 7.); } }
        float k = 9.; for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) { vec2 g = vec2(float(x), float(y)), p = g + vec2(r(a + g), r(a + g + 31.)) - f; if (dot(p - m, p - m) > .0001) k = min(k, dot(.5 * (m + p), normalize(p - m))); } return vec2(k, id); }
      void main() { vec2 e = vec2(fb(vP * .035), fb(vP * .035 + 40.)) - .47, k = vP + e * 46.; float fw = length(fwidth(vP)), h = fb(vP * .11), h2 = fb(vP * .11 + vec2(.09, .09)), ince = fb(vP * .7) - .47;
        vec3 su = vec3(.045, .085, .105), c = mix(vec3(.30, .355, .39), vec3(.47, .52, .55), smoothstep(.3, .66, fb(vP * .018 + 11.))); c *= 1. + (h - h2) * 2.6 + ince * .22 * (1. - smoothstep(.5, 2., fw));
        vec2 b = vo(k / 70.); float cat = b.x * 70., gen = 1.1 * smoothstep(.35, .62, n(vP * .02 + 5.)) + .12; c *= .93 + .12 * b.y; c = mix(c, su * 1.5, (1. - smoothstep(gen, gen + .5 + fw, cat)) * .85);
        // geminin açtığı su yolu: kıçtan geriye, içinde kırık buz
        float kx = abs(vP.x + e.x * 22. * smoothstep(60., 300., vP.y)), ya = 15. + 7. * n(vec2(vP.y * .06, 3.)) + e.y * 8., yol = (1. - smoothstep(ya, ya + 1.6, kx)) * smoothstep(0., 20., vP.y), sol = 1. - smoothstep(240., 620., vP.y);
        vec2 q = vo((vP + e * 12.) / 5.2); float par = step(.30 + .34 * smoothstep(0., 260., -vP.y + 260.) * .6, q.y) * smoothstep(.05, .12, q.x - .08 * q.y); vec3 kb = mix(su, vec3(.36, .42, .455) * (.75 + .4 * q.y), par * .9); c = mix(c, mix(c * .9, kb, sol), yol);
        vec2 u = vec2(vP.x / ${W.toFixed(1)} + .5, vP.y / ${H.toFixed(1)} + .5); float g = 0., kn = 0.; if (u.x > -.2 && u.x < 1.2 && u.y > -.05 && u.y < 1.05) { vec2 cl = clamp(u, .004, .996); g = texture2D(gov, cl).a * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5); for (int i = 0; i < 8; i++) { float a = float(i) * .785; vec2 o = u + vec2(cos(a) * 1.5 / ${W.toFixed(1)}, sin(a) * 1.5 / ${H.toFixed(1)}); kn = max(kn, texture2D(gov, clamp(o, .004, .996)).a * step(abs(o.x - .5), .5) * step(abs(o.y - .5), .5)); } }
        c = mix(c, su, kn * tek * .9); c = mix(c, vec3(.065, .07, .068), g * tek); float sis = smoothstep(${(H * .9).toFixed(1)}, ${(H * 3.1).toFixed(1)}, distance(cameraPosition, vW)); gl_FragColor = vec4(mix(c, vec3(.114, .149, .169), sis), 1.); }` })); deniz.rotation.x = -Math.PI / 2; deniz.renderOrder = -1; scene.add(deniz); }
    const goster = id => { sec = L[id] ? id : ''; for (const [n, x] of Object.entries(L)) { const alt = sec && n !== sec && n === F.taban && L[sec].y > 0; x.g.visible = !sec || n === sec || alt; x.g.position.y = alt ? -F.duvar - 2 : sec ? 0 : x.y; x.kis.value = alt ? .3 : 1; } if (deniz) { deniz.position.y = sec ? -4 : enAlt - 4; tek.value = sec && +sec > -2 && +sec < 2 ? 1 : 0; } const hep = !sec; if (hep !== me.hep) { me.hep = hep; me.ev(); } else draw(); };
    return { goster, yuk: id => { const x = L[id] || L[F.taban]; return sec && L[sec] !== x ? null : sec ? 0 : x.y; } };
  };
  // Liman: fotoğrafı yok. Her yapının rengi ve boyu şeklinden çıkar: konteyner, tank, depo, bina
  const TON = 'vec3 ton(vec3 c) { float w = smoothstep(.115, .07, max(c.r, c.b)) * smoothstep(.0, .012, c.g - c.r) * step(c.r, c.g); c = pow(c, vec3(.78)) * 1.42 * vec3(1.02, 1., .96); c = mix(c, vec3(.10, .195, .235), w * .85); return c / (1. + max(0., max(c.r, max(c.g, c.b)) - .7) * .7); }';
  const liman = (sh, k) => {
    const P = sh.getPoints(4).map(p => [p.x * k, p.y * k]); let en = [1e9, 1, 1]; for (let i = 0; i < 18; i++) { const c = Math.cos(i * Math.PI / 36), s = Math.sin(i * Math.PI / 36), X = P.map(p => p[0] * c + p[1] * s), Y = P.map(p => p[1] * c - p[0] * s), w = Math.max(...X) - Math.min(...X), h = Math.max(...Y) - Math.min(...Y); if (w * h < en[0]) en = [w * h, Math.min(w, h), Math.max(w, h)]; }
    const [al, kisa, uzun] = en, r = Math.abs(Math.sin(P[0][0] * 12.9 + P[0][1] * 78.2) * 43758.5) % 1, sec = L => L[Math.floor(r * L.length)], dolu = Math.abs(THREE.ShapeUtils.area(P.map(p => ({ x: p[0], y: p[1] })))) / al;
    if (P.length > 5 && uzun / kisa < 1.2 && dolu > .66 && dolu < .9) return kisa > 7 ? [13, 'b9b6aa', 'd6d3c6'] : [5, '8f8d84', 'aaa79b'];
    if (kisa < 4.2 && uzun > 4.5 && uzun < 32) { const c = sec([['7d3426', '9a4431'], ['2b5170', '376888'], ['8f6a26', 'ab8132'], ['355c45', '447556'], ['6e7274', '8a8f90'], ['6a2b2b', '843838']]); return [r * 7 % 1 > .6 ? 7.6 : r * 3 % 1 > .45 ? 5.2 : 2.7, c[0], c[1]]; }
    if (al > 700) { const c = sec([['8e877a', '5d6b72'], ['948d80', '6f655a'], ['7f8486', '596064'], ['968c7a', '74493b']]); return [11, c[0], c[1]]; }
    return al > 90 ? [6.5, sec(['9b9384', '8b8a84', 'a39a87']), sec(['6a6862', '5b6266', '77695a'])] : [3.4, '857f73', '9a9588'];
  };
  const stop = () => { if (!cur) return; cur.dead = true; cur.ab && cur.ab.abort(); cur.ro.disconnect(); cur.ctl.dispose(); cur.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); cur.tex && cur.tex.dispose(); (cur.ek || []).forEach(t => t.dispose()); cur.ren.dispose(); cur.ren.forceContextLoss(); cur.ren.domElement.remove(); cur = null; };
  // box: kapsayıcı, W/H: metre cinsinden harita, floors: [[id, kat no]]
  const start = async (box, text, base, floors, W, H, onDraw, F) => {
    await load(); stop(); if (!box.isConnected) return null;
    const ren = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 1, 12000), S = Math.max(W, H);
    ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; box.prepend(ren.domElement);
    scene.background = new THREE.Color('#2f4148'); 
    const ctl = new THREE.OrbitControls(cam, box); ctl.enableZoom = true; ctl.enableKeys = false; ctl.maxPolarAngle = 1.45; ctl.minDistance = S * .06; ctl.maxDistance = S * 2.2; ctl.screenSpacePanning = false; ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    const me = cur = { ren, scene, cam, ctl, dead: false };
    // Sürükleme haritanın her yerinden, ikonların üstünden de başlar; sürükleyince ikon açılmaz
    const UI = '.mc,.info,select,.mcx', ab = new AbortController(), on = (t, f, c) => box.addEventListener(t, f, { capture: !!c, signal: ab.signal, passive: false }); let p0 = null, sur = false; me.ab = ab;
    on('pointerdown', e => { p0 = e.target.closest(UI) ? null : [e.clientX, e.clientY]; sur = false; if (!p0) { ctl.enabled = false; setTimeout(() => { ctl.enabled = true; }); } }, 1);
    addEventListener('pointermove', e => { if (p0 && !sur && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 5) { sur = true; box.classList.add('surukle'); } }, { signal: ab.signal, capture: true });
    addEventListener('pointerup', () => { p0 = null; box.classList.remove('surukle'); }, { signal: ab.signal, capture: true });
    on('click', e => { if (sur) { e.stopPropagation(); e.preventDefault(); sur = false; } }, 1);
    // Tekerlek: farenin altındaki yer sabit kalır
    const ray = new THREE.Raycaster(), yer = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), P = new THREE.Vector3();
    const yak = (f, x, y) => { const r = box.getBoundingClientRect(), d = cam.position.distanceTo(ctl.target), k = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, d * f)) / d; if (x != null) ray.setFromCamera({ x: (x - r.left) / r.width * 2 - 1, y: 1 - (y - r.top) / r.height * 2 }, cam); if (x == null || !ray.ray.intersectPlane(yer, P) || P.length() > S * 1.5) P.copy(ctl.target); cam.position.sub(P).multiplyScalar(k).add(P); ctl.target.sub(P).multiplyScalar(k).add(P); ctl.update(); draw(); };
    on('wheel', e => { if (e.target.closest('.info')) { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); yak(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 20 : e.deltaY)) * .0032), e.clientX, e.clientY); }, 1);
    let raf = 0; const draw = () => { if (!raf && !me.dead) raf = requestAnimationFrame(() => { raf = 0; if (me.dead) return; ren.render(scene, cam); onDraw(); }); };
    const home = me.ev = () => { const f = Math.max(1, 1.25 / cam.aspect) * (me.hep ? 1.18 : 1); ctl.target.set(0, me.hep ? S * .05 : 0, 0); cam.position.set(0, S * .72 * f, S * .72 * f); ctl.update(); draw(); };
    const size = () => { const r = box.getBoundingClientRect(); if (!r.width) return; ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); draw(); };
    ctl.addEventListener('change', () => { const t = ctl.target, a = Math.max(-W * .6, Math.min(W * .6, t.x)) - t.x, b = Math.max(-H * .6, Math.min(H * .6, t.z)) - t.z; if (a || b) { t.x += a; t.z += b; cam.position.x += a; cam.position.z += b; } draw(); }); me.ro = new ResizeObserver(size); me.ro.observe(box); size(); home();
    if (F && F.kat) {
      const q = await katlar(me, scene, text, W, H, S, F, draw, ren.capabilities.maxTextureSize); if (!q || me.dead) return null; const v = new THREE.Vector3(); q.goster(F.sec);
      return me.api = { draw, home, goster: q.goster, zoom: f => yak(1 / f), turn: a => { cam.position.sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(ctl.target); ctl.update(); draw(); },
        odak: (u, w, f) => { const d = S * .36, y = q.yuk(f) || 0; ctl.target.set((u - .5) * W, y, (w - .5) * H); cam.position.set(ctl.target.x, y + d * .85, ctl.target.z + d * .65); ctl.update(); draw(); },
        project: (u, w, f) => { const y = q.yuk(f); if (y == null) return null; v.set((u - .5) * W, y + 1, (w - .5) * H).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * box.clientWidth, (1 - v.y) / 2 * box.clientHeight]; }, near: () => cam.position.distanceTo(ctl.target) < S * .75 };
    }
    if (F && F.liman) scene.background = new THREE.Color('#1a333c'); const hz = F && F.liman && await Promise.all([F.al('terminal-0.webp').then(resim), resim('maps/terminal-n.webp')]).catch(() => null); if (me.dead) return null; if (hz) { const mx = Math.min(innerWidth < 800 ? 2048 : 4096, ren.capabilities.maxTextureSize), T = hz.map(i => { const k = Math.min(1, mx / Math.max(i.width, i.height)), c = tuval(i.width * k, i.height * k), x = c.getContext('2d'); if (i === hz[0]) { x.fillStyle = '#0f1812'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(i, 0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.premultiplyAlpha = false; return t; }); me.tex = T[0]; (me.ek ??= []).push(T[1]); const ge = new THREE.PlaneGeometry(W, H);
      for (const y of [.5, 1, 1.5, 2, 2.6, 3.3, 4.2, 5.1, 6.2, 7.6, 9, 10.5, 12, 13.4, 14.8]) { const ma = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: T[1] }, g: { value: T[0] } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D t, g; varying vec2 vU; ${TON} void main() { float b = texture2D(t, vU).a * 16.; if (b < ${y.toFixed(1)}) discard; gl_FragColor = vec4(ton(texture2D(g, vU).rgb) * (b - ${y.toFixed(1)} < 1.5 ? 1.08 : .62 + .02 * ${y.toFixed(1)}), 1.); }` }), p = new THREE.Mesh(ge, ma); p.rotation.x = -Math.PI / 2; p.position.y = y; scene.add(p); } } else me.tex = await texture(F && F.liman ? text.replace(/#8d8a80/g, '#77756d').replace(/#2f4148/g, '#1d3138').replace(/#57585a/g, '#4a4b4c').replace(/#37414c/g, '#565349').replace(/#914833/g, '#5f4d40') : text, base, W, H); if (me.dead) return null;
    const small = S < 200, U = small ? 3 : 5, vb = svgOf(text, () => {}).getAttribute('viewBox').split(/[ ,]+/).map(Number), k = Math.min(W / vb[2], H / vb[3]), ox = -vb[2] * k / 2, oz = -vb[3] * k / 2;
    const B = F && F.b && F.b.b, sek = []; let say = 0;
    const raise = (gid, test, y, h, color, kind) => {
      let n = 0; const el = svgOf(text, r => { for (const g of [...r.children]) if (g.tagName === 'g') { if (g.id !== gid) { g.remove(); continue; } g.removeAttribute('style'); for (const c of [...g.children]) if (!(c.tagName === 'g' && test.test(c.id))) c.remove(); n += g.children.length; } });
      if (!n) return;
      const paths = new THREE.SVGLoader().parse(new XMLSerializer().serializeToString(el)).paths;
      for (const p of paths) { const st = p.userData.style || {}; if (st.fill === 'none' || !p.subPaths.length) continue; for (const sh of p.toShapes(true)) sek.push({ sh, y, h, color, kind, b: B && B[say] }), say++; }
    };
    raise(base, UP, 0, U, small ? '#7f7b73' : '#8b867b', 1); raise(base, ROCK, 0, U * .7, '#8a8270', 0);
    const tint = ['#9a9488', '#a8a295', '#b6b0a3', '#c4beb1']; for (const [id, n] of floors) raise(id, FLOOR, (n - 1) * U, U, tint[Math.min(3, n - 2)], 2);
    const veri = B && B.length === say; let A = null, Z = null;
    if (veri && F.b.f) try {
      const c = await fotoYukle(F, Math.min(innerWidth < 800 ? 2048 : 4096, ren.capabilities.maxTextureSize)); if (me.dead) return null;
      const zc = tuval(c.width, c.height), x = zc.getContext('2d'); x.drawImage(c, 0, 0); x.drawImage(await resim(`maps/${F.k}-z.webp`), 0, 0, c.width, c.height); if (me.dead) return null;
      const tx = q => { const t = new THREE.CanvasTexture(q); t.anisotropy = 8; (me.ek ??= []).push(t); return t; }; A = tx(c); Z = tx(zc); scene.background = new THREE.Color('#15191a');
    } catch (e) { A = Z = null; }
    const un = { foto: { value: A }, H1: { value: new THREE.Vector3() }, H2: { value: new THREE.Vector3() }, H3: { value: new THREE.Vector3() }, kes: { value: new THREE.Vector4() }, mer: { value: new THREE.Vector2() }, parla: { value: F && F.par || 1.5 }, renk: { value: new THREE.Vector3(...(F && F.renk || [1, 1, 1])) } };
    if (A) { const h = F.ph.H, c = F.ph.c; un.H1.value.set(h[0], h[1], h[2]); un.H2.value.set(h[3], h[4], h[5]); un.H3.value.set(h[6], h[7], h[8]); un.kes.value.set(c[0], c[1], c[2] - c[0], c[3] - c[1]); un.mer.value.set(F.cx, F.cz); }
    const ORT = `uniform sampler2D foto; uniform vec3 H1, H2, H3; uniform vec4 kes; uniform vec2 mer; uniform vec3 renk; uniform float parla;
      vec4 al(vec2 p) { vec3 g = vec3(-(p.x + mer.x) / 500., (p.y + mer.y) / 500., 1.); vec2 q = vec2(dot(H1, g), dot(H2, g)) / dot(H3, g) * 1000.; q = (q - kes.xy) / kes.zw; vec2 e = min(q, 1. - q); return vec4(texture2D(foto, vec2(q.x, 1. - q.y)).rgb, smoothstep(0., .01, min(e.x, e.y))); }
      vec3 ac(vec3 c) { c = pow(c * renk, vec3(.82)) * parla; return c / (1. + max(0., max(c.r, max(c.g, c.b)) - .75) * .6); }`;
    const zem = new THREE.ShaderMaterial({ uniforms: { ...un, foto: { value: Z }, cizim: { value: me.tex } }, vertexShader: 'varying vec2 vU, vP; void main() { vU = uv; vP = (modelMatrix * vec4(position, 1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: (A ? ORT : '') + TON + ' float rs(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } uniform sampler2D cizim; varying vec2 vU, vP; void main() { vec3 c = texture2D(cizim, vU).rgb; ' + (A ? 'vec4 f = al(vP); c = mix(vec3(.082, .098, .102), ac(f.rgb), f.a);' : '') + (hz ? ' c = ton(c);' : F && F.liman ? 'float n = 0., g = 1.; vec2 q = vP * .05; for (int i = 0; i < 5; i++) { vec2 a = floor(q), f = fract(q); f = f * f * (3. - 2. * f); n += g * .5 * (mix(mix(rs(a), rs(a + vec2(1., 0.)), f.x), mix(rs(a + vec2(0., 1.)), rs(a + 1.), f.x), f.y) - .5); q *= 2.3; g *= .62; } c *= 1. + n * .55;' : '') + ' gl_FragColor = vec4(c, 1.); }' });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), zem); pl.rotation.x = -Math.PI / 2; scene.add(pl);
    // Binalar: güneye bakan duvar ve çatı fotoğraftan, görünmeyen duvarlar binanın kendi renginden
    const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: hz ? { ...un, ger: { value: me.tex } } : un, vertexShader: 'attribute vec3 duvar, cati; attribute vec2 ek; varying vec3 vD, vC, vN, vP; varying vec2 vE; void main() { vD = duvar; vC = cati; vE = ek; vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: (A ? ORT : '') + (hz ? `uniform sampler2D ger; ${TON} ` : '') + `varying vec3 vD, vC, vN, vP; varying vec2 vE;
        void main() { vec3 n = normalize(vN); float ust = step(.5, abs(n.y)), gun = .72 + .28 * dot(n, normalize(vec3(-.55, 0., .83))); vec3 c = mix(vD * gun, vC, ust);
          if (vE.y > .5) { float s = dot(vP.xz, vec2(-n.z, n.x)), g = fwidth(s) + fwidth(vP.y), a = (1. - ust) * (1. - smoothstep(.5, 1.6, g)); vec2 q = vec2(fract(s / 3.2), fract(vP.y / 3.)); float p = step(.28, q.x) * step(q.x, .72) * step(.35, q.y) * step(q.y, .8); c = mix(c, c * .45 + vec3(.01, .02, .03), p * a * .8); }
          ${hz ? `vec3 gr = ton(texture2D(ger, vec2(vP.x / ${W.toFixed(1)} + .5, .5 - vP.z / ${H.toFixed(1)})).rgb); c = ust > .5 ? gr * 1.06 : mix(c, gr * .7, .45);` : ''}
          ${A ? 'if (vE.x > 0.) { vec4 f = al(vec2(vP.x, vP.z - vP.y * vE.x)); if (vP.y < 1.25 && f.a < .05) discard; vec3 r = ac(f.rgb); c = mix(c, r, f.a * max(ust, .6 * smoothstep(.55, .9, n.z))); }' : ''}
          gl_FragColor = vec4(c, 1.); }` });
    const rk = new THREE.Color();
    for (const s of sek) {
      const lm = F && F.liman && s.kind === 1 ? liman(s.sh, k) : null, b = lm ? [0, lm[0] * 10, lm[1], lm[2]] : veri ? s.b : null; if (A && s.kind === 2 && b && b[4]) continue;
      let h = s.h; if ((A || lm) && b && s.kind === 1) h = b[1] / 10; if (A && !s.kind) h = 1.2;
      let g; try { g = new THREE.ExtrudeBufferGeometry(s.sh, { depth: h / k, bevelEnabled: false, curveSegments: 3 }); } catch (e) { continue; }
      g.rotateX(Math.PI / 2); g.scale(k, k, k); g.translate(ox, s.y + h, oz); g.computeVertexNormals();
      const n = g.attributes.position.count, D1 = new Float32Array(n * 3), D2 = new Float32Array(n * 3), E = new Float32Array(n * 2), don = s.y && !A ? 1 + s.y / U * .05 : 1;
      const rb = b && (s.kind || A); rk.set(A && !s.kind ? '#15191a' : rb ? '#' + b[2] : s.color); const d = [rk.r, rk.g, rk.b]; rk.set(rb ? '#' + b[3] : s.color); const c = [rk.r, rk.g, rk.b], or = A && b ? (s.kind === 1 ? b[0] / b[1] : s.kind === 2 && F.b.c > 1 ? 0 : F.b.c) : 0;
      for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { D1[i * 3 + j] = d[j] * .9 * don; D2[i * 3 + j] = c[j] * don; } E[i * 2] = or; E[i * 2 + 1] = s.kind && !small && !(lm && (lm[0] < 6 || lm[0] > 12 || lm[0] === 7.6)) && !(A && s.kind === 2) ? 1 : 0; }
      g.setAttribute('duvar', new THREE.BufferAttribute(D1, 3)); g.setAttribute('cati', new THREE.BufferAttribute(D2, 3)); g.setAttribute('ek', new THREE.BufferAttribute(E, 2)); scene.add(new THREE.Mesh(g, bm));
    }
    draw();
    const v = new THREE.Vector3();
    me.api = { draw, home, zoom: f => yak(1 / f), turn: a => { cam.position.sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(ctl.target); ctl.update(); draw(); },
      odak: (u, w) => { const d = S * .32; ctl.target.set((u - .5) * W, 0, (w - .5) * H); cam.position.set(ctl.target.x, d * .8, ctl.target.z + d * .7); ctl.update(); draw(); },
      project: (u, w) => { v.set((u - .5) * W, small ? .5 : U * .6, (w - .5) * H).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * box.clientWidth, (1 - v.y) / 2 * box.clientHeight]; }, near: () => cam.position.distanceTo(ctl.target) < S * .75 };
    return me.api;
  };
  return { start, stop };
})();
