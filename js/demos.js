// Live demos and quantity diagrams. Everything here is a schematic re-creation:
// labels and checks come from the project descriptions; no project values are shown.

import { cssVar, onTheme, whenVisible, reduced } from './core.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* ======================================================================
   Revision cloud path around a rectangle
   ====================================================================== */
function cloudPath(x, y, w, h, r = 6) {
  const pts = [];
  const side = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / (r * 1.6)));
    for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
  };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i <= pts.length; i++) {
    const [px, py] = pts[i % pts.length];
    d += ` A${r} ${r} 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  return `${d}Z`;
}

/* ======================================================================
   D-201 · AI-assisted drawing review (schematic manhole plot sheet)
   Checks named on the project page: titles, datums, chamber invert levels,
   pipe levels and slopes, opening sizes, slab clashes; cover levels vs masterplan.
   ====================================================================== */
const REVIEW_SVG = `
<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-label="Schematic precast manhole plot drawing">
  <defs>
    <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" class="ln2"/></pattern>
    <pattern id="gravel" width="6" height="4" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" class="dot"/><circle cx="4.5" cy="3" r=".45" class="dot"/></pattern>
  </defs>
  <rect x="5" y="5" width="390" height="290" class="ln"/>
  <rect x="9" y="9" width="382" height="282" class="ln2"/>
  <g class="tx-s">
    <text x="70" y="8">1</text><text x="150" y="8">2</text><text x="230" y="8">3</text><text x="310" y="8">4</text>
    <text x="2" y="80">A</text><text x="2" y="160">B</text><text x="2" y="240">C</text>
  </g>

  <!-- plan -->
  <text x="16" y="22" class="tx-b">PLAN</text><text x="44" y="22" class="tx-s">SCALE 1:20</text>
  <line x1="16" y1="26" x2="190" y2="26" class="ln2"/>
  <rect x="22" y="34" width="164" height="110" class="dash"/>
  <text x="25" y="141" class="tx-s">PLOT BOUNDARY</text>
  <path fill-rule="evenodd" d="M66 54 h60 v60 h-60 z M74 62 v44 h44 v-44 z" fill="url(#hatch)" class="ln"/>
  <circle cx="96" cy="84" r="13" class="ln"/><circle cx="96" cy="84" r="10.5" class="ln2"/>
  <path d="M74 81 C88 80 104 80 118 81 M74 89 C88 90 104 90 118 89" class="ln2"/>
  <path d="M91 106 C91 96 98 91 106 90 M101 106 C101 99 104 95 110 93" class="ln2"/>
  <line x1="22" y1="80" x2="66" y2="80" class="ln"/><line x1="22" y1="89" x2="66" y2="89" class="ln"/>
  <line x1="126" y1="79" x2="186" y2="79" class="ln"/><line x1="126" y1="90" x2="186" y2="90" class="ln"/>
  <line x1="91" y1="114" x2="91" y2="144" class="ln"/><line x1="101" y1="114" x2="101" y2="144" class="ln"/>
  <path d="M36 84.5 h10 m-3 -2 l3 2 l-3 2 M146 84.5 h10 m-3 -2 l3 2 l-3 2 M96 136 v-9 m-2 3 l2 -3 l2 3" class="ln"/>
  <text x="25" y="76" class="tx-s">IN · Ø200 uPVC</text>
  <text x="140" y="75" class="tx-s">OUT · Ø250 uPVC</text>
  <text x="104" y="131" class="tx-s">GT · Ø150</text>
  <line x1="106" y1="74" x2="128" y2="60" class="ln2"/><text x="129" y="59" class="tx-s">COVER Ø600 · D400</text>
  <line x1="66" y1="122" x2="126" y2="122" class="ln2"/><path d="M64 124 l4 -4 M124 124 l4 -4" class="ln"/>
  <line x1="66" y1="118" x2="66" y2="126" class="ln2"/><line x1="126" y1="118" x2="126" y2="126" class="ln2"/>
  <text x="89" y="120" class="tx-s">1500</text>
  <line x1="96" y1="38" x2="96" y2="50" class="dash"/><line x1="96" y1="118" x2="96" y2="126" class="dash"/>
  <circle cx="96" cy="36" r="3.4" class="ln"/><text x="94.6" y="37.8" class="tx-s">A</text>
  <circle cx="174" cy="46" r="6" class="ln2"/><path d="M174 39 l2.6 8 l-2.6 -1.6 l-2.6 1.6 z" class="solid"/><text x="172.6" y="58" class="tx-s">N</text>
  <text x="84" y="150" class="tx">MH-01</text>

  <!-- section -->
  <text x="204" y="22" class="tx-b">SECTION A–A</text><text x="262" y="22" class="tx-s">SCALE 1:20</text>
  <line x1="204" y1="26" x2="388" y2="26" class="ln2"/>
  <rect x="200" y="66" width="186" height="116" fill="url(#hatch)" opacity=".32"/>
  <rect x="262" y="66" width="60" height="104" class="paper"/>
  <line x1="200" y1="66" x2="386" y2="66" class="ln"/>
  <text x="203" y="63" class="tx-s">FGL</text>
  <path d="M236 66 L244 184 H340 L348 66" class="dash"/>
  <text x="203" y="190" class="tx-s">EXCAVATION</text>
  <path d="M252 74 V170 H262 V74 Z M322 74 V170 H332 V74 Z" class="solid"/>
  <path d="M252 104 h10 M322 104 h10 M252 138 h10 M322 138 h10" class="ln"/>
  <rect x="244" y="58" width="96" height="8" class="solid"/>
  <rect x="280" y="58" width="24" height="8" class="paper"/><rect x="280" y="58" width="24" height="8" class="ln" fill="none"/>
  <rect x="246" y="170" width="92" height="9" class="solid"/>
  <rect x="242" y="179" width="100" height="5" fill="url(#gravel)" class="ln2"/>
  <path d="M262 162 L284 154 M322 162 L300 154 M284 154 Q292 160 300 154" class="ln"/>
  <path d="M262 84 h4 M262 96 h4 M262 108 h4 M262 120 h4 M262 132 h4" class="ln"/>
  <circle cx="257" cy="146" r="7" class="ln"/><circle cx="327" cy="150" r="7" class="ln"/>
  <path d="M200 139 L250 143 M200 149 L250 153" class="ln2"/>
  <path d="M334 147 L386 151 M334 157 L386 161" class="ln2"/>
  <line x1="226" y1="66" x2="226" y2="170" class="ln2"/><path d="M224 68 l4 -4 M224 172 l4 -4" class="ln"/>
  <text x="222" y="128" class="tx-s" transform="rotate(-90 222 128)">1550</text>
  <path d="M348 50 l-4 -6 h8 z" class="solid"/><line x1="340" y1="50" x2="380" y2="50" class="ln2"/><text x="342" y="45" class="tx">CL +2.450</text>
  <path d="M352 166 l-4 -6 h8 z" class="solid"/><line x1="344" y1="166" x2="384" y2="166" class="ln2"/><text x="346" y="176" class="tx">IL +0.900</text>
  <text x="203" y="134" class="tx-s">IL +0.980</text>
  <text x="352" y="140" class="tx">SLOPE 1:80</text><line x1="352" y1="143" x2="384" y2="146" class="ln2"/>
  <text x="270" y="52" class="tx">OPENING 600</text>
  <text x="268" y="196" class="tx-s">BLINDING + BEDDING</text>
  <line x1="200" y1="204" x2="386" y2="204" class="dash"/><text x="203" y="210" class="tx-s">DATUM +0.000</text>

  <!-- schedule -->
  <text x="16" y="162" class="tx-b">MANHOLE SCHEDULE</text>
  <rect x="16" y="166" width="174" height="48" class="ln"/>
  <path d="M16 178 h174 M16 190 h174 M16 202 h174 M46 166 v48 M78 166 v48 M110 166 v48 M142 166 v48 M168 166 v48" class="ln2"/>
  <g class="tx-s">
    <text x="19" y="174">MH</text><text x="49" y="174">CL</text><text x="81" y="174">IL IN</text><text x="113" y="174">IL OUT</text><text x="145" y="174">DEPTH</text><text x="171" y="174">Ø</text>
    <text x="19" y="186">MH-01</text><text x="49" y="186">2.450</text><text x="81" y="186">0.980</text><text x="113" y="186">0.900</text><text x="145" y="186">1.55</text><text x="171" y="186">250</text>
    <text x="19" y="198">MH-02</text><text x="49" y="198">2.410</text><text x="81" y="198">1.120</text><text x="113" y="198">1.060</text><text x="145" y="198">1.35</text><text x="171" y="198">200</text>
    <text x="19" y="210">GT-01</text><text x="49" y="210">2.460</text><text x="81" y="210">—</text><text x="113" y="210">1.240</text><text x="145" y="210">0.60</text><text x="171" y="210">150</text>
  </g>

  <!-- notes -->
  <text x="16" y="228" class="tx-b">NOTES</text>
  <line x1="16" y1="232" x2="190" y2="232" class="ln2"/>
  <g class="tx-s">
    <text x="16" y="242">1. LEVELS IN METRES ABOVE PROJECT DATUM.</text>
    <text x="16" y="251">2. DIMENSIONS IN MILLIMETRES UNLESS NOTED.</text>
    <text x="16" y="260">3. PRECAST UNITS TO MANUFACTURER'S DETAILS.</text>
    <text x="16" y="269">4. COVER LEVELS TO SUIT LANDSCAPE LEVELS.</text>
    <text x="16" y="278">5. READ WITH THE MEP UNDERGROUND LAYOUT.</text>
  </g>

  <!-- title block -->
  <rect x="232" y="216" width="156" height="70" class="ln"/>
  <path d="M232 230 h156 M232 248 h156 M232 266 h156 M330 216 v70" class="ln2"/>
  <text x="236" y="225" class="tx-s">PROJECT · VILLA PLOT</text><text x="334" y="225" class="tx-s">REV B</text>
  <text x="236" y="242" class="tx-b">PLOT DRAWING</text><text x="334" y="241" class="tx-s">SCALE 1:20</text>
  <text x="236" y="259" class="tx">PRECAST MANHOLE · CIVIL</text><text x="334" y="259" class="tx-s">A3</text>
  <text x="236" y="278" class="tx-s">DRAWN · CHECKED · APPROVED</text><text x="334" y="279" class="tx-b">C-MH-000</text>
  <g class="clouds"></g>
</svg>`;

// x positions are where the scan line reveals each finding
const CHECKS = [
  { x: 0.62, ok: true, t: 'title', s: 'consistent across the sheet set' },
  { x: 0.68, ok: false, t: 'chamber invert level', s: 'differs from the MEP underground plan', cloud: [340, 158, 48, 22] },
  { x: 0.72, ok: false, t: 'pipe slope', s: 'differs from the MEP underground plan', cloud: [346, 131, 42, 20] },
  { x: 0.74, ok: false, t: 'opening size', s: 'does not match the pipe it serves', cloud: [264, 42, 50, 28] },
  { x: 0.78, ok: true, t: 'datum', s: 'matches the excavation drawing' },
  { x: 0.82, ok: true, t: 'schedule', s: 'agrees with the plan and section' },
  { x: 0.84, ok: true, t: 'slab clash', s: 'none found' },
  { x: 0.88, ok: false, t: 'cover level', s: 'differs from the landscape masterplan', cloud: [336, 35, 50, 21] },
];

export function initReview(stage) {
  if (!stage) return;
  const sheet = stage.querySelector('.review-sheet');
  sheet.insertAdjacentHTML('beforeend', REVIEW_SVG);
  const clouds = sheet.querySelector('.clouds');
  const scan = sheet.querySelector('.scan');
  const list = stage.querySelector('[data-r="list"]');
  const status = stage.querySelector('[data-r="status"]');
  const count = stage.querySelector('[data-r="count"]');
  const btn = stage.parentElement.querySelector('[data-run]');
  let running = false;

  const run = async () => {
    if (running) return;
    running = true; btn.disabled = true;
    clouds.innerHTML = ''; list.innerHTML = '';
    status.textContent = 'checking…'; count.textContent = '—';
    const W = sheet.clientWidth;
    scan.style.opacity = '1';
    const t0 = performance.now(); const dur = reduced ? 1 : 2200;
    let next = 0; let fails = 0; let n = 0;
    await new Promise((resolve) => {
      const step = (now) => {
        const u = clamp01((now - t0) / dur);
        scan.style.transform = `translateX(${u * W}px)`;
        while (next < CHECKS.length && u >= (next + 1) / (CHECKS.length + 1)) {
          const c = CHECKS[next++];
          const li = document.createElement('li');
          li.className = c.ok ? 'ok' : 'x';
          if (!c.ok) {
            fails++; n++;
            const [x, y, w, h] = c.cloud;
            const p = document.createElementNS(NS, 'path');
            p.setAttribute('d', cloudPath(x, y, w, h, 4.5));
            p.setAttribute('class', 'cloud');
            const len = 420;
            p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
            p.style.transition = 'stroke-dashoffset .8s cubic-bezier(.2,.7,.1,1)';
            const tri = document.createElementNS(NS, 'g');
            tri.innerHTML = `<path d="M${x - 2} ${y - 1} l6 -10 l6 10 z" class="delta"/><text x="${x + 1.6}" y="${y - 2.6}" class="delta-t">${n}</text>`;
            clouds.append(p, tri);
            requestAnimationFrame(() => { p.style.strokeDashoffset = '0'; });
            li.innerHTML = `<span class="ic">△${n}</span><span><b>${c.t}</b>${c.s}</span>`;
          } else {
            li.innerHTML = `<span class="ic">✓</span><span><b>${c.t}</b>${c.s}</span>`;
          }
          list.appendChild(li);
          requestAnimationFrame(() => li.classList.add('is-in'));
          count.textContent = String(fails);
        }
        if (u < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
    scan.style.opacity = '0';
    status.textContent = `done · ${fails} to fix`;
    btn.textContent = 'run again';
    btn.disabled = false; running = false;
  };
  btn.addEventListener('click', run);
}

/* ======================================================================
   D-201 · Agentic delivery: the daily sweep (schematic re-creation)
   Generic emails, not project correspondence. The agent that owns each one turns it into
   log entries, to-dos and drafts. Nothing is sent: drafts wait for review.
   ====================================================================== */
const MAIL = [
  { from: 'glazing subcontractor', subj: 'shower partition shop drawings, rev B', agent: 'sd',
    log: 'shower partitions · SD rev B received', todo: 'review rev B against the IFC set' },
  { from: 'MEP subcontractor', subj: 'revised underground drainage layout', agent: 'manholes',
    log: 'MEP underground · revised layout filed', todo: 're-check the manholes it touches' },
  { from: 'consultant', subj: 'RFI response · staircase wall', agent: 'sweep',
    log: 'RFI closed · staircase wall', todo: 'pass the change to MEP, ceilings and marble', draft: 'heads-up to the three trades' },
  { from: 'site engineer', subj: 'level question at a villa plot', agent: 'sweep',
    todo: 'settle it on the next site visit', draft: 'reply · on site tomorrow morning' },
  { from: 'joinery subcontractor', subj: 'wardrobe and vanity shop drawings', agent: 'flow80',
    log: 'flow 80 · joinery SDs received', todo: 'review wardrobes and vanities' },
  { from: 'aluminium subcontractor', subj: 'chasing a submittal status', agent: 'sd',
    log: 'aluminium · status chased', draft: 'status reply with the latest comments' },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function initAgents(stage) {
  if (!stage) return;
  const wrap = stage.parentElement;
  const btn = wrap.querySelector('[data-run]');
  const q = (k) => stage.querySelector(`[data-a="${k}"]`);
  const inbox = q('inbox'); const left = q('left'); const status = q('status');
  const lists = { log: q('log'), todo: q('todo'), draft: q('draft') };
  const counts = { log: q('n-log'), todo: q('n-todo'), draft: q('n-draft') };
  const crew = [...stage.querySelectorAll('.ag-crew li')];
  let timers = []; let running = false; let ran = false;

  const item = (html) => { const x = document.createElement('li'); x.innerHTML = html; return x; };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const reset = () => {
    timers.forEach(clearTimeout); timers = [];
    inbox.innerHTML = '';
    MAIL.forEach((m) => { const x = item(`<span class="mono dim-text">${esc(m.from)}</span><b>${esc(m.subj)}</b>`); x.className = 'is-in'; inbox.appendChild(x); });
    Object.values(lists).forEach((l) => { l.innerHTML = ''; });
    Object.values(counts).forEach((c) => { c.textContent = '0'; });
    crew.forEach((c) => c.classList.remove('is-on', 'is-done'));
    left.textContent = `${MAIL.length} unread`;
    status.textContent = 'idle';
  };
  const add = (k, text) => {
    const x = item(esc(text));
    lists[k].prepend(x);
    while (lists[k].children.length > 3) lists[k].lastElementChild.remove();
    counts[k].textContent = String(+counts[k].textContent + 1);
    void x.offsetWidth; // commit the hidden state, so the entry transitions in
    x.classList.add('is-in');
  };
  const step = (i, gap) => {
    const m = MAIL[i];
    crew.forEach((c) => c.classList.toggle('is-on', c.dataset.agent === m.agent));
    inbox.children[i].classList.add('is-read');
    status.textContent = `reading ${i + 1} of ${MAIL.length}`;
    left.textContent = `${MAIL.length - i - 1} unread`;
    if (m.log) add('log', m.log);
    if (m.todo) later(() => add('todo', m.todo), gap);
    if (m.draft) later(() => add('draft', m.draft), gap * 2);
  };
  const finish = () => {
    crew.forEach((c) => { c.classList.remove('is-on'); c.classList.add('is-done'); });
    status.textContent = `done · ${MAIL.filter((m) => m.draft).length} drafts waiting · nothing sent`;
    running = false;
    btn.disabled = false;
    btn.textContent = 'run it again';
  };
  const run = () => {
    if (running) return;
    reset(); running = true; ran = true; btn.disabled = true;
    if (reduced) { MAIL.forEach((_, i) => step(i, 0)); later(finish, 60); return; }
    MAIL.forEach((_, i) => later(() => step(i, 200), 450 + i * 850));
    later(finish, 450 + MAIL.length * 850 + 450);
  };
  reset();
  btn.addEventListener('click', run);
  whenVisible(stage, () => { if (!ran) run(); }, '0px 0px -30% 0px');
}
