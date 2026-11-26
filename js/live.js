// Real pages shown inside the site (the Ramhan dashboard, Sila's own demo): drawn at a desktop width and
// scaled to fit, or at the phone's own width on small screens. The CAD cursor steps aside inside them.

import { $$ } from './core.js';

export function initLive() {
  const frames = $$('[data-live]');
  const fit = () => frames.forEach((f) => {
    const view = f.querySelector('.live-view'); const frame = f.querySelector('iframe');
    view.style.aspectRatio = 'auto'; // width always comes from the column, never from the height set below
    const cw = view.clientWidth;
    if (!cw) return;
    const vw = +f.dataset.vw || 1280; const vh = +f.dataset.vh || 800;
    if (cw >= 700) {
      const s = Math.min(1, cw / vw);
      Object.assign(frame.style, { width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})` });
      view.style.height = `${Math.round(vh * s)}px`;
    } else {
      const h = Math.min(640, Math.round(innerHeight * 0.72));
      Object.assign(frame.style, { width: `${cw}px`, height: `${h}px`, transform: 'none' });
      view.style.height = `${h}px`;
    }
  });
  fit();
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 120); });
  frames.forEach((f) => {
    f.addEventListener('pointerenter', () => document.documentElement.classList.add('cad-off'));
    f.addEventListener('pointerleave', () => document.documentElement.classList.remove('cad-off'));
  });
  return fit;
}

// real / re-created switch
export function initTabs(fit) {
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[data-tab]', box); const panels = $$('[data-panel]', box);
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
      if (fit) fit();
      dispatchEvent(new Event('resize')); // the pinned scenes further down measure again
    }));
  });
}
