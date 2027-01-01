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
  const stop = () => { if (!cur) return; cur.dead = true; cur.ab && cur.ab.abort(); cur.ro.disconnect(); cur.ctl.dispose(); cur.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); cur.tex && cur.tex.dispose(); cur.ren.dispose(); cur.ren.forceContextLoss(); cur.ren.domElement.remove(); cur = null; };
  // box: kapsayıcı, W/H: metre cinsinden harita, floors: [[id, kat no]]
  const start = async (box, text, base, floors, W, H, onDraw) => {
    await load(); stop(); if (!box.isConnected) return null;
    const ren = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 1, 12000), S = Math.max(W, H);
    ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; box.prepend(ren.domElement);
    scene.background = new THREE.Color('#2f4148'); scene.add(new THREE.HemisphereLight('#ffffff', '#5b7286', .85)); const sun = new THREE.DirectionalLight('#fff3dc', .6); sun.position.set(-S, S * 1.4, S * .6); scene.add(sun);
    const ctl = new THREE.OrbitControls(cam, box); ctl.enableZoom = true; ctl.enableKeys = false; ctl.maxPolarAngle = 1.45; ctl.minDistance = S * .06; ctl.maxDistance = S * 2.2; ctl.screenSpacePanning = false; ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    const me = cur = { ren, scene, cam, ctl, dead: false };
    // Sürükleme haritanın her yerinden, ikonların üstünden de başlar; sürükleyince ikon açılmaz
    const UI = '.mc,.info,select,.mcx', ab = new AbortController(), on = (t, f, c) => box.addEventListener(t, f, { capture: !!c, signal: ab.signal, passive: false }); let p0 = null, sur = false; me.ab = ab;
    on('pointerdown', e => { p0 = e.target.closest(UI) ? null : [e.clientX, e.clientY]; sur = false; if (!p0) { ctl.enabled = false; setTimeout(() => { ctl.enabled = true; }); } }, 1);
    addEventListener('pointermove', e => { if (p0 && !sur && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 5) { sur = true; box.classList.add('sr'); } }, { signal: ab.signal, capture: true });
    addEventListener('pointerup', () => { p0 = null; box.classList.remove('sr'); }, { signal: ab.signal, capture: true });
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
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: me.tex })); pl.rotation.x = -Math.PI / 2; scene.add(pl);
    const small = S < 200, U = small ? 3 : 5, mats = {}, vb = svgOf(text, () => {}).getAttribute('viewBox').split(/[ ,]+/).map(Number), k = Math.min(W / vb[2], H / vb[3]), ox = -vb[2] * k / 2, oz = -vb[3] * k / 2;
    const mat = c => mats[c] ??= new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
    const raise = (gid, test, y, h, color) => {
      let n = 0; const el = svgOf(text, r => { for (const g of [...r.children]) if (g.tagName === 'g') { if (g.id !== gid) { g.remove(); continue; } g.removeAttribute('style'); for (const c of [...g.children]) if (!(c.tagName === 'g' && test.test(c.id))) c.remove(); n += g.children.length; } });
      if (!n) return;
      const paths = new THREE.SVGLoader().parse(new XMLSerializer().serializeToString(el)).paths;
      for (const p of paths) { const st = p.userData.style || {}; if (st.fill === 'none' || !p.subPaths.length) continue; for (const sh of p.toShapes(true)) { let g; try { g = new THREE.ExtrudeBufferGeometry(sh, { depth: h / k, bevelEnabled: false, curveSegments: 3 }); } catch (e) { continue; } g.rotateX(Math.PI / 2); g.scale(k, k, k); g.translate(ox, y + h, oz); scene.add(new THREE.Mesh(g, mat(color))); } }
    };
    raise(base, UP, 0, U, small ? '#7f7b73' : '#8b867b'); raise(base, ROCK, 0, U * .7, '#8a8270');
    const tint = ['#9a9488', '#a8a295', '#b6b0a3', '#c4beb1']; for (const [id, n] of floors) raise(id, FLOOR, (n - 1) * U, U, tint[Math.min(3, n - 2)]);
    draw();
    const v = new THREE.Vector3();
    me.api = { draw, home, zoom: f => yak(1 / f), turn: a => { cam.position.sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(ctl.target); ctl.update(); draw(); },
      project: (u, w) => { v.set((u - .5) * W, small ? .5 : U * .6, (w - .5) * H).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * box.clientWidth, (1 - v.y) / 2 * box.clientHeight]; }, near: () => cam.position.distanceTo(ctl.target) < S * .75 };
    return me.api;
  };
  return { start, stop };
})();
