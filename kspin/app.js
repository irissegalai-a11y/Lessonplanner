/* כפולות במעגלים – ממשק. מסכים: setup (בחירה) → countdown → run → won / lost.
 * בלי שמירה ובלי דיווח: שום בחירה או תוצאה לא נשמרות ולא נשלחות (גם לא למעקב האתר). */
(function () {
  'use strict';
  const K = window.KSPIN;
  const $ = id => document.getElementById(id);
  const URLP = new URLSearchParams(location.search);
  const GRADE = URLP.get('grade') || '6';
  const NS = 'http://www.w3.org/2000/svg';
  const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const board = $('board'), msg = $('msg'), goal = $('goal'), timeEl = $('time'), barEl = $('bar'), timeBox = $('timebox'), progBar = $('progBar'),
    ctrls = $('ctrls'), sr = $('sr'), setup = $('setup'), play = $('play'), summary = $('summary'), countEl = $('count'), startBtn = $('bStart'), hint = $('startHint');

  // בחירות. הלוח לא נבחר מראש; הרמה והזמן – ברירות מחדל (תרגול, 60 שניות)
  const S = { table: 0, level: 'practice', secs: 60 };
  let state = 'setup', G = null, els = new Map(), found = new Set(), wrong = 0, t0 = 0, timer = 0, raf = 0, announced = {}, tFinal = 0;
  let spinOn = !REDUCED, rot = 0, lastFrame = 0, cdTimer = 0;

  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const say = t => { sr.textContent = ''; setTimeout(() => { sr.textContent = t; }, 30); };
  const setMsg = (t, cls) => { msg.textContent = t; msg.className = 'hud-msg' + (cls ? ' ' + cls : ''); };
  const secsTxt = s => s === 60 ? 'דקה אחת' : s + ' שניות';

  /* ---------- מסך הבחירה ---------- */
  function buildSetup() {
    const box = $('tblChips');
    K.TABLES.forEach(t => {
      const lb = document.createElement('label');
      lb.innerHTML = '<input type="radio" name="tbl" value="' + t + '"><span dir="ltr">' + t + '</span>';
      lb.querySelector('span').setAttribute('aria-label', 'לוח ' + t);
      box.appendChild(lb);
    });
    box.addEventListener('change', e => { S.table = +e.target.value; refreshSetup(); say('נבחר לוח ' + S.table + '.'); });
    $('lvBox').addEventListener('change', e => { S.level = e.target.value; refreshSetup(); });
    $('secBox').addEventListener('change', e => { S.secs = +e.target.value; refreshSetup(); });
    startBtn.addEventListener('click', () => { if (S.table) start(); });
    refreshSetup();
  }
  function listTxt(a) { return a.length > 6 ? a.slice(0, 3).join(', ') + ' … ' + a[a.length - 1] : a.join(', '); }
  function refreshSetup() {
    const t = S.table;
    startBtn.disabled = !t;
    hint.textContent = t ? 'לוח ' + t + ' · ' + K.LEVELS[S.level].name + ' · ' + secsTxt(S.secs) : 'בחרו לוח כפל כדי להתחיל.';
    if (t) {
      const P = K.targetsOf(t, 'practice'), E = K.targetsOf(t, 'extended');
      $('lvDescP').innerHTML = 'המספרים 1 עד ' + K.rangeTop(t, 'practice') + '. מוצאים ' + P.length + ' כפולות: <span dir="ltr">' + listTxt(P) + '</span>';
      $('lvDescE').innerHTML = 'המספרים 1 עד 60. מוצאים ' + E.length + ' כפולות: <span dir="ltr">' + listTxt(E) + '</span>';
    }
  }

  /* ---------- ציור הלוח ---------- */
  function draw() {
    board.textContent = '';
    G.rings.forEach(r => el('circle', { class: 'guide', cx: K.CX, cy: K.CY, r: r.r }, board));
    els = new Map();
    G.nodes.forEach(n => {
      const g = el('g', { class: 'node', 'data-n': n.n, role: 'button', tabindex: -1, 'aria-label': String(n.n) }, board);
      el('circle', { cx: n.x.toFixed(1), cy: n.y.toFixed(1), r: G.R }, g);
      const fs = String(n.n).length >= 3 ? G.R * 0.72 : Math.min(30, G.R * 0.92);
      const t = el('text', { x: n.x.toFixed(1), y: (n.y + 1).toFixed(1), 'font-size': fs.toFixed(1) }, g); t.textContent = n.n;
      g._c = g.firstChild; g._t = g.lastChild; els.set(n.n, g);
    });
    board.classList.remove('over');
  }
  function place(t) {
    G.nodes.forEach(n => {
      const p = K.at(n, G.rings[n.ring], t); n.x = p.x; n.y = p.y;
      const g = els.get(n.n); g._c.setAttribute('cx', p.x.toFixed(1)); g._c.setAttribute('cy', p.y.toFixed(1));
      g._t.setAttribute('x', p.x.toFixed(1)); g._t.setAttribute('y', (p.y + 1).toFixed(1)); // רק מזיזים – הספרות לא מסתובבות ונשארות ישרות
    });
  }
  function frame(now) {
    if (state !== 'run') return;
    if (spinOn) { rot += (now - lastFrame) / 1000; place(rot); }
    lastFrame = now; raf = requestAnimationFrame(frame);
  }
  const stopFrames = () => { cancelAnimationFrame(raf); raf = 0; };

  /* ---------- בקרות ---------- */
  function btn(txt, cls, fn, id) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = txt; if (id) b.id = id; b.addEventListener('click', fn); ctrls.appendChild(b); return b; }
  function renderCtrls() {
    ctrls.textContent = '';
    if (state === 'run' || state === 'countdown') {
      const p = btn(spinOn ? '⏸ עצירת הסיבוב' : '▶ הפעלת הסיבוב', 'sec', toggleSpin, 'bSpin'); p.setAttribute('aria-pressed', String(!spinOn));
      btn('→ חזרה לבחירה', 'sec', backToSetup, 'bBack');
    } else if (state === 'won' || state === 'lost') {
      btn('🔄 משחק נוסף', '', () => start(), 'bAgain');
      btn('📋 לוח כפל אחר', 'sec', backToSetup, 'bOther');
    }
  }
  function toggleSpin() {
    spinOn = !spinOn; renderCtrls(); const b = $('bSpin'); if (b) b.focus({ preventScroll: true });
    say(spinOn ? 'הסיבוב חזר.' : 'הסיבוב נעצר. הזמן ממשיך.');
  }
  function showTime(left) {
    const s = Math.max(0, left);
    timeEl.textContent = state === 'run' || state === 'countdown' ? String(Math.ceil(s - 1e-9)) : (s % 1 === 0 ? String(s) : s.toFixed(1));
    barEl.style.transform = 'scaleX(' + Math.max(0, Math.min(1, s / S.secs)) + ')';
    timeBox.classList.toggle('low', s <= 10 && state === 'run');
  }
  const nextT = () => G.targets.slice().sort((a, b) => a - b)[found.size];
  function showNext() { const n = nextT(); goal.textContent = 'כפולות של ' + S.table + ' לפי הסדר – הבאה: ' + (n === undefined ? '' : n); }
  function showProg() { progBar.style.transform = 'scaleX(' + (found.size / G.targets.length) + ')'; }

  /* ---------- מהלך המשחק ---------- */
  function backToSetup() {
    clearInterval(timer); clearTimeout(cdTimer); stopFrames(); state = 'setup';
    play.hidden = true; setup.hidden = false; summary.hidden = true;
    const ch = document.querySelector('#tblChips input:checked'); if (ch) ch.focus({ preventScroll: true }); else startBtn.focus({ preventScroll: true });
    refreshSetup(); say('חזרה לבחירה.');
    window.scrollTo(0, 0);
  }
  function start() {
    clearInterval(timer); clearTimeout(cdTimer); stopFrames();
    G = K.make(S.table, S.level);                  // ערבוב חדש בכל סיבוב
    found = new Set(); wrong = 0; announced = {}; rot = 0;
    setup.hidden = true; play.hidden = false; summary.hidden = true;
    draw(); board.classList.add('cd');
    showNext();
    setMsg('לוחצים על הכפולות של ' + S.table + ' לפי הסדר, מהקטנה לגדולה.');
    state = 'countdown'; showTime(S.secs); showProg(); renderCtrls();
    window.scrollTo(0, 0);
    say('לוח ' + S.table + ', ' + secsTxt(S.secs) + '. מוצאים את כל הכפולות של ' + S.table + '. המשחק מתחיל בעוד שלוש שניות.');
    let c = 3; countEl.hidden = false; countEl.textContent = c;
    const tickCd = () => { c--; if (c > 0) { countEl.textContent = c; cdTimer = setTimeout(tickCd, 800); } else go(); };
    cdTimer = setTimeout(tickCd, 800);
  }
  function go() {
    countEl.hidden = true; board.classList.remove('cd');
    state = 'run'; t0 = performance.now(); lastFrame = t0;
    const first = board.querySelector('.node'); if (first) first.tabIndex = 0;
    setMsg('לחצו על כל הכפולות של ' + S.table + '!');
    say('התחלנו! מחפשים כפולות של ' + S.table + '.');
    timer = setInterval(tick, 100); raf = requestAnimationFrame(frame);
  }
  function tick() {
    const left = S.secs - (performance.now() - t0) / 1000;
    if (left <= 0) return finish(false);
    showTime(left);
    const w = Math.ceil(left);
    if ((w === 20 || w === 10 || w === 5) && !announced[w] && w < S.secs) { announced[w] = 1; say('נשארו ' + w + ' שניות. נמצאו ' + found.size + ' מתוך ' + G.targets.length + '.'); }
  }
  function summaryHTML(won) {
    const m = G.targets, ok = found.size;
    const items = m.map((v, i) => '<li class="' + (found.has(v) ? 'ok' : 'no') + '"><small>' + S.table + ' × ' + (i + 1) + '</small>' + (found.has(v) ? '✓ ' : '✗ ') + v + '</li>').join('');
    const head = won ? '🎉 כל הכבוד!' : '⏰ הזמן נגמר';
    const line = won ? 'מצאתם את כל ' + m.length + ' הכפולות של ' + S.table + ' תוך ' + tFinal.toFixed(1) + ' שניות.' : 'מצאתם ' + ok + ' מתוך ' + m.length + ' כפולות של ' + S.table + '.';
    const w = wrong ? ' לחיצות על מספרים שאינם כפולות: ' + wrong + '.' : (won ? ' בלי אף לחיצה שגויה!' : '');
    return '<h2>' + head + '</h2><p>' + line + w + '</p>' + (won ? '' : '<p>הכפולות שחסרות מסומנות במסגרת מקווקווה על הלוח.</p>') +
      '<ul class="mlist" aria-label="הכפולות של ' + S.table + '">' + items + '</ul>';
  }
  function finish(won) {
    clearInterval(timer); stopFrames();
    if (won) { tFinal = Math.min(S.secs, (performance.now() - t0) / 1000); state = 'won'; showTime(S.secs - tFinal); }
    else { state = 'lost'; showTime(0); }
    G.targets.forEach(v => { if (!found.has(v)) { const g = els.get(v); if (g && !won) g.classList.add('missed'); } });
    if (!won) els.forEach((g, n) => { if (!found.has(n) && !g.classList.contains('missed')) g.classList.add('dim'); });
    board.classList.add('over');
    const m = won ? 'כל הכבוד! מצאתם את כל הכפולות של ' + S.table + ' תוך ' + tFinal.toFixed(1) + ' שניות.' : 'הזמן נגמר. נמצאו ' + found.size + ' מתוך ' + G.targets.length + ' כפולות של ' + S.table + '.';
    setMsg((won ? '🎉 ' : '⏰ ') + m, won ? 'win' : 'end'); say(m);
    summary.innerHTML = summaryHTML(won); summary.hidden = false;
    renderCtrls();
    const a = $('bAgain'); if (a) a.focus({ preventScroll: true });
    summary.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
  }
  function pick(n) {
    if (state !== 'run') return;
    const g = els.get(n); if (!g || found.has(n)) return;
    if (n === nextT()) {
      found.add(n); g.classList.add('found'); g.setAttribute('aria-label', n + ', נמצא'); showProg();
      if (found.size === G.targets.length) return finish(true);
      showNext();
      say('נכון. נמצאו ' + found.size + ' מתוך ' + G.targets.length + '.');
    } else {
      wrong++;
      g.classList.remove('wrong'); void g.getBoundingClientRect(); g.classList.add('wrong');
      setTimeout(() => g.classList.remove('wrong'), 380);
      say(n % S.table === 0 ? n + ' היא כפולה, אבל לא הבאה בסדר. הבאה: ' + nextT() + '.' : n + ' אינו כפולה של ' + S.table + '.'); // בלי הפחתת זמן
    }
  }

  /* ---------- קלט: מגע/עכבר (הצומת הקרוב לנקודת המגע – נוח גם כשהמעגלים נעים) + מקלדת ---------- */
  board.addEventListener('pointerdown', e => {
    if (state !== 'run') return;
    const rc = board.getBoundingClientRect(), side = Math.min(rc.width, rc.height), sc = K.SIZE / side;
    const x = (e.clientX - (rc.left + (rc.width - side) / 2)) * sc, y = (e.clientY - (rc.top + (rc.height - side) / 2)) * sc;
    let best = null, bd = 1e9;
    G.nodes.forEach(n => { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; } });
    if (best && bd <= G.R + 4) { e.preventDefault(); pick(best.n); }
  });
  function nearest(from, dx, dy) { // הצומת הקרוב ביותר בכיוון החץ (קואורדינטות מסך)
    const f = G.nodes.find(n => n.n === +from.getAttribute('data-n')); let best = null, bs = 1e9;
    G.nodes.forEach(n => {
      if (n === f) return; const vx = n.x - f.x, vy = n.y - f.y, along = vx * dx + vy * dy; if (along <= 1) return;
      const side = Math.abs(vx * dy - vy * dx), score = Math.hypot(vx, vy) + side * 1.5; if (score < bs) { bs = score; best = n; }
    });
    return best && els.get(best.n);
  }
  board.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('.node'); if (!g || state !== 'run') return;
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (D) { e.preventDefault(); const t = nearest(g, D[0], D[1]); if (t) { g.tabIndex = -1; t.tabIndex = 0; t.focus({ preventScroll: true }); } }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(+g.getAttribute('data-n')); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'run') tick(); });

  ['toSite', 'toSite2'].forEach(id => { const a = $(id); if (!a) return; a.href = 'nb6.html?grade=' + encodeURIComponent(GRADE) + '#g-games'; });

  window.KSPINAPP = { start, pick, finish, backToSetup, S, info: () => ({ state, G, found: [...found], wrong, spinOn }) };
  buildSetup();
})();
