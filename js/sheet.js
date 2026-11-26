import { $, $$, lenis, refreshSheets, ScrollTrigger } from './core.js';
import { initReview, initAgents } from './demos.js';
import { initLive } from './live.js';
import { drawKeyplan } from './atlas.js';
import { initMotion } from './motion.js';

initMotion();

document.querySelectorAll('.keyplan').forEach((kp) => { try { drawKeyplan(kp, JSON.parse(kp.dataset.pins)); } catch (e) { /* no pins */ } });

const mods = (document.body.dataset.module || '').split(' ');
if (mods.includes('agents')) initAgents($('[data-demo="agents"]'));
if (mods.includes('review')) initReview($('[data-demo="review"]'));
initLive();

/* ---------- image viewer: fits the screen, flips with the arrows, the keys, a swipe or a sideways scroll ---------- */

const lb = $('.lightbox');
const lbImg = $('.lb-fig img', lb);
const lbN = $('[data-lb="n"]', lb);
const lbT = $('[data-lb="t"]', lb);
const prevB = $('.lb-prev', lb);
const nextB = $('.lb-next', lb);
const shots = $$('[data-full]');
const altOf = (b) => b.dataset.alt || b.querySelector('img')?.alt || '';
let at = 0; let opener = null; let wheelLock = 0;

const show = (i) => {
  at = (i + shots.length) % shots.length;
  const b = shots[at];
  lbImg.style.opacity = '0';
  const pre = new Image();
  pre.onload = pre.onerror = () => {
    if (shots[at] !== b) return; // flipped again while this one loaded
    lbImg.src = b.dataset.full; lbImg.alt = altOf(b); lbImg.style.opacity = '1';
  };
  pre.src = b.dataset.full;
  lbN.textContent = `${String(at + 1).padStart(2, '0')} / ${String(shots.length).padStart(2, '0')}`;
  lbT.textContent = altOf(b);
  [shots[at + 1], shots[at - 1]].forEach((n) => { if (n) new Image().src = n.dataset.full; });
};
const open = (i, from) => {
  opener = from;
  prevB.hidden = nextB.hidden = shots.length < 2;
  lb.classList.add('is-open');
  document.documentElement.classList.add('lb-open');
  if (lenis) lenis.stop();
  show(i);
  $('.x', lb).focus({ preventScroll: true });
};
const close = () => {
  lb.classList.remove('is-open');
  document.documentElement.classList.remove('lb-open');
  lbImg.removeAttribute('src');
  if (lenis) lenis.start();
  if (opener) opener.focus({ preventScroll: true });
};

shots.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
prevB.addEventListener('click', (e) => { e.stopPropagation(); show(at - 1); });
nextB.addEventListener('click', (e) => { e.stopPropagation(); show(at + 1); });
lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.x')) close(); });
addEventListener('keydown', (e) => {
  if (!lb.classList.contains('is-open')) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight') show(at + 1);
  else if (e.key === 'ArrowLeft') show(at - 1);
});
// a sideways trackpad swipe flips; scrolling up or down closes the viewer, so the page keeps moving
lb.addEventListener('wheel', (e) => {
  e.preventDefault();
  const now = performance.now();
  if (now < wheelLock) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    if (Math.abs(e.deltaX) > 24) { show(at + (e.deltaX > 0 ? 1 : -1)); wheelLock = now + 500; }
  } else if (Math.abs(e.deltaY) > 30) close();
}, { passive: false });
// touch: swipe sideways to flip, down to close
let tx = null; let ty = 0;
lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
lb.addEventListener('touchend', (e) => {
  if (tx === null) return;
  const dx = e.changedTouches[0].clientX - tx; const dy = e.changedTouches[0].clientY - ty;
  tx = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1));
  else if (dy > 90) close();
});

ScrollTrigger.refresh();
refreshSheets();
