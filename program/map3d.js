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
  const doldur = c => { const L = [c]; while (L[L.length - 1].width > 6 && L[L.length - 1].height > 6) { const a = L[L.length - 1], b = tuval(a.width / 2, a.height / 2); b.getContext('2d').drawImage(a, 0, 0, b.width, b.height); L.push(b); } for (let i = L.length - 2; i >= 0; i--) { const x = L[i].getContext('2d'); x.globalCompositeOperation = 'destination-over'; for (let j = 0; j < 4; j++) x.drawImage(L[i + 1], 0, 0, L[i].width, L[i].height); } return c; };
  const fotoYukle = async (F, max) => {
    const p = F.ph, k = Math.min(1, max / Math.max(p.w, p.h)), c = tuval(p.w * k, p.h * k), x = c.getContext('2d'), T = []; for (let i = 0; i * p.t < p.w; i++) for (let j = 0; j * p.t < p.h; j++) T.push([i, j]);
    await Promise.all(T.map(async ([i, j]) => { const im = await resim(`photo/${p.s}-${i}-${j}.webp`); x.drawImage(im, i * p.t * k, j * p.t * k, im.width * k + 1, im.height * k + 1); }));
    x.globalCompositeOperation = 'destination-out'; x.drawImage(await resim(`maps/${F.k}-m.webp`), 0, 0, c.width, c.height); return c;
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
    const home = () => { const f = Math.max(1, 1.25 / cam.aspect); ctl.target.set(0, 0, 0); cam.position.set(0, S * .72 * f, S * .72 * f); ctl.update(); draw(); };
    const size = () => { const r = box.getBoundingClientRect(); if (!r.width) return; ren.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); draw(); };
    ctl.addEventListener('change', () => { const t = ctl.target, a = Math.max(-W * .6, Math.min(W * .6, t.x)) - t.x, b = Math.max(-H * .6, Math.min(H * .6, t.z)) - t.z; if (a || b) { t.x += a; t.z += b; cam.position.x += a; cam.position.z += b; } draw(); }); me.ro = new ResizeObserver(size); me.ro.observe(box); size(); home();
    me.tex = await texture(text, base, W, H); if (me.dead) return null;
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
      const zc = tuval(c.width, c.height), x = zc.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
      const h = F.ph.H, k0 = F.ph.c, yer = (px, pz) => { const a = -(px + F.cx) / 500, b = (pz + F.cz) / 500, w = h[6] * a + h[7] * b + h[8]; return [((h[0] * a + h[1] * b + h[2]) / w * 1000 - k0[0]) / (k0[2] - k0[0]) * c.width, ((h[3] * a + h[4] * b + h[5]) / w * 1000 - k0[1]) / (k0[3] - k0[1]) * c.height]; };
      for (const s of sek) if (s.kind === 1) { const pts = s.sh.getPoints(3), t = s.b[0] / 10 + 1; for (let d = 0; d < t + 1.5; d += 1.5) { x.beginPath(); for (const v of pts) x.lineTo(...yer(v.x * k + ox, v.y * k + oz - Math.min(d, t))); x.closePath(); x.fill(); } }
      const tx = q => { const t = new THREE.CanvasTexture(doldur(q)); t.anisotropy = 8; (me.ek ??= []).push(t); return t; }; A = tx(c); Z = tx(zc); scene.background = new THREE.Color('#15191a');
    } catch (e) { A = Z = null; }
    const un = { foto: { value: A }, H1: { value: new THREE.Vector3() }, H2: { value: new THREE.Vector3() }, H3: { value: new THREE.Vector3() }, kes: { value: new THREE.Vector4() }, mer: { value: new THREE.Vector2() }, parla: { value: F && F.par || 1.5 } };
    if (A) { const h = F.ph.H, c = F.ph.c; un.H1.value.set(h[0], h[1], h[2]); un.H2.value.set(h[3], h[4], h[5]); un.H3.value.set(h[6], h[7], h[8]); un.kes.value.set(c[0], c[1], c[2] - c[0], c[3] - c[1]); un.mer.value.set(F.cx, F.cz); }
    const ORT = `uniform sampler2D foto; uniform vec3 H1, H2, H3; uniform vec4 kes; uniform vec2 mer; uniform float parla;
      vec4 al(vec2 p) { vec3 g = vec3(-(p.x + mer.x) / 500., (p.y + mer.y) / 500., 1.); vec2 q = vec2(dot(H1, g), dot(H2, g)) / dot(H3, g) * 1000.; q = (q - kes.xy) / kes.zw; vec2 e = min(q, 1. - q); return vec4(texture2D(foto, vec2(q.x, 1. - q.y)).rgb, smoothstep(0., .01, min(e.x, e.y))); }
      vec3 ac(vec3 c) { c = pow(c, vec3(.82)) * parla; return c / (1. + max(0., max(c.r, max(c.g, c.b)) - .75) * .6); }`;
    const zem = new THREE.ShaderMaterial({ uniforms: { ...un, foto: { value: Z }, cizim: { value: me.tex } }, vertexShader: 'varying vec2 vU, vP; void main() { vU = uv; vP = (modelMatrix * vec4(position, 1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: (A ? ORT : '') + 'uniform sampler2D cizim; varying vec2 vU, vP; void main() { vec3 c = texture2D(cizim, vU).rgb; ' + (A ? 'vec4 f = al(vP); c = mix(vec3(.082, .098, .102), ac(f.rgb), f.a);' : '') + ' gl_FragColor = vec4(c, 1.); }' });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), zem); pl.rotation.x = -Math.PI / 2; scene.add(pl);
    // Binalar: güneye bakan duvar ve çatı fotoğraftan, görünmeyen duvarlar binanın kendi renginden
    const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: un, vertexShader: 'attribute vec3 duvar, cati; attribute vec2 ek; varying vec3 vD, vC, vN, vP; varying vec2 vE; void main() { vD = duvar; vC = cati; vE = ek; vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: (A ? ORT : '') + `varying vec3 vD, vC, vN, vP; varying vec2 vE;
        void main() { vec3 n = normalize(vN); float ust = step(.5, abs(n.y)), gun = .72 + .28 * dot(n, normalize(vec3(-.55, 0., .83))); vec3 c = mix(vD * gun, vC, ust);
          if (vE.y > .5) { float s = dot(vP.xz, vec2(-n.z, n.x)), g = fwidth(s) + fwidth(vP.y), a = (1. - ust) * (1. - smoothstep(.5, 1.6, g)); vec2 q = vec2(fract(s / 3.2), fract(vP.y / 3.)); float p = step(.28, q.x) * step(q.x, .72) * step(.35, q.y) * step(q.y, .8); c = mix(c, c * .45 + vec3(.01, .02, .03), p * a * .8); }
          ${A ? 'if (vE.x > 0.) { vec4 f = al(vec2(vP.x, vP.z - vP.y * vE.x)); vec3 r = ac(f.rgb); c = mix(c, r, f.a * max(ust, .6 * smoothstep(.55, .9, n.z))); }' : ''}
          gl_FragColor = vec4(c, 1.); }` });
    const rk = new THREE.Color();
    for (const s of sek) {
      const b = veri ? s.b : null; if (A && s.kind === 2 && b && b[4]) continue;
      let h = s.h; if (A && b && s.kind === 1) h = b[1] / 10; if (A && !s.kind) h = 1.2;
      let g; try { g = new THREE.ExtrudeBufferGeometry(s.sh, { depth: h / k, bevelEnabled: false, curveSegments: 3 }); } catch (e) { continue; }
      g.rotateX(Math.PI / 2); g.scale(k, k, k); g.translate(ox, s.y + h, oz); g.computeVertexNormals();
      const n = g.attributes.position.count, D1 = new Float32Array(n * 3), D2 = new Float32Array(n * 3), E = new Float32Array(n * 2), don = s.y && !A ? 1 + s.y / U * .05 : 1;
      const rb = b && (s.kind || A); rk.set(rb ? '#' + b[2] : s.color); const d = [rk.r, rk.g, rk.b]; rk.set(rb ? '#' + b[3] : s.color); const c = [rk.r, rk.g, rk.b], or = A && b ? (s.kind === 1 ? b[0] / b[1] : s.kind === 2 && F.b.c > 1 ? 0 : F.b.c) : 0;
      for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { D1[i * 3 + j] = d[j] * .9 * don; D2[i * 3 + j] = c[j] * don; } E[i * 2] = or; E[i * 2 + 1] = s.kind && !small && !(A && s.kind === 2) ? 1 : 0; }
      g.setAttribute('duvar', new THREE.BufferAttribute(D1, 3)); g.setAttribute('cati', new THREE.BufferAttribute(D2, 3)); g.setAttribute('ek', new THREE.BufferAttribute(E, 2)); scene.add(new THREE.Mesh(g, bm));
    }
    draw();
    const v = new THREE.Vector3();
    me.api = { draw, home, zoom: f => yak(1 / f), turn: a => { cam.position.sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(ctl.target); ctl.update(); draw(); },
      project: (u, w) => { v.set((u - .5) * W, small ? .5 : U * .6, (w - .5) * H).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * box.clientWidth, (1 - v.y) / 2 * box.clientHeight]; }, near: () => cam.position.distanceTo(ctl.target) < S * .75 };
    return me.api;
  };
  return { start, stop };
})();
