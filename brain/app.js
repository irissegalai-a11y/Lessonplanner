/* אתגר המוח – ממשק. מצבים: idle (לפני התחלה, המספרים מוסתרים) → run → won / lost.
 * בלי שמירה ובלי דיווח: שום תוצאה לא נשמרת ולא נשלחת (גם לא למעקב האתר). */
(function () {
  'use strict';
  const B = window.BRAIN;
  const $ = id => document.getElementById(id);
  let SECS = 60; // נבחר במסך הפתיחה: 30 / 60 / 90 / 120 (ברירת מחדל 60)
  let LAST = 60;
  let MODE = 'static'; // 'static' | 'slow' | 'fast' – סיבוב המעגלים בזמן המשחק
  const SPEED = { static: 0, slow: 6, fast: 18 }; // מעלות לשנייה (המעגלים מסתובבים בכיוונים ומהירויות שונים)
  const RING_MUL = [1, -0.8, 0.65, -1.1];
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, rotT0 = 0; // כמה מספרים: 20 / 30 / 40 / 60 (ברירת מחדל 60)
  const URLP = new URLSearchParams(location.search);
  const GRADE = URLP.get('grade') || '6';
  const NS = 'http://www.w3.org/2000/svg';
  const board = $('board'), msg = $('msg'), nextEl = $('next'), timeEl = $('time'), barEl = $('bar'), timeBox = $('timebox'), ctrls = $('ctrls'), secsBox = $('secs'), cntBox = $('cnt'), modeBox = $('mode'), sr = $('sr');

  let state = 'idle', nodes = [], els = new Map(), want = 2, t0 = 0, timer = 0, found = 0, announced = {}, tFinal = 0;

  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const say = t => { sr.textContent = ''; setTimeout(() => { sr.textContent = t; }, 30); };
  const setMsg = (t, cls) => { msg.textContent = t; msg.className = 'hud-msg' + (cls ? ' ' + cls : ''); };

  /* ---------- ציור הלוח ---------- */
  function draw(hideNums) {
    board.textContent = '';
    const C = B.cfg(LAST);
    C.rings.forEach(r => el('circle', { class: 'guide', cx: B.CX, cy: B.CY, r: r.r }, board));
    const c = el('g', { class: 'center', 'aria-hidden': 'true' }, board);
    el('circle', { cx: B.CX, cy: B.CY, r: B.CENTER_R }, c); const ct = el('text', { x: B.CX, y: B.CY + 1 }, c); ct.textContent = '1';
    els = new Map();
    nodes.forEach(n => {
      n.a0 = Math.atan2(n.y - B.CY, n.x - B.CX); n.rad = Math.hypot(n.x - B.CX, n.y - B.CY); n.x0 = n.x; n.y0 = n.y;
      const g = el('g', { class: 'node' + (hideNums ? ' hidden' : ''), 'data-n': n.n, role: 'button', tabindex: -1, 'aria-label': hideNums ? 'מספר מוסתר' : String(n.n), 'aria-disabled': hideNums ? 'true' : 'false' }, board);
      el('circle', { cx: n.x, cy: n.y, r: C.nodeR }, g);
      const t = el('text', { x: n.x, y: n.y + 1 }, g); t.textContent = n.n;
      g._c = g.firstChild; g._t = g.lastChild; els.set(n.n, g);
    });
    board.classList.remove('over');
    board.classList.toggle('idle', !!hideNums);
  }

  /* ---------- בקרות ---------- */
  function renderCtrls() {
    ctrls.textContent = '';
    [secsBox, cntBox, modeBox].forEach(bx => bx.querySelectorAll('input').forEach(i => { i.disabled = state === 'run' || !!i.dataset.rm; }));
    const btn = (txt, cls, fn, id) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = txt; if (id) b.id = id; b.addEventListener('click', fn); ctrls.appendChild(b); return b; };
    if (state === 'idle') btn('▶ התחלת משחק', '', start, 'bStart');
    else if (state === 'run') btn('↺ איפוס', 'sec', reset, 'bReset');
    else { btn('🔄 משחק נוסף', '', start, 'bAgain'); btn('↺ איפוס', 'sec', reset, 'bReset'); }
  }

  function showTime(left) {
    const s = Math.max(0, left);
    timeEl.textContent = state === 'run' ? String(Math.ceil(s - 1e-9)) : (s % 1 === 0 ? String(s) : s.toFixed(1));
    barEl.style.transform = 'scaleX(' + Math.max(0, Math.min(1, s / SECS)) + ')';
    timeBox.classList.toggle('low', s <= 10 && state === 'run');
  }

  /* ---------- סיבוב המעגלים (המספרים נשארים ישרים וקריאים) ---------- */
  function place(elapsed) {
    const deg = SPEED[MODE] * elapsed;
    nodes.forEach(n => {
      const a = n.a0 + (deg * RING_MUL[n.ring % RING_MUL.length]) * Math.PI / 180;
      n.x = B.CX + n.rad * Math.cos(a); n.y = B.CY + n.rad * Math.sin(a);
      const g = els.get(n.n); g._c.setAttribute('cx', n.x.toFixed(1)); g._c.setAttribute('cy', n.y.toFixed(1));
      g._t.setAttribute('x', n.x.toFixed(1)); g._t.setAttribute('y', (n.y + 1).toFixed(1));
    });
  }
  function spin() {
    if (state !== 'run' || !SPEED[MODE]) return;
    place((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(spin);
  }
  function stopSpin() { cancelAnimationFrame(raf); raf = 0; }

  /* ---------- מהלך המשחק ---------- */
  function reset() {
    clearInterval(timer); stopSpin(); state = 'idle'; want = 2; found = 0; announced = {};
    nodes = B.make(null, LAST); draw(true);
    nextEl.textContent = '–'; showTime(SECS);
    setMsg('לוחצים על "התחלת משחק" ואז מוצאים את המספרים 2 עד ' + LAST + ' לפי הסדר.');
    renderCtrls(); say('המשחק אופס. לחצו על התחלת משחק.');
    const s = $('bStart'); if (s) s.focus({ preventScroll: true });
  }
  function start() {
    clearInterval(timer); stopSpin();
    nodes = B.make(null, LAST); draw(false);       // ערבוב חדש בכל סיבוב
    state = 'run'; want = 2; found = 0; announced = {};
    nextEl.textContent = want; showTime(SECS);
    setMsg('מצאו את המספרים לפי הסדר – מ-2 ועד ' + LAST + '!');
    renderCtrls();
    const first = board.querySelector('.node'); if (first) { first.tabIndex = 0; first.focus({ preventScroll: true }); }
    say('המשחק התחיל. יש ' + (SECS === 120 ? 'שתי דקות' : SECS + ' שניות') + '. מחפשים את 2.');
    t0 = performance.now();
    timer = setInterval(tick, 100);
    stopSpin(); if (SPEED[MODE] && !REDUCED) raf = requestAnimationFrame(spin);
  }
  function tick() {
    const left = SECS - (performance.now() - t0) / 1000;
    if (left <= 0) return finish(false);
    showTime(left);
    const w = Math.ceil(left);
    if ((w === 20 || w === 10 || w === 5) && !announced[w]) { announced[w] = 1; say('נשארו ' + w + ' שניות. מחפשים את ' + want + '.'); }
  }
  function finish(won) {
    clearInterval(timer); stopSpin();
    if (won) {
      tFinal = Math.min(SECS, (performance.now() - t0) / 1000);
      state = 'won'; showTime(SECS - tFinal);
      nextEl.textContent = '✓';
      const m = 'כל הכבוד! מצאתם את כל המספרים עד ' + LAST + ' תוך ' + tFinal.toFixed(1) + ' שניות.';
      setMsg('🎉 ' + m, 'win'); say(m);
    } else {
      state = 'lost'; showTime(0);
      nextEl.textContent = want;
      const m = 'הזמן נגמר. נמצאו ' + found + ' מתוך ' + (LAST - 1) + ' מספרים' + (found ? ' (עד ' + (want - 1) + ')' : '') + '. המספר הבא היה ' + want + '.';
      setMsg('⏰ ' + m, 'end'); say(m);
      const tg = els.get(want); if (tg) tg.classList.add('target');
    }
    board.classList.add('over');
    renderCtrls();
    const a = $('bAgain'); if (a) a.focus({ preventScroll: true });
  }
  function pick(n) {
    if (state !== 'run') return;
    const g = els.get(n); if (!g || g.classList.contains('found')) return;
    if (n === want) {
      g.classList.add('found'); found++; want++;
      if (want > LAST) return finish(true);
      nextEl.textContent = want;
      say('נכון. עכשיו ' + want + '.');
    } else {
      g.classList.remove('wrong'); void g.getBoundingClientRect(); g.classList.add('wrong');
      setTimeout(() => g.classList.remove('wrong'), 380);
      say('לא נכון. מחפשים את ' + want + '.'); // בלי הפחתת זמן
    }
  }

  /* ---------- קלט: מגע/עכבר + מקלדת ---------- */
  board.addEventListener('pointerdown', e => {
    const g = e.target.closest && e.target.closest('.node'); if (!g) return;
    e.preventDefault(); pick(+g.getAttribute('data-n'));
  });
  function nearest(from, dx, dy) { // הצומת הקרוב ביותר בכיוון החץ (קואורדינטות מסך)
    const f = nodes.find(n => n.n === +from.getAttribute('data-n')); let best = null, bs = 1e9;
    nodes.forEach(n => {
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

  secsBox.addEventListener('change', e => {
    const v = +e.target.value; if (state === 'run' || ![30, 60, 90, 120].includes(v)) return;
    SECS = v; if (state === 'idle') showTime(SECS);
    say('הזמן נבחר: ' + (v === 120 ? 'שתי דקות' : v + ' שניות') + '.');
  });
  modeBox.addEventListener('change', e => {
    const v = e.target.value; if (state === 'run' || !(v in SPEED)) return;
    MODE = v; say('קושי: ' + ({ static: 'מעגלים עומדים', slow: 'סיבוב איטי', fast: 'סיבוב מהיר' })[v] + '.');
  });
  if (REDUCED) { modeBox.querySelectorAll('input[value="slow"],input[value="fast"]').forEach(i => { i.disabled = true; i.dataset.rm = '1'; }); }
  cntBox.addEventListener('change', e => {
    const v = +e.target.value; if (state === 'run' || !B.CONFIGS[v]) return;
    LAST = v; reset(); say('כמות המספרים נבחרה: 2 עד ' + v + '.');
  });

  ['toSite', 'toSite2'].forEach(id => { const a = $(id); if (!a) return; a.href = 'nb6.html?grade=' + encodeURIComponent(GRADE) + '#nb-exc'; a.addEventListener('click', () => { try { sessionStorage.setItem('math-cat', 'exc'); } catch (e) { /* לא חובה */ } }); });

  window.BRAINAPP = { start, reset, pick, finish, info: () => ({ state, want, found, nodes }) };
  nodes = B.make(null, LAST); draw(true); renderCtrls(); showTime(SECS);
})();
