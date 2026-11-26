// Atlas (home) and key plans (project sheets): hairline land, graticule, aqua pins.
// Land outlines: Natural Earth 1:110m via world-atlas; projection maths: d3-geo. Both self-hosted in /vendor.

import { reduced } from './core.js';

const D3 = '/vendor/esm/d3-geo-3.1.1.js';
const TOPO = '/vendor/esm/topojson-client-3.1.0.js';
const LAND = '/vendor/world-atlas-2.0.2/land-110m.json';
const NS = 'http://www.w3.org/2000/svg';

let libs = null;
function load() {
  if (!libs) {
    libs = Promise.all([import(D3), import(TOPO), fetch(LAND).then((r) => r.json())])
      .then(([d3, topo, world]) => ({ d3, land: topo.feature(world, world.objects.land) }));
  }
  return libs;
}

const node = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
  if (parent) parent.appendChild(n);
  return n;
};
const box = ([x0, y0], [x1, y1]) => ({ type: 'MultiPoint', coordinates: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const debounce = (fn, ms = 150) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

const DIR = { se: [1, 1], ne: [1, -1], nw: [-1, -1], sw: [-1, 1] };

export async function drawAtlas(host, places) {
  const { d3, land } = await load();
  let flight = null; // the Toronto → Abu Dhabi leg: flown as the map scrolls into view
  const kmOut = document.querySelector('[data-km]');
  const flightP = () => {
    const r = host.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight * 0.92 - r.top) / (innerHeight * 0.72)));
  };
  const setFlight = () => {
    if (!flight) return;
    const p = reduced ? 1 : flightP();
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    flight.flown.style.strokeDashoffset = `${flight.len * (1 - e)}`;
    const pt = flight.flown.getPointAtLength(flight.len * e);
    flight.plane.setAttribute('cx', pt.x); flight.plane.setAttribute('cy', pt.y);
    flight.ring.setAttribute('cx', pt.x); flight.ring.setAttribute('cy', pt.y);
    const km = Math.round((flight.km * e) / 10) * 10;
    flight.label.setAttribute('x', pt.x); flight.label.setAttribute('y', pt.y - 16);
    flight.label.textContent = e > 0.02 && e < 0.985 ? `${km.toLocaleString('en-US')} km` : '';
    if (kmOut) kmOut.textContent = `${(Math.round(flight.km / 10) * 10).toLocaleString('en-US')}`;
  };
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; setFlight(); }); }, { passive: true });
  const draw = (animate) => {
    const W = host.clientWidth; const H = host.clientHeight;
    if (!W || !H) return; // hidden (display: none): keep what is drawn, redraw when it shows
    host.innerHTML = '';
    const narrow = W < 700;
    const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Project locations: ' + places.filter((p) => p.projects.length).map((p) => p.name).join(', ') }, host);
    const proj = d3.geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], box(narrow ? [-124, 16] : [-130, 10], narrow ? [62, 58] : [68, 62]));
    const path = d3.geoPath(proj);
    node('path', { d: path(d3.geoGraticule().step([15, 15])()), class: 'map-grat' }, svg);
    node('path', { d: path(land), class: 'map-land' }, svg);

    // his move: Toronto → Abu Dhabi
    const a = places.find((p) => p.id === 'gta'); const b = places.find((p) => p.id === 'auh');
    if (a && b) {
      const interp = d3.geoInterpolate([a.ll[1], a.ll[0]], [b.ll[1], b.ll[0]]);
      const line = { type: 'LineString', coordinates: Array.from({ length: 81 }, (_, i) => interp(i / 80)) };
      const d = path(line);
      node('path', { d, class: 'map-arc' }, svg);                          // the planned route, dashed
      const flown = node('path', { d, class: 'map-flown' }, svg);          // the part already flown
      const len = flown.getTotalLength();
      flown.style.strokeDasharray = `${len}`;
      const ring = node('circle', { r: 9, class: 'map-ring' }, svg);
      const plane = node('circle', { r: 4.5, class: 'map-plane' }, svg);
      const label = node('text', { 'text-anchor': 'middle', class: 'map-km' }, svg);
      const km = d3.geoDistance([a.ll[1], a.ll[0]], [b.ll[1], b.ll[0]]) * 6371.0088; // great-circle, km
      flight = { flown, len, plane, ring, label, km };
      setFlight();
    }

    places.filter((p) => p.projects.length).forEach((p, i) => {
      const [x, y] = proj([p.ll[1], p.ll[0]]);
      const g = node('g', { class: 'map-place', 'data-place': p.id }, svg);
      if (animate && !reduced) { g.style.opacity = '0'; g.style.transition = `opacity .6s ease ${0.3 + i * 0.12}s`; requestAnimationFrame(() => { g.style.opacity = '1'; }); }
      const [dx, dy] = DIR[p.label] || DIR.se;
      const lx = x + dx * (narrow ? 18 : 30); const ly = y + dy * (narrow ? 16 : 26);
      if (!narrow) node('line', { x1: x, y1: y, x2: lx, y2: ly, class: 'map-lead' }, g);
      if (p.pro) node('circle', { cx: x, cy: y, r: 11, class: 'map-ring' }, g);
      node('circle', { cx: x, cy: y, r: 4.5, class: `map-pin${p.pro ? '' : ' study'}` }, g);
      const anchor = dx > 0 ? 'start' : 'end';
      const tx = lx + dx * 6;
      if (!narrow) {
        const t1 = node('text', { x: tx, y: ly + (dy > 0 ? 10 : -12), 'text-anchor': anchor, class: 'map-label' }, g);
        t1.textContent = p.name.toLowerCase();
      }
      if (!narrow) {
        const t2 = node('text', { x: tx, y: ly + (dy > 0 ? 24 : 2), 'text-anchor': anchor, class: 'map-sub' }, g);
        t2.textContent = `${p.projects.length} sheet${p.projects.length > 1 ? 's' : ''} · ${p.coords}`;
      }
    });
  };
  draw(true);
  addEventListener('resize', debounce(() => draw(false)));

  // hovering a place card lights its pin
  document.querySelectorAll('.place[data-place]').forEach((card) => {
    const on = (v) => {
      card.classList.toggle('is-hot', v);
      host.querySelectorAll(`.map-place[data-place="${card.dataset.place}"] .map-ring, .map-place[data-place="${card.dataset.place}"] .map-pin`)
        .forEach((c) => c.setAttribute('r', v ? (c.classList.contains('map-ring') ? 16 : 6.5) : (c.classList.contains('map-ring') ? 11 : 4.5)));
    };
    card.addEventListener('pointerenter', () => on(true));
    card.addEventListener('pointerleave', () => on(false));
  });
}

