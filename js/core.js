// Shared behaviour for every page: theme, smooth scroll, CAD cursor, title block, reveals, menu.

export const gsap = window.gsap;
export const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
// phones fire a resize every time the address bar shows or hides: don't re-measure (and jump) on those
ScrollTrigger.config({ ignoreMobileResize: true });

const root = document.documentElement;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(pointer: fine)').matches;
// older or modest devices get lighter effects (lower render resolution, fewer live filters)
export const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();

/* ---------- theme: paper (light) / model (dark) ---------- */

const themeFns = new Set();
export const onTheme = (fn) => themeFns.add(fn);
export const theme = () => (root.dataset.theme === 'model' ? 'model' : 'paper');

function setTheme(t, persist = true) {
  root.dataset.theme = t;
  if (persist) { try { localStorage.setItem('oa-space', t); } catch (e) { /* storage unavailable */ } }
  $$('[data-space]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.space === t)));
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', cssVar('--bg'));
  themeFns.forEach((fn) => fn(t));
}
// The page flips to the opposite space while a [data-invert] section (the Abu Dhabi chapter) is on
// screen — unless the visitor has chosen a theme themselves, in which case their choice always wins.
let explicit = false;
try { explicit = !!localStorage.getItem('oa-space'); } catch (e) { /* storage unavailable */ }
let base = theme();
let flipped = false;
const flipZone = $('[data-invert]');
function updateFlip() {
  if (explicit || !flipZone) return;
  const r = flipZone.getBoundingClientRect();
  const inside = r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.45;
  if (inside === flipped) return;
  flipped = inside;
  setTheme(inside ? (base === 'model' ? 'paper' : 'model') : base, false);
}
$$('[data-space]').forEach((b) => b.addEventListener('click', () => { explicit = true; flipped = false; base = b.dataset.space; setTheme(base); }));
setTheme(theme(), false);

/* ---------- smooth scroll ---------- */

export let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToEl(el) {
  if (lenis) lenis.scrollTo(el, { duration: 1.5 });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || !url.hash) return;
  const el = document.getElementById(url.hash.slice(1));
  if (!el) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(el);
  history.replaceState(null, '', url.hash);
});

/* ---------- header ---------- */

const head = $('.head');
let headLocked = null;
export function setHeadSolid(on) { headLocked = on; head.classList.toggle('is-solid', on); }
function headOnScroll() {
  if (headLocked !== null) return; // a page script (the home hero) is driving it
  head.classList.toggle('is-solid', window.scrollY > 30);
}

const menuBtn = $('.menu-btn');
const nav = $('.nav');
function closeMenu() { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => {
  const open = !nav.classList.contains('is-open');
  nav.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
});

/* ---------- title block + nav state ---------- */

const tbNo = $('[data-tb="no"]');
const tbTitle = $('[data-tb="title"]');
const NAVMAP = { 'X-900': 'contact' };
let sheets = [];
let lastSheet = '';

export function refreshSheets() { sheets = $$('[data-sheet]'); updateSheet(); }

function updateSheet() {
  const mid = innerHeight * 0.5;
  let cur = null;
  for (const s of sheets) {
    const r = s.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) cur = s; // later elements paint on top, so the last match wins
  }
  if (!cur || cur.dataset.sheet === lastSheet) return;
  lastSheet = cur.dataset.sheet;
  if (tbNo) tbNo.textContent = cur.dataset.sheet;
  if (tbTitle) tbTitle.textContent = cur.dataset.title || '';
  if (document.body.classList.contains('home')) {
    const chapter = cur.closest('[data-chapter]');
    const key = NAVMAP[cur.dataset.sheet] || (chapter || cur.id === 'story' ? 'story' : '');
    $$('.nav a').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === key));
  }
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; updateSheet(); headOnScroll(); updateFlip(); });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

/* ---------- reveal on view ---------- */

const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('.rv').forEach((el) => io.observe(el));

// fallback: if observer callbacks are delayed (throttled tabs), reveal by position on scroll and on a timer
let lastSweep = 0;
function sweepReveals() {
  const now = Date.now();
  if (now - lastSweep < 120) return;
  lastSweep = now;
  const limit = innerHeight * 0.96;
  document.querySelectorAll('.rv:not(.is-in)').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < limit && r.bottom > 0 && r.left < innerWidth && r.right > 0) { el.classList.add('is-in'); io.unobserve(el); }
  });
}
addEventListener('scroll', sweepReveals, { passive: true });
setInterval(sweepReveals, 1500);

