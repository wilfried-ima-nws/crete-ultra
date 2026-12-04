// Crête Ultra — atelier 3D et terrain 3D (three.js)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
if (!hasGL) { document.documentElement.classList.add('no3d'); throw new Error('WebGL indisponible'); }
document.documentElement.classList.add('has3d'); document.documentElement.classList.remove('no3d');

/* ---------- shared helpers ---------- */
function makeRenderer(box) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.AgXToneMapping;
  r.toneMappingExposure = 1.05;
  r.outputColorSpace = THREE.SRGBColorSpace;
  box.prepend(r.domElement);
  r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y';
  return r;
}
function visibleLoop(el, frame) {
  let on = false, raf = 0;
  const loop = t => { frame(t); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => {
    const v = es[0].isIntersecting;
    if (v && !on) { on = true; raf = requestAnimationFrame(loop); }
    if (!v && on) { on = false; cancelAnimationFrame(raf); }
  }, { rootMargin: '120px' }).observe(el);
}

/* ================= ATELIER 3D ================= */
const stage = document.getElementById('stage3d');
if (stage) {
  const renderer = makeRenderer(stage);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(9.5, 8, 11.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false; controls.minDistance = 6; controls.maxDistance = 34;
  controls.target.set(0, -0.4, 0);
  controls.autoRotate = !still; controls.autoRotateSpeed = 0.6;
  controls.addEventListener('start', () => { controls.autoRotate = false; camGoal = null; });

  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-6, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.6); rim.position.set(7, 3, -8); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  // materials
  const M = {
    ti: new THREE.MeshStandardMaterial({ color: 0xb9b8b2, metalness: 1, roughness: 0.34 }),
    tiDark: new THREE.MeshStandardMaterial({ color: 0x8d8c87, metalness: 1, roughness: 0.42, flatShading: true }),
    orange: new THREE.MeshStandardMaterial({ color: 0xff5b14, metalness: 0.2, roughness: 0.38, flatShading: true }),
    back: new THREE.MeshStandardMaterial({ color: 0x141517, metalness: 0.1, roughness: 0.55 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.05, clearcoat: 1 }),
    led: new THREE.MeshStandardMaterial({ color: 0x1c6b2c, emissive: 0x39ff6a, emissiveIntensity: 2.2 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x0f4a2a, roughness: 0.5 }),
    chip: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.35, metalness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc56b, metalness: 1, roughness: 0.25 }),
    batt: new THREE.MeshStandardMaterial({ color: 0x24272c, metalness: 0.6, roughness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xcfe2ff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.77, depthWrite: false }),
  };

  // screen texture
  const sc = document.createElement('canvas'); sc.width = sc.height = 512;
  const sx = sc.getContext('2d');
  const screenTex = new THREE.CanvasTexture(sc); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 4;
  let night = false;
  function drawScreen(t) {
    const g = sx, c = 256;
    g.fillStyle = '#070a0b'; g.fillRect(0, 0, 512, 512);
    g.save(); g.translate(c, c);
    for (let k = 0; k < 10; k++) { g.beginPath(); g.ellipse(10 + k * 3, -6 - k * 2, 40 + k * 20, 30 + k * 16, -0.3 + k * 0.05, 0, Math.PI * 2); g.strokeStyle = night ? 'rgba(170,30,20,.35)' : 'rgba(40,120,80,.45)'; g.lineWidth = 2; g.stroke(); }
    g.restore();
    const route = [[120, 360], [170, 300], [210, 315], [250, 255], [300, 210], [350, 190], [395, 140]];
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); route.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = night ? '#ff3b2a' : '#ff6a1f'; g.lineWidth = 10; g.stroke();
    const p = still ? 0.45 : (t / 6000) % 1, n = Math.floor(p * (route.length - 1)), f = p * (route.length - 1) - n;
    const a = route[n], b = route[Math.min(n + 1, route.length - 1)];
    const px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f;
    g.beginPath(); g.arc(px, py, 14, 0, Math.PI * 2); g.fillStyle = night ? '#ffb3a8' : '#f2f1ec'; g.fill();
    g.beginPath(); g.arc(c, c, 210, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.72); g.strokeStyle = night ? '#b4261b' : '#b9e64a'; g.lineWidth = 12; g.stroke();
    g.beginPath(); g.arc(c, c, 210, -Math.PI / 2 + Math.PI * 2 * 0.72, Math.PI * 1.5); g.strokeStyle = 'rgba(255,255,255,.08)'; g.stroke();
    g.beginPath(); g.moveTo(150, 430);
    for (let i = 0; i <= 40; i++) { g.lineTo(150 + i * 5.3, 430 - 22 * Math.sin(i / 5) - i * 0.9); }
    g.strokeStyle = night ? '#e0503f' : '#5fd4e8'; g.lineWidth = 5; g.stroke();
    screenTex.needsUpdate = true;
  }
  drawScreen(0);
  M.screen = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });

  // strap texture (woven)
  const stc = document.createElement('canvas'); stc.width = 128; stc.height = 128;
  const sg = stc.getContext('2d');
  const strapTex = new THREE.CanvasTexture(stc); strapTex.wrapS = strapTex.wrapT = THREE.RepeatWrapping; strapTex.repeat.set(6, 1); strapTex.colorSpace = THREE.SRGBColorSpace;
  M.strap = new THREE.MeshStandardMaterial({ map: strapTex, roughness: 0.95, metalness: 0 });
  function paintStrap(hex) {
    sg.fillStyle = hex; sg.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) { sg.fillStyle = 'rgba(0,0,0,.13)'; sg.fillRect(0, y, 128, 3); }
    for (let x = 0; x < 128; x += 8) { sg.fillStyle = 'rgba(255,255,255,.07)'; sg.fillRect(x, 0, 3, 128); }
    strapTex.needsUpdate = true;
  }
  paintStrap('#d8d3c6');

  // ---------- geometry ----------
  const watch = new THREE.Group(); scene.add(watch);
  const layer = name => { const g = new THREE.Group(); g.name = name; g.userData.base = 0; watch.add(g); return g; };
  const L = { glass: layer('glass'), bezel: layer('bezel'), screen: layer('screen'), case: layer('case'), pcb: layer('pcb'), batt: layer('batt'), back: layer('back'), strap: layer('strap') };
  const EXPL = { glass: 2.5, bezel: 1.8, screen: 1.15, case: 0, pcb: -1.05, batt: -1.8, back: -2.7, strap: -3.7 };
  const add = (g, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); g.add(m); return m; };
  const lathe = (pts, seg = 128) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

  // case ring
  const caseMesh = add(L.case, lathe([[1.95, -0.55], [2.25, -0.55], [2.36, -0.42], [2.4, -0.1], [2.4, 0.3], [2.34, 0.5], [2.2, 0.58], [1.95, 0.58], [1.95, -0.55]]), M.ti);
  // lugs
  for (const sz of [1, -1]) for (const sxs of [1, -1]) {
    add(L.case, new THREE.BoxGeometry(0.48, 0.5, 1.0), M.ti, [sxs * 0.98, 0.02, sz * 2.45], [sz * -0.18, 0, 0]);
  }
  // pushers (knurled look via flat-shaded many-sided cylinders)
  const pusherGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.46, 28);
  const pushers = [];
  [[2.55, 0.95, true], [2.55, -0.95, false], [-2.55, 0.95, false], [-2.55, -0.95, false]].forEach(([x, z, isOr]) => {
    const m = add(L.case, pusherGeo, isOr ? M.orange : M.tiDark, [x, 0.05, z], [0, 0, Math.PI / 2]);
    m.userData.orange = isOr; pushers.push(m);
    add(L.case, new THREE.CylinderGeometry(0.2, 0.2, 0.3, 20), M.tiDark, [x * 0.95, 0.05, z], [0, 0, Math.PI / 2]);
  });

  // bezel with teeth
  add(L.bezel, lathe([[1.9, 0.56], [2.42, 0.56], [2.46, 0.7], [2.36, 0.86], [1.98, 0.86], [1.9, 0.56]]), M.ti);
  const tooth = new THREE.BoxGeometry(0.09, 0.22, 0.11);
  const teeth = new THREE.InstancedMesh(tooth, M.ti, 60);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; dm.position.set(Math.cos(a) * 2.44, 0.71, Math.sin(a) * 2.44); dm.rotation.set(0, -a, 0); dm.updateMatrix(); teeth.setMatrixAt(i, dm.matrix); }
  L.bezel.add(teeth);

  // screen + glass
  add(L.screen, new THREE.CircleGeometry(1.86, 96), M.screen, [0, 0.78, 0], [-Math.PI / 2, 0, -Math.PI / 2]);
  add(L.screen, new THREE.CylinderGeometry(1.9, 1.9, 0.06, 96), M.back, [0, 0.74, 0]);
  add(L.glass, new THREE.CylinderGeometry(1.93, 1.93, 0.09, 96), M.glass, [0, 0.9, 0]);

  // pcb + chips
  add(L.pcb, new THREE.CylinderGeometry(1.85, 1.85, 0.07, 64), M.pcb, [0, 0.36, 0]);
  [[0, 0, 0.9, 0.9], [1.0, 0.4, 0.45, 0.35], [-0.9, 0.6, 0.5, 0.4], [-0.6, -0.9, 0.6, 0.3], [0.8, -0.8, 0.35, 0.35]].forEach(([x, z, w, d]) => add(L.pcb, new THREE.BoxGeometry(w, 0.12, d), M.chip, [x, 0.46, z]));
  add(L.pcb, new THREE.CylinderGeometry(0.22, 0.22, 0.1, 24), M.gold, [0.2, 0.44, 1.3]);
  // battery
  add(L.batt, new THREE.CylinderGeometry(1.6, 1.6, 0.4, 64), M.batt, [0, 0.0, 0]);
  add(L.batt, new THREE.BoxGeometry(0.5, 0.05, 0.25), M.gold, [0, 0.22, 1.2]);
  // caseback
  add(L.back, new THREE.CylinderGeometry(2.25, 2.25, 0.28, 96), M.back, [0, -0.66, 0]);
  add(L.back, new THREE.CylinderGeometry(1.0, 1.05, 0.2, 64), M.back, [0, -0.88, 0]);
  add(L.back, new THREE.CylinderGeometry(0.55, 0.55, 0.04, 48), M.lens, [0, -0.99, 0]);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; add(L.back, new THREE.SphereGeometry(0.1, 16, 8), M.led, [Math.cos(a) * 0.75, -0.98, Math.sin(a) * 0.75]); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(L.back, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16), M.ti, [Math.cos(a) * 1.85, -0.81, Math.sin(a) * 1.85]); }

  // straps (rectangle extruded along a curve)
  const strapShape = new THREE.Shape(); strapShape.moveTo(-0.07, -0.95); strapShape.lineTo(0.07, -0.95); strapShape.lineTo(0.07, 0.95); strapShape.lineTo(-0.07, 0.95); strapShape.closePath();
  const strapPath = s => new THREE.CatmullRomCurve3([[0, 0.12, 2.75], [0, 0.0, 3.6], [0, -0.45, 4.5], [0, -1.35, 5.2], [0, -2.55, 5.45], [0, -3.6, 5.2]].map(([x, y, z]) => new THREE.Vector3(x, y, z * s)));
  const straps = [1, -1].map(s => add(L.strap, new THREE.ExtrudeGeometry(strapShape, { steps: 80, extrudePath: strapPath(s), bevelEnabled: false }), M.strap));
  for (const s of [1, -1]) add(L.strap, new THREE.CylinderGeometry(0.11, 0.11, 2.0, 16), M.ti, [0, 0.12, 2.72 * s], [0, 0, Math.PI / 2]);
  // buckle frame
  const buckle = new THREE.Group(); L.strap.add(buckle); buckle.position.set(0, -2.55, -5.5); buckle.rotation.x = -0.25;
  [[2.25, 0.12, 0.14, 0, 0.45], [2.25, 0.12, 0.14, 0, -0.45], [0.14, 0.12, 1.0, 1.06, 0], [0.14, 0.12, 1.0, -1.06, 0]].forEach(([w, h, d, x, z]) => add(buckle, new THREE.BoxGeometry(w, d, h), M.ti, [x, z, 0.05]));

  // contact shadow
  const shc = document.createElement('canvas'); shc.width = shc.height = 128; const shg = shc.getContext('2d');
  const grd = shg.createRadialGradient(64, 64, 4, 64, 64, 62); grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); shg.fillStyle = grd; shg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -4.2; scene.add(shadow);

  watch.rotation.y = 0.35;

  // ---------- blueprint mode ----------
  const blue = new THREE.MeshBasicMaterial({ color: 0x8cc2ff, wireframe: true, transparent: true, opacity: 0.55 });
  const grid = new THREE.GridHelper(30, 30, 0x2c6db3, 0x1b4778); grid.position.y = -4.2; grid.visible = false; scene.add(grid);
  let blueprint = false;
  function setBlueprint(on) {
    blueprint = on;
    watch.traverse(o => { if (o.isMesh) { if (on) { o.userData.mat = o.material; o.material = blue; } else if (o.userData.mat) { o.material = o.userData.mat; } } });
    grid.visible = on; shadow.visible = !on;
    stage.classList.toggle('blue', on);
  }

  // ---------- explode ----------
  let explode = 0, explodeGoal = 0;
  const applyExplode = e => { for (const k in L) L[k].position.y = EXPL[k] * e; };

  // ---------- hotspots ----------
  const HS = [
    { k: 'glass', p: [0.9, 0.95, 0.9], t: 'Verre saphir', d: 'Plat, à fleur de lunette : il ne se raye ni sur la roche ni dans le sable.' },
    { k: 'bezel', p: [-1.7, 0.86, 1.7], t: 'Lunette crantée', d: 'Plus haute que le verre, c’est elle qui encaisse les coups.' },
    { k: 'case', p: [2.75, 0.05, 0.95], t: 'Bouton orange', d: 'Strié pour être trouvé à l’aveugle. Une pression : retour au départ.' },
    { k: 'pcb', p: [1.3, 0.5, -0.9], t: 'Carte GPS bi-fréquence', d: 'Une position qui tient sous les arbres et au fond des gorges.' },
    { k: 'batt', p: [-1.2, 0.2, -1.0], t: 'Batterie', d: 'Jusqu’à 90 heures de GPS en continu, 150 en mode économie.' },
    { k: 'back', p: [0.75, -1.0, 0.75], t: 'Capteurs', d: 'Cardio optique, baromètre, boussole et thermomètre.' },
    { k: 'strap', p: [0.0, -1.35, 5.3], t: 'Nylon tissé', d: 'Il sèche en quelques minutes et ne frotte pas après vingt heures.' },
  ];
  const hsWrap = document.getElementById('hs3d');
  const card = document.getElementById('hcard3d');
  HS.forEach((h, i) => {
    h.anchor = new THREE.Object3D(); h.anchor.position.set(...h.p); L[h.k].add(h.anchor);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hs3'; b.textContent = i + 1; b.setAttribute('aria-label', h.t);
    b.addEventListener('click', () => pick(i)); hsWrap.appendChild(b); h.el = b;
  });
  let picked = -1;
  function pick(i) {
    picked = i; const h = HS[i];
    HS.forEach((x, j) => x.el.setAttribute('aria-pressed', i === j));
    card.querySelector('.mono').textContent = `0${i + 1} / 0${HS.length}`;
    card.querySelector('h3').textContent = h.t; card.querySelector('p').textContent = h.d;
    card.hidden = false;
    if (['pcb', 'batt'].includes(h.k) && explodeGoal < 0.6) setExplode(1);
    const wp = new THREE.Vector3(); h.anchor.getWorldPosition(wp);
    const dir = wp.clone().setY(wp.y * 0.6).normalize();
    if (dir.lengthSq() < 0.01) dir.set(1, 0.5, 1).normalize();
    goTo(wp.clone().add(dir.multiplyScalar(9)).add(new THREE.Vector3(0, 2.5, 0)), wp.clone().multiplyScalar(0.5));
    controls.autoRotate = false;
  }
  const tmp = new THREE.Vector3(), ctr = new THREE.Vector3(), toCam = new THREE.Vector3(), outv = new THREE.Vector3();
  function placeHotspots() {
    const w = stage.clientWidth, h = stage.clientHeight;
    HS.forEach(hh => {
      hh.anchor.getWorldPosition(tmp);
      L[hh.k].getWorldPosition(ctr); ctr.y = tmp.y;
      outv.copy(tmp).sub(ctr); const ol = outv.length();
      toCam.copy(camera.position).sub(tmp).normalize();
      const facing = ol < 0.3 ? (tmp.y > 0.5 ? toCam.y > -0.2 : toCam.y < 0.2) : outv.divideScalar(ol).dot(toCam) > -0.25;
      tmp.project(camera);
      const vis = tmp.z < 1 && (facing || explode > 0.5) && !blueprint;
      hh.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w - 22}px,${(-tmp.y * 0.5 + 0.5) * h - 22}px)`;
      hh.el.style.opacity = vis ? 1 : 0; hh.el.style.pointerEvents = vis ? 'auto' : 'none'; hh.el.tabIndex = vis ? 0 : -1;
    });
  }

  // ---------- camera tween ----------
  let camGoal = null, tgtGoal = null;
  let fitK = 1;
  function goTo(pos, target = new THREE.Vector3(), fit = true) { camGoal = fit ? pos.clone().sub(target).multiplyScalar(fitK).add(target) : pos.clone(); tgtGoal = target.clone(); }
  const VIEWS = {
    trois: [new THREE.Vector3(9.5, 8, 11.5), new THREE.Vector3(0, -0.4, 0)],
    face: [new THREE.Vector3(0.01, 13, 1.2), new THREE.Vector3(0, 0, 0)],
    profil: [new THREE.Vector3(12, 0.6, 0.01), new THREE.Vector3(0, 0, 0)],
    dos: [new THREE.Vector3(0.01, -12, 2.5), new THREE.Vector3(0, -0.5, 0)],
    eclate: [new THREE.Vector3(15, 4.5, 15), new THREE.Vector3(0, -0.8, 0)],
  };
  function setExplode(v) { explodeGoal = v; const r = document.getElementById('xpl'); if (r) r.value = v; }

  // ---------- UI wiring ----------
  document.getElementById('views3d').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const v = VIEWS[b.dataset.v]; goTo(v[0], v[1]); controls.autoRotate = false;
    setExplode(b.dataset.v === 'eclate' ? 1 : 0);
    for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b);
  });
  document.getElementById('xpl').addEventListener('input', e => { explodeGoal = +e.target.value; controls.autoRotate = false; });
  const bp = document.getElementById('bp3d');
  bp.addEventListener('click', () => { const on = bp.getAttribute('aria-pressed') !== 'true'; bp.setAttribute('aria-pressed', on); setBlueprint(on); });
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', 'Montre en 3D : glisse pour la faire tourner, B pour la vue plan');
  renderer.domElement.addEventListener('keydown', e => { if (e.key === 'b' || e.key === 'B') bp.click(); });
  card.querySelector('.x').addEventListener('click', () => { card.hidden = true; HS.forEach(x => x.el.setAttribute('aria-pressed', false)); picked = -1; });

  // configurator colours
  window.addEventListener('crete:cfg', e => {
    const c = e.detail;
    M.ti.color.set(c.case); M.tiDark.color.set(c.bezel); M.ti.needsUpdate = true;
    paintStrap(c.strap);
    pushers.forEach(p => { if (p.userData.orange) p.material = c.btnOrange ? M.orange : M.tiDark; });
  });
  if (window.__creteCfg) window.dispatchEvent(new CustomEvent('crete:cfg', { detail: window.__creteCfg }));
  new MutationObserver(() => { night = document.documentElement.classList.contains('night'); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------- resize & loop ----------
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const k = Math.max(1, 1.3 / camera.aspect); if (Math.abs(k - fitK) > 0.01) { camera.position.sub(controls.target).multiplyScalar(k / fitK).add(controls.target); fitK = k; } }
  new ResizeObserver(resize).observe(stage); resize();
  let lastScr = 0;
  visibleLoop(stage, t => {
    explode += (explodeGoal - explode) * (still ? 1 : 0.08); applyExplode(explode);
    if (camGoal) { camera.position.lerp(camGoal, still ? 1 : 0.07); controls.target.lerp(tgtGoal, still ? 1 : 0.07); if (camera.position.distanceTo(camGoal) < 0.02) camGoal = null; }
    if (t - lastScr > 90) { drawScreen(t); lastScr = t; }
    controls.update(); renderer.render(scene, camera); placeHotspots();
  });
  stage.classList.add('ready');
}

/* ================= TERRAIN 3D ================= */
const tbox = document.getElementById('terrain3d');
if (tbox) {
  const renderer = makeRenderer(tbox);
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x15171a, 34, 70);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const S = 40, N = 180;
  const hgt = (x, z) => {
    const r = 3.2 * Math.sin(x * 0.18 + 1.2) * Math.cos(z * 0.16) + 1.8 * Math.sin(x * 0.41 + z * 0.23) + 0.9 * Math.sin(x * 0.9 - z * 0.7) + 0.5 * Math.cos(z * 1.1 + x * 0.3);
    return 0.55 * (r + 2.2 * Math.exp(-((z - 2) ** 2) / 60) * Math.sin(x * 0.25));
  };
  const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = hgt(pos.getX(i), pos.getZ(i)); pos.setY(i, y);
    const k = (y + 3.3) / 6.6;
    if (k < 0.5) c.set(0x26331f).lerp(new THREE.Color(0x45543a), k / 0.5); else if (k < 0.8) c.set(0x55554d).lerp(new THREE.Color(0x6e6c63), (k - 0.5) / 0.3); else c.set(0x7f7d76).lerp(new THREE.Color(0xb9b7b0), (k - 0.8) / 0.2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })));
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.035 })); scene.add(wire);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.4); sun.position.set(-14, 18, 8); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbcd4ff, 0x20160e, 0.6));
  // route
  const rp = []; for (let i = 0; i <= 60; i++) { const x = -17 + i * 34 / 60; const z = 6 * Math.sin(i / 60 * Math.PI * 2.3) + 2 * Math.sin(i / 7); rp.push(new THREE.Vector3(x, hgt(x, z) + 0.12, z)); }
  const curve = new THREE.CatmullRomCurve3(rp);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.13, 6), new THREE.MeshBasicMaterial({ color: 0xd8d6cf })));
  const done = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.2, 6), new THREE.MeshBasicMaterial({ color: 0xff5b14 })); scene.add(done);
  done.geometry.setDrawRange(0, 0);
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 12), new THREE.MeshBasicMaterial({ color: 0xff5b14 })); scene.add(marker);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), new THREE.MeshBasicMaterial({ color: 0xeeece6 })); scene.add(pin);
  let prog = 0, ang = 0.6;
  window.addEventListener('crete:sim', e => { prog = Math.max(0, Math.min(1, e.detail)); });
  function resize() { const w = tbox.clientWidth, h = tbox.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(tbox); resize();
  const idx = done.geometry.index ? done.geometry.index.count : done.geometry.attributes.position.count;
  visibleLoop(tbox, () => {
    const p = curve.getPointAt(Math.min(prog, 0.999)); marker.position.copy(p); pin.position.set(p.x, p.y + 1.1, p.z);
    done.geometry.setDrawRange(0, Math.floor(idx * prog / 6) * 6);
    if (!still) ang += 0.0012;
    const r = 25; camera.position.set(p.x * 0.35 + Math.cos(ang) * r, 21, p.z * 0.35 + Math.sin(ang) * r);
    camera.lookAt(p.x * 0.5, -1, p.z * 0.5);
    renderer.render(scene, camera);
  });
  tbox.classList.add('ready');
}