export async function drawKeyplan(host, pins) {
  if (!pins || !pins.length) return;
  const { d3, land } = await load();
  const draw = () => {
    const W = host.clientWidth; const H = host.clientHeight;
    if (!W || !H) return; // hidden (a filtered-out card, a closed panel): redraw when it shows
    host.innerHTML = '';
    const lats = pins.map((p) => p[0]); const lons = pins.map((p) => p[1]);
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2; const cLon = (Math.min(...lons) + Math.max(...lons)) / 2;
    const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, host);
    const wide = host.dataset.span === 'wide';
    const dx = wide ? 26 : 16; const dy = wide ? 10 : 9;
    const proj = d3.geoMercator().fitExtent([[0, 0], [W, H]], box([cLon - dx, cLat - dy], [cLon + dx, cLat + dy]));
    const path = d3.geoPath(proj);
    node('path', { d: path(d3.geoGraticule().step([5, 5])()), class: 'map-grat' }, svg);
    node('path', { d: path(land), class: 'map-land' }, svg);
    pins.forEach(([lat, lon]) => {
      const [x, y] = proj([lon, lat]);
      node('line', { x1: 0, y1: y, x2: W, y2: y, class: 'map-lead', opacity: 0.35 }, svg);
      node('line', { x1: x, y1: 0, x2: x, y2: H, class: 'map-lead', opacity: 0.35 }, svg);
      node('circle', { cx: x, cy: y, r: 10, class: 'map-ring' }, svg);
      node('circle', { cx: x, cy: y, r: 4, class: 'map-pin' }, svg);
    });
    const n = node('text', { x: W - 12, y: 20, 'text-anchor': 'end', class: 'map-sub' }, svg);
    n.textContent = 'N ↑';
  };
  draw();
  addEventListener('resize', debounce(draw));
}
