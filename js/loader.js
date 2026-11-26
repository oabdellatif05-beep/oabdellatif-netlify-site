// Loading screen: Omar's emblem — a drafting compass (head = O, legs = A).
// 1. the emblem draws itself  2. it turns on its needle and the pencil leg scribes a circle on the sheet
// 3. the circle it drew opens up and reveals the site.

import { lenis, reduced, $ } from './core.js';

const NEEDLE = [5, 44];   // needle tip (emblem coordinates, 40 x 46 box)
const R = 30;             // leg spread on the sheet
const LIFT = 35;          // hinge height above the sheet
const TILT = 0.25;        // sheet seen at an angle: circle → ellipse
const TAU = Math.PI * 2;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const span = (v, a, b) => clamp01((v - a) / (b - a));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);

export function runLoader() {
  const el = $('.loader');
  if (!el) return Promise.resolve();

  const svg = $('.ld-mark', el);
  const head = $('.ld-head', el);
  const hinge = $('.ld-hinge', el);
  const legN = $('.ld-leg--n', el);
  const legP = $('.ld-leg--p', el);
  const tip = $('.ld-tip', el);
  const arc = $('.ld-arc', el);
  const num = $('[data-ld="n"]', el);
  const placeEl = $('[data-ld="place"]', el);
  const bar = $('.ld-bar i', el);

  [head, hinge, legN, legP].forEach((s) => { s.style.strokeDasharray = '1'; s.style.strokeDashoffset = '1'; });

  // compass pose for a rotation angle around the needle
  const pose = (th) => {
    const c = Math.cos(th); const s = Math.sin(th);
    const px = NEEDLE[0] + R * c; const py = NEEDLE[1] + R * TILT * s;
    const hx = NEEDLE[0] + (R / 2) * c; const hy = NEEDLE[1] - LIFT + (R / 2) * TILT * s;
    legN.setAttribute('x1', hx); legN.setAttribute('y1', hy);
    legP.setAttribute('x1', hx); legP.setAttribute('y1', hy);
    legP.setAttribute('x2', px); legP.setAttribute('y2', py);
    head.setAttribute('cx', hx); head.setAttribute('cy', hy + 2);
    hinge.setAttribute('transform', `translate(${(hx - 20).toFixed(3)} ${(hy - 9).toFixed(3)})`);
    tip.setAttribute('cx', px); tip.setAttribute('cy', py);
  };
  const arcTo = (th) => {
    if (th <= 0) { arc.setAttribute('d', ''); return; }
    const n = Math.max(2, Math.ceil((th / TAU) * 120));
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = (th * i) / n;
      d += `${i ? 'L' : 'M'}${(NEEDLE[0] + R * Math.cos(t)).toFixed(2)} ${(NEEDLE[1] + R * TILT * Math.sin(t)).toFixed(2)}`;
    }
    arc.setAttribute('d', th >= TAU - 0.001 ? `${d}Z` : d);
  };
  pose(0);

  let seen = false;
  try { seen = sessionStorage.getItem('oa-seen') === '1'; sessionStorage.setItem('oa-seen', '1'); } catch (e) { /* storage unavailable */ }

  let labels = [];
  try {
    labels = JSON.parse($('#oa-places').textContent).filter((p) => p.projects.length)
      .map((p) => `${p.name} · ${p.coords}`.toLowerCase());
  } catch (e) { /* no data */ }

  if (lenis) lenis.stop();

  // readiness: fonts, the hero render, window load
  let ready = 0;
  const add = (w) => () => { ready += w; };
  if (document.fonts) document.fonts.ready.then(add(0.35)); else ready += 0.35;
  const heroImg = $('.hero-photo img');
  if (!heroImg || heroImg.complete) ready += 0.35;
  else { heroImg.addEventListener('load', add(0.35), { once: true }); heroImg.addEventListener('error', add(0.35), { once: true }); }
  if (document.readyState === 'complete') ready += 0.3; else addEventListener('load', add(0.3), { once: true });

  const minT = reduced ? 250 : seen ? 1500 : 3400;
  const maxT = 8000;
  const t0 = performance.now();
  let shown = 0;
  let lastLabel = -1;

  // the drawn circle opens into the page
  const reveal = (resolve) => {
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    resolve();
    if (reduced) { el.style.opacity = '0'; setTimeout(() => el.remove(), 350); return; }
    const m = svg.getScreenCTM();
    const pt = svg.createSVGPoint(); pt.x = NEEDLE[0]; pt.y = NEEDLE[1];
    const c = pt.matrixTransform(m);
    const rx0 = R * m.a; const ry0 = R * TILT * m.d;
    const far = Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y)) * 1.05;
    const start = performance.now();
    const step = (now) => {
      const u = out(clamp01((now - start) / 1100));
      const rx = rx0 + (far - rx0) * u;
      const ry = ry0 + (far - ry0) * u;
      const g = `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${c.x.toFixed(1)}px ${c.y.toFixed(1)}px, transparent 99%, #000 100%)`;
      el.style.webkitMaskImage = g; el.style.maskImage = g;
      if (u < 1) requestAnimationFrame(step); else el.remove();
    };
    el.classList.add('is-opening');
    requestAnimationFrame(step);
    setTimeout(() => el.remove(), 1700); // frames can be paused in background tabs: never leave the screen up
  };

  return new Promise((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      num.textContent = '100';
      setTimeout(() => reveal(resolve), reduced ? 0 : 260);
    };
    // background tabs pause animation frames: a timer guarantees the site always opens
    setTimeout(finish, maxT + 500);

    const tick = (now) => {
      if (finished) return;
      const t = now - t0;
      const timeP = Math.min(1, t / minT);
      const target = t > maxT ? 1 : Math.min(timeP, Math.max(ready, 0.12 + timeP * 0.55));
      shown += (target - shown) * 0.09;
      if (target >= 1 && shown > 0.996) shown = 1;

      // 1 · draw the emblem
      head.style.strokeDashoffset = `${1 - out(span(shown, 0.0, 0.14))}`;
      hinge.style.strokeDashoffset = `${1 - out(span(shown, 0.1, 0.18))}`;
      legN.style.strokeDashoffset = `${1 - out(span(shown, 0.14, 0.3))}`;
      legP.style.strokeDashoffset = `${1 - out(span(shown, 0.16, 0.32))}`;
      // 2 · scribe the circle
      const th = TAU * inOut(span(shown, 0.34, 0.97));
      pose(th);
      arcTo(th);

      num.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      bar.style.setProperty('--p', shown.toFixed(4));
      const li = Math.min(labels.length - 1, Math.floor(shown * labels.length));
      if (labels.length && li !== lastLabel) { lastLabel = li; placeEl.textContent = labels[li]; }

      if (shown >= 1) finish();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
