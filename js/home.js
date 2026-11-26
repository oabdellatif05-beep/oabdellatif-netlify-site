import { gsap, ScrollTrigger, reduced, $, $$, refreshSheets, whenVisible } from './core.js';
import { initHero } from './hero.js';
import { initAgents } from './demos.js';
import { initLive, initTabs } from './live.js';
import { runLoader } from './loader.js';
import { drawAtlas, drawKeyplan } from './atlas.js';
import { initInstrument } from './instrument.js';
import { initMotion, initRail, initTicker } from './motion.js';
import { initCoord } from './coord.js';

/* ---------- loader → hero ---------- */
const ready = runLoader();
initHero($('.hero'), ready);

/* ---------- the compass keeps drawing ---------- */
initInstrument();

/* ---------- key plans (map slides + cards without images) ---------- */
document.querySelectorAll('.keyplan').forEach((kp) => {
  whenVisible(kp, () => { try { drawKeyplan(kp, JSON.parse(kp.dataset.pins)); } catch (e) { /* no pins */ } }, '0px 0px 30% 0px');
});

/* ---------- atlas ---------- */
const atlasEl = $('[data-atlas]');
if (atlasEl) {
  let places = [];
  try { places = JSON.parse($('#oa-places').textContent); } catch (e) { /* no data */ }
  whenVisible(atlasEl, () => drawAtlas(atlasEl, places), '0px 0px 20% 0px');
}

/* ---------- featured sheets: stacked, with hairline overlays ---------- */

const NS = 'http://www.w3.org/2000/svg';

function overlay(slide) {
  const svg = $('.slide-svg', slide);
  const W = slide.clientWidth; const H = slide.clientHeight;
  const g = Math.max(28, Math.min(52, W * 0.034));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const parts = [];
  const L = (x1, y1, x2, y2, cls = 'h') => parts.push(`<path class="${cls}" d="M${x1} ${y1}L${x2} ${y2}"/>`);
  const tick = (x, y) => L(x - 5, y + 5, x + 5, y - 5, 'r');
  // crop marks
  const c = 18; const m = 22;
  [[m, m + 50, 1, 1], [W - m, m + 50, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
    L(x, y, x + c * sx, y); L(x, y, x, y + c * sy);
  });
  // horizontal dimension string
  const y = H - 30; const x0 = g + 10; const x1 = W - g - 10;
  L(x0 - 8, y, x1 + 8, y);
  const stops = [0, 0.22, 0.5, 0.71, 1];
  stops.forEach((s) => { const x = x0 + (x1 - x0) * s; L(x, y - 9, x, y + 9); tick(x, y); });
  // vertical dimension string
  const vx = W - 28; const vy0 = H * 0.18; const vy1 = H - 64;
  L(vx, vy0 - 8, vx, vy1 + 8);
  [0, 0.4, 1].forEach((s) => { const yy = vy0 + (vy1 - vy0) * s; L(vx - 9, yy, vx + 9, yy); tick(vx, yy); });
  svg.innerHTML = parts.join('');
  $$('path', svg).forEach((p) => {
    const len = Math.ceil(p.getTotalLength ? p.getTotalLength() : 200) + 2;
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = slide.classList.contains('is-drawn') || reduced ? '0' : `${len}`;
    p.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.2,.7,.1,1)';
  });
}

function drawIn(slide) {
  if (slide.classList.contains('is-drawn')) return;
  slide.classList.add('is-drawn');
  $$('.slide-svg path', slide).forEach((p, i) => {
    p.style.transitionDelay = `${Math.min(i * 0.035, 0.9)}s`;
    p.style.strokeDashoffset = '0';
  });
}

const slides = $$('.slide');
slides.forEach((slide) => {
  overlay(slide);
  if (reduced) { drawIn(slide); return; }
  ScrollTrigger.create({ trigger: slide, start: 'top 55%', onEnter: () => drawIn(slide) });
  const img = $('.slide-img img', slide);
  // a slide without a photograph (the drawn Ramhan key map) has nothing to settle
  if (img) gsap.fromTo(img, { '--s': 1.16 }, { '--s': 1, ease: 'none', scrollTrigger: { trigger: slide, start: 'top bottom', end: 'top top', scrub: true } });
  gsap.fromTo($('.slide-main', slide), { y: 60, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: slide, start: 'top 75%', end: 'top 15%', scrub: true } });
});
addEventListener('resize', () => slides.forEach(overlay));

/* ---------- live demos ---------- */

initAgents($('[data-demo="agents"]'));
initTabs(initLive());

/* ---------- the coordination model, the rail, the ticker, titles + plotted images ---------- */

initCoord($('[data-coord]'));
initRail();
initTicker();
initMotion();

// several pinned scenes sit between the slides. They carry a refreshPriority in page order (hero 3, model 2, rail 1),
// so every refresh measures the pins first, in page order, and everything below them lands correctly.
ScrollTrigger.sort();
ScrollTrigger.refresh();
refreshSheets();
// a reload deep in the page restores scroll after the first measure: measure once more when it settles
addEventListener('load', () => setTimeout(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); refreshSheets(); }, 600));
