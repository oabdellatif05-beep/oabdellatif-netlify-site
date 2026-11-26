// Résumé and other simple pages: shared behaviour + the print button.
import { $, $$ } from './core.js';
import { initMotion } from './motion.js';

initMotion();
const print = $('[data-print]');
if (print) print.addEventListener('click', () => window.print());

// /resume/?pdf is how build.py prints the PDF from a temporary local address:
// write the page's own links with the real domain, so they still work inside the file.
if (new URLSearchParams(location.search).has('pdf')) {
  $$('a[href^="/"]').forEach((a) => a.setAttribute('href', `https://oabdellatif.com${a.getAttribute('href')}`));
}