export function whenVisible(el, fn, margin = '0px 0px -12% 0px') {
  let fired = false;
  const run = () => { if (!fired) { fired = true; o.disconnect(); clearInterval(t); fn(); } };
  const o = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) run();
  }, { rootMargin: margin, threshold: 0.15 });
  o.observe(el);
  const t = setInterval(() => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0) run();
  }, 1500);
}

/* ---------- CAD cursor with object snaps ---------- */

const lastSnap = { x: 0, y: 0, on: false }; // where the object snap currently sits (used by the DI tool)

const GLYPH = {
  nearest: '<svg viewBox="0 0 14 14"><path d="M1 1H13L1 13H13Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  center: '<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  midpoint: '<svg viewBox="0 0 14 14"><path d="M7 1 13 13H1Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  endpoint: '<svg viewBox="0 0 14 14"><rect x="1" y="1" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
};

if (finePointer) {
  root.classList.add('has-cad');
  const cad = $('.cad');
  const snap = $('.snap');
  const tip = $('.snap-tip');
  const coords = $('.coords');
  let kind = '';
  const pad = (n) => String(Math.round(n)).padStart(4, '0');

  const pick = (el) => {
    if (!el || !el.closest) return null;
    const btn = el.closest('button, input, .chip, [data-snap="center"]');
    if (btn) return { el: btn, kind: 'center' };
    const img = el.closest('.fig button, .vp, [data-snap="mid"]');
    if (img) return { el: img, kind: 'midpoint' };
    const a = el.closest('a');
    if (a) return { el: a, kind: a.classList.contains('row') ? 'nearest' : 'endpoint' };
    return null;
  };

  const place = (x, y, hit) => {
    if (!hit) { snap.classList.remove('is-on'); tip.classList.remove('is-on'); kind = ''; lastSnap.on = false; return; }
    const r = hit.el.getBoundingClientRect();
    let sx; let sy;
    if (hit.kind === 'center') { sx = r.left + r.width / 2; sy = r.top + r.height / 2; }
    else if (hit.kind === 'nearest') { sx = Math.min(Math.max(x, r.left), r.right); sy = r.bottom; }
    else if (hit.kind === 'midpoint') {
      const d = [[r.left + r.width / 2, r.top, Math.abs(y - r.top)], [r.left + r.width / 2, r.bottom, Math.abs(y - r.bottom)],
        [r.left, r.top + r.height / 2, Math.abs(x - r.left)], [r.right, r.top + r.height / 2, Math.abs(x - r.right)]];
      d.sort((p, q) => p[2] - q[2]);
      [sx, sy] = d[0];
    } else {
      const cx = x - r.left < r.right - x ? r.left : r.right;
      const cy = y - r.top < r.bottom - y ? r.top : r.bottom;
      sx = cx; sy = cy;
    }
    if (kind !== hit.kind) { snap.innerHTML = GLYPH[hit.kind]; tip.textContent = hit.kind; kind = hit.kind; }
    snap.style.transform = `translate(${sx}px, ${sy}px)`;
    snap.classList.add('is-on');
    lastSnap.x = sx; lastSnap.y = sy; lastSnap.on = true;
    tip.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
    tip.classList.add('is-on');
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const { clientX: x, clientY: y } = e;
    cad.style.transform = `translate(${x}px, ${y}px)`;
    cad.classList.add('is-on');
    if (coords) coords.textContent = `x ${pad(x)}  y ${pad(y)}`;
    place(x, y, pick(e.target));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    cad.classList.remove('is-on'); snap.classList.remove('is-on'); tip.classList.remove('is-on');
  });
}

/* ---------- boot ---------- */

/* ---------- two clocks: the story's two cities ---------- */

const clocks = [...document.querySelectorAll('[data-clock]')];
const tickClocks = () => clocks.forEach((c) => {
  try {
    c.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: c.dataset.clock }).format(new Date());
  } catch (e) { c.textContent = '--:--'; }
});
if (clocks.length) { tickClocks(); setInterval(tickClocks, 20000); }

/* ---------- Revit shortcuts: VG, TL, ZF, KS ---------- */

