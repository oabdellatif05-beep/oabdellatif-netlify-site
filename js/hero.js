// Hero: design → coordination → delivery.
// An abstract hairline massing of 4438 Steeles Avenue, per the 2024 planning application: towers of
// 53 and 41 storeys on a shared 8-storey podium, and a 28-storey rental building on a 2-storey podium
// across a new road. It draws itself, builds up as a white model, the camera drops between the two
// tallest towers, and a section line wipes to the project render. Footprints are schematic.

import * as THREE from '/vendor/three-0.170.0/three.module.min.js';
import { RoomEnvironment } from '/vendor/three-0.170.0/addons/environments/RoomEnvironment.js';
import { gsap, ScrollTrigger, reduced, finePointer, lowPower, onTheme, cssVar, setHeadSolid, $, $$ } from './core.js';

const FH = 3.2;                       // typical storey (abstract)
const PODS = [
  { x0: -40, x1: 32, z0: -32, z1: 32, floors: 8, fh: 3.6, label: '8-storey shared podium' },
  { x0: 50, x1: 84, z0: -20, z1: 20, floors: 2, fh: 4.5, label: '' },
].map((p) => ({ ...p, h: p.floors * p.fh }));
const POD = PODS[0];
const PH = POD.h;                     // shared podium height (camera stands on it)
const TOWERS = [
  { n: 53, pod: 0, cx: 0, cz: -15, w: 30, d: 16, label: '53 storeys' },
  { n: 41, pod: 0, cx: 0, cz: 15, w: 30, d: 16, label: '41 storeys' },
  { n: 28, pod: 1, cx: 67, cz: 0, w: 18, d: 28, label: '28 storeys · rental' },
].map((t) => {
  const P = PODS[t.pod]; const above = t.n - P.floors;
  return { ...t, base: P.h, above, h: above * FH, top: P.h + above * FH };
});
const HMAX = Math.max(...TOWERS.map((t) => t.top));

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (t, a, b) => clamp01((t - a) / (b - a));

