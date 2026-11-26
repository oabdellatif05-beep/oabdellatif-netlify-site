// The drawing set: every project as an A3 sheet, ready to print or save as PDF.
import { $ } from './core.js';
import { drawKeyplan } from './atlas.js';

document.querySelectorAll('.keyplan').forEach((kp) => {
  try { drawKeyplan(kp, JSON.parse(kp.dataset.pins)); } catch (e) { /* no pins */ }
});
const btn = $('[data-print]');
if (btn) btn.addEventListener('click', () => window.print());
