// "The coordination model" — chapter 01’s scroll scene. Schematic, not the project's geometry or mix:
// one block per villa (about 600 on Ramhan Island), each shaped by its typology; the blocks sort into
// their 18 typologies, each coordinated on its own; then a week of clashes is found and resolved across them.

import * as THREE from '/vendor/three-0.170.0/three.module.min.js';
import { gsap, ScrollTrigger, reduced, lowPower, onTheme, cssVar, $, $$ } from './core.js';

const COLS = 30; const ROWS = 20; const GAP = 6.2; const N = COLS * ROWS;
const TYPES = 18; const CX = 4.7; const RZ = 6.6;   // the typology matrix: one row per type
const CLASHES = 24;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);
const span = (t, a, b) => clamp01((t - a) / (b - a));

export function initCoord(el) {
  if (!el) return;
  const steps = $$('.coord-step', el);
  const dots = $$('.coord-dots li', el);
  const counter = $('[data-coord="n"]', el);
  const openEl = $('[data-coord="open"]', el);
  let stepNow = -1;
  const setStep = (i) => {
    if (i === stepNow) return;
    stepNow = i;
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
  };
  setStep(0);
  if (reduced) { el.classList.add('is-static'); return; }

  let target = 0;
  const pin = ScrollTrigger.create({
    trigger: el, start: 'top top', end: () => `+=${innerHeight * 2.8}`, pin: true, anticipatePin: 1, refreshPriority: 2,
    onUpdate: (self) => { target = self.progress; },
  });

  let started = false;
  const boot = () => {
    if (started) return;
    started = true;
    try { build(); } catch (e) { el.classList.add('is-static'); pin.kill(); ScrollTrigger.refresh(); }
  };
  const near = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { near.disconnect(); boot(); } }, { rootMargin: '90% 0px 90% 0px' });
  near.observe(el);
  setTimeout(() => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 2 && r.bottom > -innerHeight) boot(); }, 2500);

  function build() {
    const canvas = $('.coord-canvas', el);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.2 : 1.6));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 3000);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d2d8, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(-120, 200, 90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 600 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
    scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShadowMaterial({ opacity: 0.14, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
    scene.add(ground);

    /* ---- the site: plot grid ---- */
    const W0 = COLS * GAP; const D0 = ROWS * GAP;
    const gl = [];
    for (let c = 0; c <= COLS; c++) gl.push(-W0 / 2 + c * GAP, 0, -D0 / 2, -W0 / 2 + c * GAP, 0, D0 / 2);
    for (let r = 0; r <= ROWS; r++) gl.push(-W0 / 2, 0, -D0 / 2 + r * GAP, W0 / 2, 0, -D0 / 2 + r * GAP);
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gl, 3));
    const gridMat = new THREE.LineBasicMaterial({ color: 0x051c2c, transparent: true, opacity: 0.14 });
    scene.add(new THREE.LineSegments(gridGeo, gridMat));

    /* ---- the typology matrix: a guide line under each row ---- */
    const PER = Math.ceil(N / TYPES);
    const MW = PER * CX; const MD = TYPES * RZ;
    const rowZ = (t) => -MD / 2 + (t + 0.5) * RZ;
    const rl = [];
    for (let t = 0; t < TYPES; t++) rl.push(-MW / 2 - 1.5, 0.02, rowZ(t) + 2.9, MW / 2 + 1.5, 0.02, rowZ(t) + 2.9);
    const rowGeo = new THREE.BufferGeometry();
    rowGeo.setAttribute('position', new THREE.Float32BufferAttribute(rl, 3));
    const rowMat = new THREE.LineBasicMaterial({ color: 0x051c2c, transparent: true, opacity: 0 });
    scene.add(new THREE.LineSegments(rowGeo, rowMat));

    /* ---- one block per villa; each typology has its own proportions ---- */
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const villaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const villas = new THREE.InstancedMesh(boxGeo, villaMat, N);
    villas.castShadow = true; villas.receiveShadow = true;
    villas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(villas);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const TYPE = Array.from({ length: TYPES }, () => ({ w: 2.5 + rnd() * 1.7, d: 2.5 + rnd() * 1.7, h: 2.2 + rnd() * 2.3 }));
    const tone = Array.from({ length: TYPES }, (_, t) => 0.14 + 0.62 * (((t * 7) % TYPES) / (TYPES - 1))); // neighbours differ
    // typologies are mixed across the island: a seeded shuffle deals one type to each plot
    const deal = Array.from({ length: N }, (_, i) => i % TYPES);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deal[i], deal[j]] = [deal[j], deal[i]]; }
    const count = new Array(TYPES).fill(0);
    const P = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = deal[r * COLS + c]; const k = count[t]++;
        P.push({ t, x: -W0 / 2 + (c + 0.5) * GAP, z: -D0 / 2 + (r + 0.5) * GAP, mx: -MW / 2 + (k + 0.5) * CX, mz: rowZ(t),
          key: c * 0.9 + r * 0.5 + rnd() * 5, jit: rnd() });
      }
    }
    [...P].sort((a, b) => a.key - b.key).forEach((b, i) => { b.s = 0.03 + (i / N) * 0.27; });
    P.forEach((b) => { b.m = 0.4 + (b.t / TYPES) * 0.13 + b.jit * 0.05; });   // the matrix fills type by type

    const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const v3 = new THREE.Vector3(); const s3 = new THREE.Vector3();
    const col = new THREE.Color(); const cBase = new THREE.Color(0xf2f3f1); const cAqua = new THREE.Color(0x00a9f4); const cInk = new THREE.Color(0x051c2c);
    const flash = new Float32Array(N);
    const setVillas = (p) => {
      let risen = 0;
      const typed = span(p, 0.4, 0.52);
      for (let i = 0; i < N; i++) {
        const b = P[i]; const T = TYPE[b.t];
        const k = out(span(p, b.s, b.s + 0.045));
        if (k >= 1) risen++;
        const m = io(span(p, b.m, b.m + 0.12));
        const lift = Math.sin(Math.PI * m) * 8;               // an arc, so the sort reads as movement
        m4.compose(v3.set(b.x + (b.mx - b.x) * m, lift, b.z + (b.mz - b.z) * m), q, s3.set(T.w, Math.max(0.001, T.h * k), T.d));
        villas.setMatrixAt(i, m4);
        const glow = k > 0 ? 1 - span(p, b.s + 0.045, b.s + 0.11) : 0;
        col.copy(cBase).lerp(cAqua, Math.max(glow * 0.9, tone[b.t] * typed));
        if (flash[i]) col.lerp(cAqua, flash[i]);
        villas.setColorAt(i, col);
      }
      villas.instanceMatrix.needsUpdate = true;
      if (villas.instanceColor) villas.instanceColor.needsUpdate = true;
      return risen;
    };

    /* ---- a week of clashes, spread across the typologies ---- */
    const picks = [];
    while (picks.length < CLASHES) { const i = Math.floor(rnd() * N); if (!picks.includes(i)) picks.push(i); }
    const markGeo = new THREE.OctahedronGeometry(1.5);
    const stemGeo = new THREE.BufferGeometry();
    stemGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(CLASHES * 6), 3));
    const stemMat = new THREE.LineBasicMaterial({ color: 0x051c2c, transparent: true, opacity: 0.6 });
    scene.add(new THREE.LineSegments(stemGeo, stemMat));
    const marks = picks.map((i, k) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0x051c2c });
      const mesh = new THREE.Mesh(markGeo, mat); mesh.visible = false; scene.add(mesh);
      return { i, mesh, mat, a: 0.72 + (0.1 * k) / CLASHES, r: 0.86 + (0.09 * ((k * 7) % CLASHES)) / CLASHES };
    });

    /* ---- labels: one per typology row ---- */
    const layer = $('.coord-callouts', el);
    const rows = Array.from({ length: TYPES }, (_, t) => {
      const d = document.createElement('div');
      d.className = `coord-row mono${t % 3 === 0 || t === TYPES - 1 ? ' is-key' : ''}`;
      d.textContent = `type ${String(t + 1).padStart(2, '0')}`;
      layer.appendChild(d);
      return { d, v: new THREE.Vector3(MW / 2 + 3, 0, rowZ(t)) };
    });

    /* ---- theme ---- */
    let dirty = true;
    const applyTheme = () => {
      const dark = document.documentElement.dataset.theme === 'model';
      const ink = new THREE.Color(cssVar('--ink')); const aq = new THREE.Color(cssVar('--aqua'));
      cBase.set(dark ? 0xc4d2db : 0xf2f3f1); cAqua.copy(aq); cInk.copy(ink);
      gridMat.color.copy(ink); rowMat.color.copy(ink); stemMat.color.copy(ink);
      gridMat.opacity = dark ? 0.2 : 0.14;
      ground.material.opacity = dark ? 0.42 : 0.14;
      dirty = true;
    };
    onTheme(applyTheme);

    /* ---- camera ---- */
    let W = 1; let H = 1; let far = 1; let portrait = false;
    const resize = () => {
      const r = el.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      portrait = camera.aspect < 0.9;
      far = camera.aspect < 0.8 ? 1.9 : camera.aspect < 1.3 ? 1.35 : 1;
      dirty = true;
    };
    addEventListener('resize', resize);
    const pA = new THREE.Vector3(); const pM = new THREE.Vector3(); const pK = new THREE.Vector3();
    const lA = new THREE.Vector3(0, 0, 0); const lM = new THREE.Vector3(14, 0, 4); const lK = new THREE.Vector3(12, 0, 0);
    const pos = new THREE.Vector3(); const look = new THREE.Vector3(); const tmp = new THREE.Vector3();

    const place = (d, v, on) => {
      d.classList.toggle('is-on', on);
      if (!on) return;
      tmp.copy(v).project(camera);
      d.style.transform = `translate(${((tmp.x + 1) / 2) * W}px, ${((1 - tmp.y) / 2) * H}px)`;
    };

    /* ---- frame ---- */
    let cur = 0; let visible = false;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; dirty = true; }).observe(el);
    const frame = () => {
      if (!visible) return;
      const d = target - cur;
      if (Math.abs(d) < 0.00004 && !dirty) return;
      cur += d * (1 - Math.pow(1 - 0.1, gsap.ticker.deltaRatio(60)));
      dirty = false;
      const p = cur;
      const orbit = span(p, 0, 0.36);
      const toMatrix = io(span(p, 0.38, 0.62));
      const push = io(span(p, 0.7, 0.92));

      // clashes first, so the villas they sit on can flash as they resolve
      let open = 0;
      const sp = stemGeo.attributes.position;
      marks.forEach((mk, k) => {
        const b = P[mk.i]; const T = TYPE[b.t];
        const app = out(span(p, mk.a, mk.a + 0.03)); const res = io(span(p, mk.r, mk.r + 0.035));
        const s = app * (1 - res);
        if (app > 0.5 && res < 0.5) open++;
        const top = T.h + 0.2; const y = T.h + 4.2;
        mk.mesh.visible = s > 0.01;
        mk.mesh.position.set(b.mx, y, b.mz);
        mk.mesh.scale.setScalar(Math.max(0.001, s));
        mk.mesh.rotation.y = p * 14 + k;
        mk.mat.color.copy(cInk).lerp(cAqua, res);
        sp.setXYZ(k * 2, b.mx, top, b.mz); sp.setXYZ(k * 2 + 1, b.mx, top + (y - 1.4 - top) * s, b.mz);
        flash[mk.i] = res > 0 && res < 1 ? Math.sin(Math.PI * res) * 0.85 : 0;
      });
      sp.needsUpdate = true;
      if (openEl) openEl.textContent = String(open);

      const risen = setVillas(p);
      if (counter) counter.textContent = String(Math.min(600, Math.round((risen / N) * 600)));
      setStep(p < 0.4 ? 0 : p < 0.72 ? 1 : 2);
      gridMat.opacity = (document.documentElement.dataset.theme === 'model' ? 0.2 : 0.14) * (1 - 0.85 * span(p, 0.42, 0.62));
      rowMat.opacity = 0.22 * span(p, 0.55, 0.68);

      // poses: A orbiting high over the island, M facing the typology rows, K closer in for the clashes
      const th = -0.95 + 0.45 * orbit;
      pA.set(Math.sin(th) * 255 * far, 140 * far, Math.cos(th) * 255 * far);
      pM.set(70 * far, 235 * far, 255 * far);
      pK.set(58 * far, 200 * far, 218 * far);
      pos.copy(pA).lerp(pM, toMatrix).lerp(pK, push);
      look.copy(lA).lerp(lM, toMatrix).lerp(lK, push);
      camera.position.copy(pos); camera.lookAt(look);
      // keep the model clear of the copy: shift right on desktop, up on phones
      camera.setViewOffset(W, H, portrait ? 0 : -W * 0.14, portrait ? H * 0.14 : H * 0.03, W, H);
      camera.updateProjectionMatrix();

      const labelled = p > 0.6;
      rows.forEach((rw) => place(rw.d, rw.v, labelled));

      renderer.render(scene, camera);
    };

    resize();
    applyTheme();
    gsap.ticker.add(frame);
  }
}
