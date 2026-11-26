// All work (/work/): the sheet index. Filters the cards by type of work and by software,
// switches between a grid and a list, and keeps every grid row complete.

import { $, $$, reduced, ScrollTrigger, refreshSheets } from './core.js';
import { initMotion } from './motion.js';
import { drawKeyplan } from './atlas.js';

initMotion();
$$('.ix-card .keyplan').forEach((kp) => { try { drawKeyplan(kp, JSON.parse(kp.dataset.pins)); } catch (e) { /* no pins */ } });

const grid = $('[data-grid]');
const cards = $$('.ix-card', grid);
const tile = $('[data-cv]', grid);
const count = $('[data-count]');
const groupBtns = $$('[data-filter="group"] button');
const toolBtns = $$('[data-filter="tool"] button');
const viewBtns = $$('[data-view]');

const tools = (c) => c.dataset.tools.split('|');
const fits = (c, g, t) => (!g || c.dataset.group === g) && (!t || tools(c).includes(t));

// a filtered view can be shared as a link: /work/?group=A&tool=Revit
const q = new URLSearchParams(location.search);
const known = (btns, v) => btns.some((b) => b.dataset.v === v);
const state = {
  group: known(groupBtns, q.get('group')) ? q.get('group') : '',
  tool: known(toolBtns, q.get('tool')) ? q.get('tool') : '',
  view: 'grid',
};
try { if (localStorage.getItem('oa-ix-view') === 'list') state.view = 'list'; } catch (e) { /* storage off */ }
if (q.get('view') === 'list' || q.get('view') === 'grid') state.view = q.get('view');

const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;

// the résumé tile takes what is left of the last row, so the grid never ends on a half-empty row
function fill() {
  const k = state.view === 'list' ? 1 : columns();
  const n = cards.filter((c) => !c.hidden).length;
  const rest = k - (n % k);
  tile.style.gridColumn = `span ${rest}`;
}

function render() {
  cards.forEach((c) => {
    c.hidden = !fits(c, state.group, state.tool);
    $$('.ix-tools span', c).forEach((s) => s.classList.toggle('is-hit', !!state.tool && s.dataset.t === state.tool));
  });
  // each choice shows how many sheets it would leave, given the other filter; choices that leave none are off
  const mark = (btns, key, other) => btns.forEach((b) => {
    const v = b.dataset.v;
    const k = cards.filter((c) => (key === 'group' ? fits(c, v, other) : fits(c, other, v))).length;
    b.querySelector('i').textContent = k;
    b.disabled = !k && v !== state[key];
    b.setAttribute('aria-pressed', String(v === state[key]));
  });
  mark(groupBtns, 'group', state.tool);
  mark(toolBtns, 'tool', state.group);
  const shown = cards.filter((c) => !c.hidden).length;
  count.innerHTML = `<b>${shown}</b> of ${cards.length} sheets`;
  grid.classList.toggle('is-list', state.view === 'list');
  viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  fill();
  const u = new URLSearchParams();
  if (state.group) u.set('group', state.group);
  if (state.tool) u.set('tool', state.tool);
  if (state.view === 'list') u.set('view', 'list');
  history.replaceState(null, '', `${location.pathname}${u.toString() ? `?${u}` : ''}${location.hash}`);
}

function settle() {
  dispatchEvent(new Event('resize')); // key plans redraw at their new size
  ScrollTrigger.refresh();
  refreshSheets();
}

// filtering moves the cards to their new places instead of jumping (where the browser can)
function update(change) {
  const run = () => { change(); render(); };
  if (reduced || !document.startViewTransition) { run(); settle(); return; }
  const named = [...cards, tile];
  named.forEach((c) => { c.style.viewTransitionName = `ix-${c.dataset.slug || 'cv'}`; });
  document.documentElement.classList.add('ix-vt');
  const vt = document.startViewTransition(run);
  vt.finished.finally(() => {
    named.forEach((c) => { c.style.viewTransitionName = ''; });
    document.documentElement.classList.remove('ix-vt');
    settle();
  });
}

groupBtns.forEach((b) => b.addEventListener('click', () => update(() => { state.group = b.dataset.v; })));
toolBtns.forEach((b) => b.addEventListener('click', () => update(() => { state.tool = b.dataset.v; })));
viewBtns.forEach((b) => b.addEventListener('click', () => {
  if (state.view === b.dataset.view) return;
  update(() => { state.view = b.dataset.view; });
  try { localStorage.setItem('oa-ix-view', b.dataset.view); } catch (e) { /* storage off */ }
}));

let rt = 0;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fill, 120); });

render();
ScrollTrigger.refresh();
refreshSheets();