const SHORTCUTS = {
  DI: ['aligned dimension', 'dimension anything on the page'],
  VG: ['visibility / graphics', 'renders to halftone'],
  TL: ['thin lines', 'every title in light weight'],
  ZF: ['zoom to fit', 'back to the top of the sheet'],
  KS: ['keyboard shortcuts', 'this list'],
};
let toastEl = null; let toastT = 0; let ksEl = null;
export function toast(code, text) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast mono'; document.body.appendChild(toastEl); }
  toastEl.innerHTML = `<b>${code}</b>${text}`;
  toastEl.classList.add('is-on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
}
function toggleKs(force) {
  if (!ksEl) {
    ksEl = document.createElement('div');
    ksEl.className = 'ks';
    ksEl.setAttribute('role', 'dialog');
    ksEl.setAttribute('aria-label', 'Keyboard shortcuts');
    ksEl.innerHTML = `<span class="mono dim-text">keyboard shortcuts · as in revit</span>${Object.entries(SHORTCUTS)
      .map(([k, [n, d]]) => `<div><b>${k}</b><span>${n}</span><span class="mono dim-text">${d}</span></div>`).join('')}<span class="mono dim-text">esc to close</span>`;
    document.body.appendChild(ksEl);
  }
  ksEl.classList.toggle('is-on', force ?? !ksEl.classList.contains('is-on'));
}
/* ---------- DI: dimension anything on the page ---------- */

const SVGNS = 'http://www.w3.org/2000/svg';
let di = null;
const diEl = (tag, attrs, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  parent.appendChild(n);
  return n;
};
function diPoint(e) {
  const x = lastSnap.on ? lastSnap.x : e.clientX; const y = lastSnap.on ? lastSnap.y : e.clientY;
  return { x: x + scrollX, y: y + scrollY };
}
function diDraw(g, a, b) {
  g.innerHTML = '';
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len; const uy = dy / len;
  diEl('line', { x1: a.x - ux * 10, y1: a.y - uy * 10, x2: b.x + ux * 10, y2: b.y + uy * 10 }, g);
  [a, b].forEach((p) => {                       // 45° ticks, like a drawn dimension string
    const tx = (ux - uy) * 7; const ty = (uy + ux) * 7;
    diEl('line', { x1: p.x - tx, y1: p.y - ty, x2: p.x + tx, y2: p.y + ty, class: 'di-tick' }, g);
  });
  let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (ang > 90 || ang < -90) ang += 180;        // keep the text upright
  const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
  const t = diEl('text', { x: mx, y: my - 8, 'text-anchor': 'middle', transform: `rotate(${ang.toFixed(2)} ${mx} ${my})` }, g);
  t.textContent = `${Math.round((len * 25.4) / 96)} mm · 1:1`;
}
function diClick(e) {
  if (!di) return;
  e.preventDefault(); e.stopPropagation();
  const p = diPoint(e);
  if (!di.a) { di.a = p; di.g = diEl('g', {}, di.layer); toast('DI', 'pick the second point'); return; }
  diDraw(di.g, di.a, p);
  di.a = null; di.g = null;
  toast('DI', 'pick again · esc to finish');
}
function diMove(e) { if (di && di.a && di.g) diDraw(di.g, di.a, diPoint(e)); }
function diStop() {
  if (!di) return;
  removeEventListener('click', diClick, true);
  removeEventListener('pointermove', diMove);
  di.layer.remove();
  root.classList.remove('di-on');
  di = null;
}
function diStart() {
  if (!finePointer) return;
  if (di) { diStop(); toast('DI', 'dimensions cleared'); return; }
  const layer = document.createElementNS(SVGNS, 'svg');
  layer.setAttribute('class', 'di-layer');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.width = `${document.documentElement.scrollWidth}px`;
  layer.style.height = `${document.documentElement.scrollHeight}px`;
  document.body.appendChild(layer);
  di = { layer, a: null, g: null };
  root.classList.add('di-on');
  addEventListener('click', diClick, true);
  addEventListener('pointermove', diMove, { passive: true });
  toast('DI', 'pick two points · esc to finish');
}

function runShortcut(code) {
  if (code === 'DI') diStart();
  if (code === 'VG') { const on = root.classList.toggle('vg-halftone'); toast('VG', on ? 'renders halftone' : 'renders restored'); }
  if (code === 'TL') { const on = root.classList.toggle('thin-lines'); toast('TL', on ? 'thin lines on' : 'thin lines off'); }
  if (code === 'ZF') { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0, behavior: 'smooth' }); toast('ZF', 'zoom to fit'); }
  if (code === 'KS') toggleKs();
}
let keyBuf = ''; let keyT = 0;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (di) { diStop(); toast('DI', 'dimensions cleared'); } if (ksEl) toggleKs(false); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) return;
  const k = (e.key || '').toUpperCase();
  if (!/^[A-Z]$/.test(k)) return;
  const now = Date.now();
  keyBuf = ((now - keyT < 900 ? keyBuf : '') + k).slice(-2);
  keyT = now;
  if (SHORTCUTS[keyBuf]) { runShortcut(keyBuf); keyBuf = ''; }
});

addEventListener('load', () => { ScrollTrigger.refresh(); refreshSheets(); });
refreshSheets();
headOnScroll();
updateFlip();
window.__oa = 1; // tells the page's safety net that the scripts are running
