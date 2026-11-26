// Motion layer: kinetic titles, plotted images, the places ticker,
// the light-table rail and the issue stamp.

import { gsap, reduced, lowPower, cssVar, onTheme, whenVisible, toast, $, $$ } from './core.js';

const NS = 'http://www.w3.org/2000/svg';

/* ---------- kinetic titles: words rise from behind a mask ---------- */

function splitWords(el) {
  if (el.dataset.split) return;
  el.dataset.split = '1';
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
          const o = document.createElement('span'); o.className = 'wd';
          const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++);
          o.appendChild(s); frag.appendChild(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
}

function initTitles() {
  if (reduced) return;
  $$('.t-l, .ch-title .t-hero, .contact .t-hero, .sh-hd .t-hero, .slide-main .t-hero, .ch-no')
    .filter((el) => el.closest('.rv, .slide'))   // only where a reveal will un-mask them
    .forEach(splitWords);
  document.documentElement.classList.add('has-split');
}

/* ---------- plotted onto the sheet: a clean wipe, no filter on the image ---------- */
// A paper-coloured veil carrying the drafting grid slides off behind a thin aqua plot line,
// as if the image were being plotted onto the sheet. The image itself is never filtered.

function initDevelop() {
  if (reduced) return;
  const skipCover = document.documentElement.dataset.vt === '1'; // arrived by a morph: don't replay on the cover
  $$('.card-img > img, .slide-img > img, .cover .vp-img > img, .fig:not(.fit) button > img')
    .filter((img) => !(skipCover && img.closest('.cover')))
    .forEach((img) => {
      const host = img.parentElement;
      if (host.querySelector(':scope > .dev')) return;
      const veil = document.createElement('div'); veil.className = 'dev'; veil.setAttribute('aria-hidden', 'true');
      const edge = document.createElement('i'); edge.className = 'dev-edge'; edge.setAttribute('aria-hidden', 'true');
      host.classList.add('has-dev');
      host.append(veil, edge);
      let done = false;
      const finish = () => { if (done) return; done = true; host.classList.remove('has-dev', 'is-go'); veil.remove(); edge.remove(); };
      const go = () => {
        if (done) return;
        void veil.offsetWidth; // commit the covered state, so the wipe transitions
        host.classList.add('is-go');
        setTimeout(finish, 1600);
      };
      whenVisible(host, () => {
        if (img.complete && img.naturalWidth) go();
        else {
          img.addEventListener('load', go, { once: true });
          img.addEventListener('error', finish, { once: true });
          setTimeout(finish, 5000); // a slow image is never left behind the veil
        }
      });
    });
}

/* ---------- places ticker: leans into the scroll ---------- */

export function initTicker() {
  $$('.ticker').forEach((el) => {
    const track = $('.ticker-track', el);
    if (!track || reduced) return;
    let x = 0; let half = track.scrollWidth / 2; let last = scrollY; let vel = 0; let on = false;
    const measure = () => { half = track.scrollWidth / 2; };
    addEventListener('resize', measure); addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    new IntersectionObserver((en) => { on = en[0].isIntersecting; last = scrollY; }).observe(el);
    gsap.ticker.add(() => {
      if (!on || !half) return;
      const dy = scrollY - last; last = scrollY;
      vel += (dy - vel) * 0.12;
      x -= (0.7 + Math.abs(vel) * 0.9) * gsap.ticker.deltaRatio(60);
      if (-x >= half) x += half;
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${Math.max(-12, Math.min(12, -vel * 0.3)).toFixed(2)}deg)`;
    });
  });
}

/* ---------- light-table rail: sideways on desktop, swipe on touch ---------- */

export function initRail() {
  const rail = $('[data-rail]');
  if (!rail) return;
  const track = $('.rail-track', rail);
  const bar = $('.rail-bar i', rail);
  const setBar = (p) => { if (bar) bar.style.setProperty('--p', p.toFixed(4)); };
  track.addEventListener('scroll', () => {
    const m = track.scrollWidth - track.clientWidth;
    if (m > 0) setBar(track.scrollLeft / m);
  }, { passive: true });
  if (reduced) return;
  gsap.matchMedia().add('(min-width: 901px) and (pointer: fine)', () => {
    rail.classList.add('is-pinned');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: rail, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1, onUpdate: (s) => setBar(s.progress) },
    });
    return () => { rail.classList.remove('is-pinned'); gsap.set(track, { clearProps: 'transform' }); };
  });
}

/* ---------- issue stamp + copy email ---------- */

function initStamp() {
  const stamp = $('.stamp');
  if (stamp) whenVisible(stamp, () => stamp.classList.add('is-in'), '0px 0px -10% 0px');
  $$('a[href^="mailto:"]').forEach((a) => a.addEventListener('click', () => {
    const addr = a.getAttribute('href').replace('mailto:', '');
    if (navigator.clipboard) navigator.clipboard.writeText(addr).then(() => toast('✓', 'email copied')).catch(() => {});
  }));
}

export function initMotion() {
  initTitles();
  initDevelop();
  initStamp();
}
