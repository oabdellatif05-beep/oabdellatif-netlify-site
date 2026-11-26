// The compass keeps drawing: after the loader, Omar's emblem stays in the corner and its pencil
// scribes the story as you scroll. Each chapter is a tick on the circle; a click jumps to the next one.

import { $, $$, scrollToEl } from './core.js';

const NEEDLE = [5, 44];
const R = 30;
const LIFT = 35;
const TILT = 0.25;
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function initInstrument() {
  const el = $('.instrument');
  const start = $('#story');
  const end = $('#route');
  if (!el || !start || !end) return;

  const head = $('.ins-head', el);
  const hinge = $('.ins-hinge', el);
  const legN = $('.ins-leg--n', el);
  const legP = $('.ins-leg--p', el);
  const tip = $('.ins-tip', el);
  const arc = $('.ins-arc', el);
  const ticks = $('.ins-ticks', el);
  const noEl = $('[data-ins="no"]', el);
  const titleEl = $('[data-ins="title"]', el);
  const chapters = $$('.chapter');

  const pose = (th) => {
    const c = Math.cos(th); const s = Math.sin(th);
    const px = NEEDLE[0] + R * c; const py = NEEDLE[1] + R * TILT * s;
    const hx = NEEDLE[0] + (R / 2) * c; const hy = NEEDLE[1] - LIFT + (R / 2) * TILT * s;
    legN.setAttribute('x1', hx); legN.setAttribute('y1', hy);
    legP.setAttribute('x1', hx); legP.setAttribute('y1', hy);
    legP.setAttribute('x2', px); legP.setAttribute('y2', py);
    head.setAttribute('cx', hx); head.setAttribute('cy', hy + 2);
    hinge.setAttribute('transform', `translate(${(hx - 20).toFixed(2)} ${(hy - 9).toFixed(2)})`);
    tip.setAttribute('cx', px); tip.setAttribute('cy', py);
  };
  const arcTo = (th) => {
    if (th <= 0.001) { arc.setAttribute('d', ''); return; }
    const n = Math.max(2, Math.ceil((th / TAU) * 90));
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = (th * i) / n;
      d += `${i ? 'L' : 'M'}${(NEEDLE[0] + R * Math.cos(t)).toFixed(2)} ${(NEEDLE[1] + R * TILT * Math.sin(t)).toFixed(2)}`;
    }
    arc.setAttribute('d', d);
  };

  let span = [0, 1];
  let marks = [];
  const measure = () => {
    const top = (n) => n.getBoundingClientRect().top + scrollY;
    span = [top(start), top(end)];
    marks = chapters.map((ch) => ({ ch, at: clamp01((top(ch) - span[0]) / (span[1] - span[0])) }));
    ticks.innerHTML = marks.map(({ at }) => {
      const t = at * TAU;
      const x = NEEDLE[0] + R * Math.cos(t); const y = NEEDLE[1] + R * TILT * Math.sin(t);
      return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.6"/>`;
    }).join('');
  };

  let last = -1;
  const update = () => {
    const p = clamp01((scrollY + innerHeight * 0.5 - span[0]) / (span[1] - span[0]));
    if (Math.abs(p - last) < 0.0008) return;
    last = p;
    const th = p * TAU;
    pose(th);
    arcTo(th);
    el.classList.toggle('is-on', scrollY + innerHeight * 0.6 > span[0]);
    let cur = null;
    marks.forEach((m) => { if (p + 0.0001 >= m.at) cur = m.ch; });
    if (cur) {
      noEl.textContent = cur.querySelector('.ch-no')?.textContent.trim() || '';
      titleEl.textContent = cur.dataset.title || '';
    } else {
      noEl.textContent = '00';
      titleEl.textContent = 'the story';
    }
  };

  let raf = 0;
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); last = -1; update(); });
  addEventListener('load', () => { measure(); last = -1; update(); });
  setInterval(() => { measure(); last = -1; update(); }, 4000); // images settle; keep ticks honest

  el.addEventListener('click', () => {
    const y = scrollY + 10;
    const next = chapters.find((ch) => ch.getBoundingClientRect().top + scrollY > y + 40) || end;
    scrollToEl(next);
  });

  pose(0);
  measure();
  update();
}