export function initHero(hero, ready = Promise.resolve()) {
  if (!hero) return;
  const words = $$('.hero-title .w', hero);
  const stages = $$('.stages li', hero);
  const photo = $('.hero-photo', hero);
  const sline = $('.section-line', hero);
  const cap = $('[data-hero="cap"]', hero);
  const sunHint = $('.sun-hint', hero);

  const setUi = (t) => {
    const fills = [span(t, 0.02, 0.3), span(t, 0.32, 0.6), span(t, 0.64, 0.9)];
    words.forEach((w) => w.style.setProperty('--fill', `${fills[+w.dataset.g] * 100}%`));
    const st = t < 0.31 ? 0 : t < 0.63 ? 1 : 2;
    stages.forEach((li, i) => {
      li.classList.toggle('is-on', i === st);
      li.style.setProperty('--p', `${fills[i] * 100}%`);
    });
    const wipe = span(t, 0.86, 0.99);
    photo.style.setProperty('--wipe', `${wipe * 100}%`);
    photo.style.setProperty('--zoom', String(lerp(1.14, 1, ease(wipe))));
    sline.style.setProperty('--wipe', `${wipe * 100}%`);
    sline.style.opacity = wipe > 0.001 && wipe < 0.995 ? '1' : '0';
    if (cap) cap.textContent = wipe > 0.5 ? '4438 steeles avenue · rendered view' : '4438 steeles avenue · markham, ontario, canada';
    return wipe;
  };

  // no motion wanted, or no 3D available: show the finished picture and keep the page fully usable
  const showStatic = () => {
    setUi(1);
    setHeadSolid(false);
    ScrollTrigger.create({ trigger: hero, start: 'bottom top+=80', onEnter: () => setHeadSolid(true), onLeaveBack: () => setHeadSolid(false) });
  };
  if (reduced) { showStatic(); return; }

  /* ---------- renderer / scene ---------- */

  const canvas = $('.hero-canvas', hero);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { showStatic(); return; }
  // if the graphics context is ever lost, show the finished picture instead of a blank canvas
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); hero.classList.add('is-lost'); });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xedeeec, 420, 1250);

  const camera = new THREE.PerspectiveCamera(22, 1, 1, 4000);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd2d4d2, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-170, 280, 130);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 20, far: 800 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);

  const lineClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const solidClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

  /* ---------- linework ---------- */

  const seg = [];
  const S = (x0, y0, z0, x1, y1, z1) => seg.push(x0, y0, z0, x1, y1, z1);
  const rect = (x0, z0, x1, z1, y) => { S(x0, y, z0, x1, y, z0); S(x1, y, z0, x1, y, z1); S(x1, y, z1, x0, y, z1); S(x0, y, z1, x0, y, z0); };
  const mullions = (x0, z0, x1, z1, y0, y1, step) => {
    for (let x = x0 + step; x < x1 - 0.01; x += step) { S(x, y0, z0, x, y1, z0); S(x, y0, z1, x, y1, z1); }
    for (let z = z0 + step; z < z1 - 0.01; z += step) { S(x0, y0, z, x0, y1, z); S(x1, y0, z, x1, y1, z); }
  };
  PODS.forEach((P) => {
    for (let k = 0; k <= P.floors; k++) rect(P.x0, P.z0, P.x1, P.z1, k * P.fh);
    [[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]].forEach(([x, z]) => S(x, 0, z, x, P.h, z));
    mullions(P.x0, P.z0, P.x1, P.z1, 0, P.h, 8);
  });
  TOWERS.forEach((t) => {
    const x0 = t.cx - t.w / 2; const x1 = t.cx + t.w / 2; const z0 = t.cz - t.d / 2; const z1 = t.cz + t.d / 2;
    for (let k = 0; k <= t.above; k++) rect(x0, z0, x1, z1, t.base + k * FH);
    [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z]) => S(x, t.base, z, x, t.top, z));
    mullions(x0, z0, x1, z1, t.base, t.top, 8);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x101111, transparent: true, opacity: 0.85, clippingPlanes: [lineClip] });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.renderOrder = 2;
  scene.add(lines);

  // structural grid on the ground, dashed
  const g = [];
  for (let z = -44; z <= 44; z += 22) g.push(-110, 0.05, z, 130, 0.05, z);
  for (let x = -46; x <= 74; x += 30) g.push(x, 0.05, -80, x, 0.05, 80);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(g, 3));
  const gridMat = new THREE.LineDashedMaterial({ color: 0x101111, dashSize: 3, gapSize: 2, transparent: true, opacity: 0.22 });
  const grid = new THREE.LineSegments(gridGeo, gridMat);
  grid.computeLineDistances();
  scene.add(grid);

  /* ---------- solids ---------- */

  const glassMat = new THREE.MeshStandardMaterial({ color: 0xc3cacd, roughness: 0.16, metalness: 0.05, envMapIntensity: 1, clippingPlanes: [solidClip], clipShadows: true });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.88, metalness: 0, clippingPlanes: [solidClip], clipShadows: true });
  const podMat = new THREE.MeshStandardMaterial({ color: 0xe6e6e2, roughness: 0.9, clippingPlanes: [solidClip], clipShadows: true });

  const solids = new THREE.Group();
  scene.add(solids);
  const addBox = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; solids.add(m); return m;
  };
  PODS.forEach((P) => addBox(P.x1 - P.x0 - 1, P.h, P.z1 - P.z0 - 1, (P.x0 + P.x1) / 2, P.h / 2, (P.z0 + P.z1) / 2, podMat));
  TOWERS.forEach((t) => addBox(t.w - 1, t.h, t.d - 1, t.cx, t.base + t.h / 2, t.cz, glassMat));

  const slabList = [];
  PODS.forEach((P) => { for (let k = 1; k <= P.floors; k++) slabList.push([P.x1 - P.x0 + 0.6, 0.6, P.z1 - P.z0 + 0.6, (P.x0 + P.x1) / 2, k * P.fh, (P.z0 + P.z1) / 2]); });
  TOWERS.forEach((t) => { for (let k = 1; k <= t.above; k++) slabList.push([t.w + 0.7, k === t.above ? 1.2 : 0.42, t.d + 0.7, t.cx, t.base + k * FH, t.cz]); });
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), clayMat, slabList.length);
  const m4 = new THREE.Matrix4();
  slabList.forEach(([w, h, d, x, y, z], i) => slabs.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d))));
  slabs.castShadow = true; slabs.receiveShadow = true;
  solids.add(slabs);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ opacity: 0.13 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- tower crane: climbs with the build, jib slewing ---------- */

  const craneClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const craneMat = new THREE.LineBasicMaterial({ color: 0x101111, transparent: true, opacity: 0, clippingPlanes: [craneClip] });
  const jibMat = new THREE.LineBasicMaterial({ color: 0x101111, transparent: true, opacity: 0 });
  const CRANE = { x: 41, z: -10, top: HMAX + 34, m: 1.6 };
  const linesOf = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(geo, mat);
  };
  {
    const c = []; const m = CRANE.m; const step = 6;
    const corners = [[-m, -m], [m, -m], [m, m], [-m, m]];
    corners.forEach(([x, z]) => c.push(x, 0, z, x, CRANE.top, z));
    for (let y = 0, k = 0; y < CRANE.top; y += step, k++) {
      corners.forEach(([x, z], i) => {
        const [nx, nz] = corners[(i + 1) % 4];
        c.push(x, y, z, nx, y, nz);                                     // ring
        if ((i + k) % 2 === 0) c.push(x, y, z, nx, Math.min(CRANE.top, y + step), nz); // bracing
        else c.push(nx, y, nz, x, Math.min(CRANE.top, y + step), z);
      });
    }
    const mast = linesOf(c, craneMat);
    mast.position.set(CRANE.x, 0, CRANE.z);
    scene.add(mast);
  }
  const jib = new THREE.Group(); jib.position.set(CRANE.x, 0, CRANE.z); scene.add(jib);
  const JIB = 50; const TAIL = 15;
  {
    const j = [];
    j.push(-TAIL, 0, 0, JIB, 0, 0);                                      // lower chord
    j.push(0, 9, 0, JIB, 1.2, 0, 0, 9, 0, -TAIL, 1.2, 0);                // pendants from the cat head
    j.push(0, 0, 0, 0, 9, 0);
    j.push(0, 2.6, 0, JIB * 0.72, 2.6 - 1.6, 0);                         // upper chord (tapering)
    for (let x = 0; x < JIB * 0.72; x += 4) {                            // lattice
      const y0 = 2.6 - (x / (JIB * 0.72)) * 1.6; const y1 = 2.6 - ((x + 2) / (JIB * 0.72)) * 1.6;
      j.push(x, 0, 0, x + 2, y1, 0, x + 2, y1, 0, x + 4, 0, 0, x, 0, 0, x, y0, 0);
    }
    j.push(-TAIL, 0, 0, -TAIL, -3, 0, -TAIL, -3, 0, -TAIL + 5, -3, 0, -TAIL + 5, -3, 0, -TAIL + 5, 0, 0); // counterweight
    jib.add(linesOf(j, jibMat));
  }
  const cable = linesOf([0, 0, 0, 0, -1, 0], jibMat);                    // unit length, scaled to the hoist
  const hook = linesOf([-1, 0, 0, 1, 0, 0, -1, 0, 0, -1, -2, 0, 1, 0, 0, 1, -2, 0, -1, -2, 0, 1, -2, 0], jibMat);
  jib.add(cable, hook);

  // red section caps (model stage) + red cut outlines (line stage)
  const redMat = new THREE.MeshBasicMaterial({ color: 0x00a9f4, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  const redLine = new THREE.LineBasicMaterial({ color: 0x00a9f4 });
  const footprints = [
    ...PODS.map((P) => ({ x0: P.x0, x1: P.x1, z0: P.z0, z1: P.z1, y0: 0, top: P.h })),
    ...TOWERS.map((t) => ({ x0: t.cx - t.w / 2, x1: t.cx + t.w / 2, z0: t.cz - t.d / 2, z1: t.cz + t.d / 2, y0: t.base, top: t.top })),
  ].map((f) => {
    const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(f.x1 - f.x0 - 1, f.z1 - f.z0 - 1), redMat);
    capMesh.rotation.x = -Math.PI / 2;
    capMesh.position.set((f.x0 + f.x1) / 2, 0, (f.z0 + f.z1) / 2);
    const og = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(f.x0, 0, f.z0), new THREE.Vector3(f.x1, 0, f.z0), new THREE.Vector3(f.x1, 0, f.z1), new THREE.Vector3(f.x0, 0, f.z1)]);
    const outline = new THREE.LineLoop(og, redLine);
    scene.add(capMesh, outline);
    return { ...f, capMesh, outline };
  });

  /* ---------- callouts ---------- */

  const calloutLayer = $('.callouts', hero);
  const anchors = [
    ...TOWERS.map((t) => ({ p: new THREE.Vector3(t.cx - t.w / 2, t.top, t.cz + t.d / 2), text: t.label })),
    { p: new THREE.Vector3(POD.x0, PH, POD.z1), text: POD.label },
  ].map((a) => {
    const el = document.createElement('div');
    el.className = 'callout mono';
    el.innerHTML = `<span class="ld"></span><span class="tx">${a.text}</span>`;
    calloutLayer.appendChild(el);
    return { ...a, el };
  });

  /* ---------- theme ---------- */

  const applyTheme = () => {
    const ink = new THREE.Color(cssVar('--ink'));
    const bg = new THREE.Color(cssVar('--bg'));
    const red = new THREE.Color(cssVar('--aqua'));
    lineMat.color.copy(ink); gridMat.color.copy(ink); craneMat.color.copy(ink); jibMat.color.copy(ink);
    scene.fog.color.copy(bg);
    redMat.color.copy(red); redLine.color.copy(red);
    const dark = document.documentElement.dataset.theme === 'model';
    clayMat.color.set(dark ? 0xd9d9d4 : 0xf1f1ee);
    podMat.color.set(dark ? 0xc9c9c4 : 0xe6e6e2);
    glassMat.color.set(dark ? 0x8f989c : 0xc3cacd);
    ground.material.opacity = dark ? 0.45 : 0.13;
    lineMat.opacity = dark ? 0.9 : 0.85;
    needsRender = true;
  };
  onTheme(applyTheme);

  /* ---------- camera choreography ---------- */

  let W = 1; let H = 1; let aspectK = 1;
  const resize = () => {
    const r = hero.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    aspectK = camera.aspect < 0.8 ? 1.9 : camera.aspect < 1.3 ? 1.35 : 1;
    scene.fog.near = 420 * aspectK;   // fog scales with camera distance so far views never wash out
    scene.fog.far = 1250 * aspectK;
    camera.updateProjectionMatrix();
    needsRender = true;
  };
  addEventListener('resize', resize);

  const tgt0 = new THREE.Vector3(12, 92, 0);
  const orbitPos = (u, out) => {
    const e = ease(u);
    const th = lerp(-2.32, -1.7, e) + px * 0.05;
    const ph = lerp(0.42, 0.22, e) + py * 0.03;
    const R = lerp(820, 700, e) * aspectK;
    return out.set(tgt0.x + R * Math.cos(ph) * Math.sin(th), tgt0.y + R * Math.sin(ph), tgt0.z + R * Math.cos(ph) * Math.cos(th));
  };
  const P1 = new THREE.Vector3(-4, PH + 2.6, 0);
  const C1 = new THREE.Vector3(-230, 36, 0);
  const qEnd = new THREE.Quaternion();
  {
    const m = new THREE.Matrix4().lookAt(P1, new THREE.Vector3(-3.6, 500, 0), new THREE.Vector3(1, 0, 0));
    qEnd.setFromRotationMatrix(m);
  }
  const qStart = new THREE.Quaternion();
  const P0 = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const tmpM = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0);
  const roll = new THREE.Quaternion();
  const Z = new THREE.Vector3(0, 0, 1);

  const pose = (t) => {
    const FLY0 = 0.62; const FLY1 = 0.88;
    // keep the model clear of the headline: shift the frame right (desktop) or up (portrait), easing out on the fly-in
    const k = 1 - ease(span(t, FLY0, FLY1 - 0.08));
    const portrait = W / H < 0.9;
    const ox = portrait ? 0 : -W * 0.19 * k;
    const oy = portrait ? H * 0.17 * k : H * 0.05 * k;
    camera.setViewOffset(W, H, ox, oy, W, H);
    if (t <= FLY0) {
      orbitPos(t / FLY0, camera.position);
      tmpM.lookAt(camera.position, tgt0, UP);
      camera.quaternion.setFromRotationMatrix(tmpM);
      camera.fov = 22;
    } else {
      const u = ease(span(t, FLY0, FLY1));
      orbitPos(1, P0);
      tmpM.lookAt(P0, tgt0, UP);
      qStart.setFromRotationMatrix(tmpM);
      const a = (1 - u) * (1 - u); const b = 2 * (1 - u) * u; const c = u * u;
      camera.position.set(a * P0.x + b * C1.x + c * P1.x, a * P0.y + b * C1.y + c * P1.y, a * P0.z + b * C1.z + c * P1.z);
      camera.quaternion.slerpQuaternions(qStart, qEnd, u);
      roll.setFromAxisAngle(Z, (span(t, FLY1, 1) * 0.06) + px * 0.02 * u);
      camera.quaternion.multiply(roll);
      camera.fov = lerp(22, 76, u);
    }
    camera.updateProjectionMatrix();
  };

  /* ---------- state per frame ---------- */

  const v = new THREE.Vector3();
  let target = 0; let cur = 0; let px = 0; let py = 0; let tpx = 0; let tpy = 0;
  let needsRender = true; let active = true;
  let scrollP = 0; const intro = { p: 0 };
  // scrolling picks up wherever the opening left off, so no part of the scroll is spent on a stage already drawn
  const setTarget = () => { target = intro.p + (1 - intro.p) * scrollP; };
  // on load the whole design stage draws itself: the line model stands and "design" is lit before any scrolling
  ready.then(() => gsap.to(intro, { p: 0.3, duration: 2.6, delay: 0.15, ease: 'power2.inOut', onUpdate: setTarget }));

  addEventListener('pointermove', (e) => {
    tpx = (e.clientX / innerWidth) * 2 - 1;
    tpy = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  const frame = () => {
    const d = target - cur;
    // once the hero has scrolled past, stop drawing, but only after the sequence has finished playing out
    if (!active && Math.abs(d) < 0.0005) return;
    const dr = gsap.ticker.deltaRatio(60); // frame-rate independent easing
    cur += d * (1 - Math.pow(1 - 0.1, dr));
    const kp = 1 - Math.pow(1 - 0.04, dr);
    const dp = (tpx - px) * kp; const dq = (tpy - py) * kp;
    px += dp; py += dq;
    if (Math.abs(d) < 0.00005 && Math.abs(dp) < 0.00005 && Math.abs(dq) < 0.00005 && !needsRender) return;
    needsRender = false;

    const t = cur;
    const wipe = setUi(t);

    const lineH = lerp(-1, HMAX + 2, ease(span(t, 0.02, 0.3)));
    const solidH = lerp(-1, HMAX + 2, ease(span(t, 0.32, 0.6)));
    lineClip.constant = lineH;
    solidClip.constant = solidH;
    lineMat.opacity = lerp(document.documentElement.dataset.theme === 'model' ? 0.9 : 0.85, 0.32, span(t, 0.4, 0.62));
    gridMat.opacity = lerp(0.22, 0.1, span(t, 0.4, 0.62));

    footprints.forEach((f) => {
      const inLine = t < 0.31 && lineH > f.y0 && lineH < f.top;
      const inSolid = t >= 0.31 && solidH > f.y0 && solidH < f.top;
      f.outline.visible = inLine;
      f.outline.position.y = lineH;
      f.capMesh.visible = inSolid;
      f.capMesh.position.y = solidH;
    });

    pose(t);

    // tower crane: always a few storeys above the build, working while the model rises
    const craneOn = span(t, 0.33, 0.39) * (1 - span(t, 0.68, 0.76));
    craneMat.opacity = craneOn * 0.7; jibMat.opacity = craneOn * 0.8;
    if (craneOn > 0.001) {
      const now = performance.now() / 1000;
      const top = Math.min(CRANE.top, Math.max(PH + 30, solidH + 30));
      craneClip.constant = top;
      jib.position.y = top;
      jib.rotation.y = 0.9 + t * 5 + Math.sin(now * 0.35) * 0.35;
      const reach = 22 + Math.sin(now * 0.5) * 12;           // trolley travel
      const drop = 26 + Math.sin(now * 0.8 + 1) * 10;        // hoist
      cable.position.x = reach; cable.scale.y = drop;
      hook.position.set(reach, -drop, 0);
      needsRender = true;
    }

    // sun study: once the model stands, the cursor swings the sun around it
    const study = span(t, 0.42, 0.56) * (1 - span(t, 0.66, 0.74));
    // touch screens have no cursor: the sun orbits on its own during the study
    const swing = finePointer ? px * 1.6 : Math.sin(performance.now() / 1600) * 1.2;
    if (!finePointer && study > 0) needsRender = true;
    const sunA = 2.49 + swing * study; // 2.49 rad = the resting sun at (-170, 280, 130)
    sun.position.set(Math.cos(sunA) * 215, 280 - Math.abs(py) * 90 * study, Math.sin(sunA) * 215);
    if (sunHint) sunHint.classList.toggle('is-on', study > 0.6);

    const showCallouts = t > 0.06 && t < 0.6;
    anchors.forEach((a) => {
      const on = showCallouts && a.p.y <= lineH + 0.5;
      a.el.classList.toggle('is-on', on);
      if (!on) return;
      v.copy(a.p).project(camera);
      a.el.style.transform = `translate(${(v.x + 1) * 0.5 * W}px, ${(1 - v.y) * 0.5 * H}px)`;
    });

    if (wipe < 0.999) renderer.render(scene, camera);
  };

  resize();
  applyTheme();
  gsap.ticker.add(frame);

  setHeadSolid(false);
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    // the pinned sequence: about 4 scroll gestures on a laptop, a little longer on touch where one flick travels far
    end: () => `+=${innerHeight * (finePointer ? 1.4 : 1.8)}`,
    pin: true,
    anticipatePin: 1,
    refreshPriority: 3,
    onUpdate: (self) => { scrollP = self.progress; setTarget(); },
    onLeave: () => { setHeadSolid(true); active = false; },
    onEnterBack: () => { setHeadSolid(false); active = true; needsRender = true; },
  });
}
