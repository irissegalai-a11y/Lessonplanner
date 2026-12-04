/* מתרגלים במשחק – צפיפות מספרים עשרוניים (כיתה ו', נושא decDense, 4.12, איריס)
 * משחק קצר (10 משימות) שממשיך את ההדגמה: לוח המאה והישר שנמתח. דמות מקורית – "נְקוּדִי", נקודה עשרונית קטנה.
 * סוגי משימות: pick בחירת מספר שבין שניים · drag גרירת מספר למקומו על הישר · zoom בחירת שנתה אחרי שהקטע נמתח
 *   · between מספר נוסף בין שני מספרים (כשאחד כבר נמצא) · grid משבצת שנפתחת לרצועות – כמה צבוע.
 * רמות: 1 עשיריות → מאיות, 2 מאיות → אלפיות, 3 "צמודים" עם מעבר (0.39 ו-0.4, 2.99 ו-3).
 * טעות → רמז שמכוון לחשיבה (גם חזותי) וניסיון נוסף; התשובה מוצגת רק אחרי שני רמזים.
 * החלק העליון (DNG) – תוכן בלבד, עובד גם ב-node (בדיקה: tests/suites/dense-game.test.js). */
(function (root) {
  'use strict';
  // ---------- תוכן ----------
  // מספר = { k, p }: k יחידות של 10^-p
  const ds = (k, p, pad) => {
    const u = 10 ** p, w = Math.floor(k / u), r = String(k % u).padStart(p, '0'), t = pad ? r : r.replace(/0+$/, '');
    return t ? `${w}.${t}` : String(w);
  };
  const at = (n, P) => n.k * 10 ** (P - n.p); // אותו מספר ביחידות של 10^-P (P ≥ p)
  const mk = (k, p) => ({ k, p, s: ds(k, p) });
  const between = (x, a, b) => { const P = Math.max(x.p, a.p, b.p); return at(a, P) < at(x, P) && at(x, P) < at(b, P); };
  const same = (x, y) => { const P = Math.max(x.p, y.p); return at(x, P) === at(y, P); };
  // קטע "צמוד" לפי רמה: A, B עם p ספרות, והמספרים שביניהם עם p+1 ספרות
  function gap(lv, rnd) {
    const R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    let p, k;
    if (lv === 1) { p = 1; k = R(0, 1) * 10 + R(1, 8); }
    else if (lv === 2) { p = 2; do { k = R(0, 2) * 100 + R(11, 88); } while (k % 10 === 9 || k % 10 === 0); }
    else {
      // "צמודים" עם מעבר: 0.39 ו-0.4 · 1.59 ו-1.6 · 2.99 ו-3 (בלי 4 ספרות אחרי הנקודה – איריס 30.11: גבוה מדי)
      p = 2; k = R(0, 2) === 0 ? R(1, 4) * 100 - 1 : R(0, 3) * 100 + R(1, 9) * 10 - 1;
    }
    return { A: mk(k, p), B: mk(k + 1, p), p, k };
  }
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KINDS = { 1: ['pick', 'drag', 'zoom', 'between'], 2: ['pick', 'grid', 'drag', 'zoom', 'between'], 3: ['pick', 'drag', 'between', 'zoom'] };
  function make(lv, kind, rnd = Math.random) {
    const R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const g = gap(lv, rnd), { A, B, p, k } = g, P = p + 1;
    const inn = h => mk(k * 10 + h, P);
    if (kind === 'pick') {
      const h = R(1, 9), ok = inn(h);
      const cand = [
        { n: mk((k + 1) * 10 + h, P), why: 'big' },                       // אחרי B
        k >= 1 ? { n: mk((k - 1) * 10 + h, P), why: 'small' } : null,      // לפני A
        { n: mk(k * 10 + h, P + 1), why: 'shift' },                         // ספרה זזה (0.0455)
        { n: mk(k * 100 + 10 + h, P + 1), why: 'ok2' },                     // עוד מספר בקטע – רק כבדיקה (לא נכנס)
        lv === 3 ? { none: true, s: 'אין מספר ביניהם', why: 'none' } : null
      ].filter(c => c && c.why !== 'ok2' && (c.none || (!between(c.n, A, B) && !same(c.n, ok) && c.n.k > 0)));
      const ds2 = [];
      for (const c of cand) if (!ds2.some(d => !d.none && !c.none && same(d.n, c.n))) ds2.push(c);
      const opts = shuffle([{ n: ok, ok: true }, ...ds2.slice(0, 3)], rnd);
      return { kind, lv, A, B, p, P, ok, opts };
    }
    if (kind === 'drag') { const h = R(1, 9); return { kind, lv, A, B, p, P, t: inn(h), h }; }
    if (kind === 'zoom') {
      // הישר הגדול: הקטע שמכיל את A–B ביחידות של 10^-(p-1) … ובו A–B; אחרי ההגדלה בוחרים שנתה
      const h = R(1, 9), lo = Math.floor(k / 10) * 10;
      return { kind, lv, A, B, p, P, t: inn(h), h, top: { lo: mk(lo, p), hi: mk(lo + 10, p) } };
    }
    if (kind === 'between') { const m = inn(5); return { kind, lv, A, B, p, P, m }; }
    if (kind === 'grid') {
      const c = R(21, 88), n = R(1, 9), ok = mk(c * 10 + n, 3);
      const cand = [mk(c + n, 2), mk(c * 100 + n, 4), mk(n * 100 + c, 3), mk(c + 1, 2)]
        .filter((x, i, a) => !same(x, ok) && a.findIndex(y => same(x, y)) === i);
      const why = ['hund', 'tiny', 'swap', 'round'];
      const opts = shuffle([{ n: ok, ok: true }, ...cand.slice(0, 3).map(x => ({ n: x, why: why[[mk(c + n, 2), mk(c * 100 + n, 4), mk(n * 100 + c, 3), mk(c + 1, 2)].findIndex(y => same(x, y))] }))], rnd);
      return { kind, lv, c, n, ok, opts };
    }
    throw new Error('kind ' + kind);
  }
  // קלט חופשי: מספר עשרוני (עם נקודה או פסיק), עד 7 ספרות אחרי הנקודה
  function parse(str) {
    const t = String(str).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,7})?$|^\.\d{1,7}$/.test(t)) return null;
    const [w, f = ''] = t.split('.');
    return mk(Number(w || 0) * 10 ** f.length + Number(f || 0), f.length);
  }
  // התוכנית: 10 משימות, מהקל לקשה; משימה שלא נפתרה – נשארים ברמה
  function plan(rnd = Math.random) {
    const bag = {}; [1, 2, 3].forEach(l => { bag[l] = []; });
    return { next(lv) { if (!bag[lv].length) bag[lv] = shuffle(KINDS[lv].slice(), rnd); return bag[lv].shift(); } };
  }
  const DNG = { ds, mk, at, between, same, gap, make, parse, plan, KINDS, ROUND: 10, UP: 3 };
  root.DNG = DNG;
  if (typeof document === 'undefined' || typeof app === 'undefined') return;

  // ---------- ממשק ----------
  const N = t => `<span class="dn-n" dir="ltr">${t}</span>`;
  const still = () => (root.DN_STILL ? root.DN_STILL.get() : false);
  const PRAISE = ['מצוין!', 'כל הכבוד!', 'יפה מאוד!', 'בדיוק!', 'אלופים!', 'וואו, נכון!'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // נקודי – הדמות: נקודה עשרונית עגולה עם עיניים; מצבים: idle / happy / think
  function mascot(mood) {
    const mouth = mood === 'happy' ? '<path d="M38 60 Q50 74 62 60" class="mm"/>' : mood === 'think' ? '<path d="M41 64 Q50 60 59 64" class="mm"/>' : '<path d="M40 61 Q50 69 60 61" class="mm"/>';
    const eyes = mood === 'happy' ? '<path d="M33 44 q6 -7 12 0 M55 44 q6 -7 12 0" class="mm"/>' : '<circle cx="39" cy="45" r="5" class="me"/><circle cx="61" cy="45" r="5" class="me"/><circle cx="41" cy="43" r="1.6" fill="#fff"/><circle cx="63" cy="43" r="1.6" fill="#fff"/>';
    return `<svg viewBox="0 0 100 110" class="dg-m dg-m-${mood}" aria-hidden="true"><ellipse cx="50" cy="104" rx="26" ry="5" class="msh"/><g class="mb"><circle cx="50" cy="52" r="40" class="mbody"/><circle cx="36" cy="36" r="9" fill="#fff" opacity=".35"/>${eyes}<circle cx="28" cy="60" r="5" class="mch"/><circle cx="72" cy="60" r="5" class="mch"/>${mouth}${mood === 'think' ? '<text x="84" y="22" class="mq">?</text>' : ''}</g></svg>`;
  }
  function animate(dur, f, done) {
    if (still() || !dur) { f(1); if (done) done(); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; f(e); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
    requestAnimationFrame(step);
  }
  // ישר מספרים: lo..hi ביחידות של 10^-P, שנתה כל unit. lbl: {k: טקסט}; X0..X1 ב-viewBox ברוחב 400
  const X0 = 34, X1 = 366;
  function axis(y, lo, hi, unit, o = {}) {
    const px = v => X0 + (v - lo) / (hi - lo) * (X1 - X0);
    let g = `<line x1="${X0 - 18}" y1="${y}" x2="${X1 + 20}" y2="${y}" class="dg-ax"/><polygon points="${X1 + 24},${y} ${X1 + 14},${y - 6} ${X1 + 14},${y + 6}" class="dg-arw"/>`;
    if (o.seg) g += `<line x1="${px(o.seg[0])}" y1="${y}" x2="${px(o.seg[1])}" y2="${y}" class="dg-seg"/>`;
    for (let v = lo, i = 0; v <= hi + 1e-9; v += unit, i++) {
      const end = v === lo || v === hi, x = px(v);
      g += `<line x1="${x}" y1="${y - (end ? 12 : 8)}" x2="${x}" y2="${y + (end ? 12 : 8)}" class="dg-tk${o.fade && !end ? ' dg-fade' : ''}" style="${o.fade && !end ? `--d:${i * 40}ms` : ''}"/>`;
    }
    Object.entries(o.lbl || {}).forEach(([v, t]) => { g += `<text x="${px(+v)}" y="${y + 34}" text-anchor="middle" class="dg-lb${o.lblCls && o.lblCls[v] ? ' ' + o.lblCls[v] : ''}">${t}</text>`; });
    return { g, px };
  }

  root.dnGameOpen = function dnGameOpen(from) {
    // from === 'games' – נפתח מלשונית המשחקים: החזרה היא ללשונית המשחקים
    const FG = from === 'games', back = () => { if (FG && typeof home === 'function') { homeTab = 'games'; home(); } else topicHome('decDense'); }, backT = FG ? 'למשחקים' : 'לדף הנושא';
    if (typeof state !== 'undefined') state = null;
    if (typeof lessonView !== 'undefined') lessonView = null;
    if (typeof stopSpeak === 'function') stopSpeak();
    if (typeof navPush === 'function') navPush('dngame');
    window.scrollTo(0, 0);
    const G = { lv: 1, okAtLv: 0, done: 0, stars: 0, streak: 0, best: 0, first: 0, task: null, tries: 0, busy: false, plan: DNG.plan(), log: [] };
    app.innerHTML = `${typeof crumbs === 'function' ? crumbs('decDense', 'מתרגלים במשחק') : ''}
      <div class="topbar"><span class="title">🎮 מתרגלים במשחק – צפיפות</span><button class="ghost navhome" id="dgQuit">${typeof ic === 'function' ? ic('back') : '→'} ${backT}</button></div>
      <div class="dg" id="dg">
        <div class="dg-hud"><div class="dg-path" aria-label="התקדמות"></div><div class="dg-score"><span class="dg-stars" aria-label="כוכבים">⭐ <b>0</b></span><span class="dg-streak" title="רצף">🔥 <b>0</b></span><span class="dg-lv"></span></div></div>
        <div class="dg-stage">
          <div class="dg-guide"><div class="dg-mw"></div><div class="dg-bub" aria-live="polite"></div></div>
          <div class="dg-task"></div>
          <div class="dg-act"></div>
        </div>
        <div class="dg-foot"><button type="button" class="ghost dg-still"></button></div>
      </div>`;
    const dg = document.getElementById('dg'), q = s => dg.querySelector(s);
    document.getElementById('dgQuit').onclick = back;
    const stillBtn = () => { const b = q('.dg-still'); b.textContent = still() ? '🐢 בלי תנועה: פועל' : '🐢 בלי תנועה'; b.setAttribute('aria-pressed', still()); dg.classList.toggle('dg-noanim', still()); };
    q('.dg-still').onclick = () => { if (root.DN_STILL) root.DN_STILL.set(!still()); stillBtn(); };
    stillBtn();
    function say(html, mood = 'idle') {
      q('.dg-mw').innerHTML = mascot(mood);
      const b = q('.dg-bub'); b.innerHTML = html; b.className = 'dg-bub dg-bub-' + mood;
      if (!still()) { b.classList.remove('dg-pop'); void b.offsetWidth; b.classList.add('dg-pop'); }
    }
    function hud() {
      q('.dg-path').innerHTML = Array.from({ length: DNG.ROUND }, (_, i) => `<span class="${i < G.done ? 'ok' : i === G.done ? 'cur' : ''}">${i < G.done ? '✓' : i + 1}</span>`).join('');
      q('.dg-stars b').textContent = G.stars; q('.dg-streak b').textContent = G.streak;
      q('.dg-lv').textContent = 'שלב ' + G.lv;
    }
    function burst(el) {
      if (still() || !el) return;
      const r = el.getBoundingClientRect(), box = document.createElement('div');
      box.className = 'dg-burst'; box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
      const C = ['#f59f00', '#2f5bd3', '#1e8a8a', '#e8590c', '#d94a8c', '#2b8a3e'];
      box.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--c:${C[i % C.length]};--r:${50 + (i % 3) * 22}px"></i>`).join('') + '<b>⭐</b>';
      document.body.appendChild(box); setTimeout(() => box.remove(), 1100);
    }
    function act(html) { q('.dg-act').innerHTML = html; }
    // ---------- משימה חדשה ----------
    function next() {
      if (G.done >= DNG.ROUND) return end();
      const kind = G.plan.next(G.lv);
      G.task = DNG.make(G.lv, kind); G.tries = 0; G.busy = false;
      hud(); act('');
      RENDER[kind](G.task);
    }
    // תשובה: ok = נכון; hint = טקסט הרמז (ניסיון ראשון/שני); reveal = מציגים את התשובה (אחרי שני רמזים)
    function right(el, extra = '') {
      G.busy = true;
      const pts = G.tries === 0 ? 2 : 1;
      G.stars += pts; G.streak++; G.best = Math.max(G.best, G.streak); if (G.tries === 0) G.first++;
      G.done++; G.okAtLv++; G.log.push({ k: G.task.kind, lv: G.lv, t: G.tries });
      say(`<b>${pick(PRAISE)}</b> ${pts === 2 ? '⭐⭐' : '⭐'} ${extra}`, 'happy');
      burst(el || q('.dg-task'));
      levelUp();
      hud();
      act(`<button type="button" class="dg-go" id="dgNext">${G.done >= DNG.ROUND ? 'לסיכום 🏁' : 'למשימה הבאה ←'}</button>`);
      const b = document.getElementById('dgNext'); b.onclick = next; setTimeout(() => { if (document.activeElement === document.body || !dg.contains(document.activeElement)) b.focus({ preventScroll: true }); }, 50);
    }
    function levelUp() { if (G.okAtLv >= DNG.UP && G.lv < 3) { G.lv++; G.okAtLv = 0; G.lvNote = true; } }
    function wrong(hint, reveal) {
      G.tries++; G.streak = 0; hud();
      if (G.tries >= 3 && reveal) {
        G.busy = true; G.done++; G.log.push({ k: G.task.kind, lv: G.lv, t: 3 });
        reveal();
        act(`<button type="button" class="dg-go" id="dgNext">${G.done >= DNG.ROUND ? 'לסיכום 🏁' : 'הבנתי – למשימה הבאה ←'}</button>`);
        document.getElementById('dgNext').onclick = next;
        return;
      }
      say(`<b>עוד ניסיון!</b> ${hint}`, 'think');
      const t = q('.dg-task'); if (!still()) { t.classList.remove('dg-shake'); void t.offsetWidth; t.classList.add('dg-shake'); }
    }
    function end() {
      hud();
      const max = DNG.ROUND * 2, pct = G.stars / max;
      const trophy = pct >= 0.85 ? '🏆' : pct >= 0.6 ? '🥇' : pct >= 0.35 ? '🥈' : '🌱';
      say(pct >= 0.6 ? '<b>איזה משחק!</b> בין כל שני מספרים תמיד יש עוד מספרים – ומצאתם אותם.' : '<b>כל הכבוד שהתמדתם!</b> עוד סבב – ותראו כמה זה נהיה קל יותר.', 'happy');
      q('.dg-task').innerHTML = `<div class="dg-end"><div class="dg-trophy">${trophy}</div><div class="dg-endt">⭐ ${G.stars} מתוך ${max}</div><div class="muted">נכון בניסיון הראשון: ${G.first} מתוך ${DNG.ROUND} · הרצף הכי ארוך: 🔥 ${G.best}</div>
        <div class="dg-rule">💡 בין כל שני מספרים עשרוניים יש תמיד עוד מספרים. מוסיפים אפס בסוף, כמו ${N('0.45 = 0.450')}, ומגלים מקום למספרים חדשים.</div></div>`;
      act(`<button type="button" class="dg-go" id="dgAgain">🎮 עוד סבב</button><button type="button" class="secondary" id="dgBack">${backT}</button>`);
      document.getElementById('dgAgain').onclick = () => dnGameOpen(from);
      document.getElementById('dgBack').onclick = back;
      burst(q('.dg-trophy'));
      if (typeof track === 'function') track('צפיפות: משחק', `סיום · ${G.first}/${DNG.ROUND} · ⭐${G.stars}`);
    }
    const lvNote = () => { if (!G.lvNote) return ''; G.lvNote = false; return '<span class="dg-up">⬆️ עליתם שלב!</span> '; };

    // ---------- 1. בחירת מספר שבין שניים ----------
    function miniLine(t, mark, opt = {}) {
      // הקטע A–B באמצע, ועוד קטע מכל צד. נקודה מחוץ לתחום – חץ בקצה
      const P = t.P, a = DNG.at(t.A, P), b = DNG.at(t.B, P), span = b - a, lo = a - span, hi = b + span;
      const { g, px } = axis(52, lo, hi, span / (opt.fine ? 10 : 1), { seg: [a, b], lbl: { [a]: t.A.s, [b]: t.B.s }, fade: opt.fine });
      let m = '';
      if (mark) {
        const v = DNG.at(mark.n, Math.max(P, mark.n.p)) / 10 ** (Math.max(P, mark.n.p) - P);
        const out = v < lo ? -1 : v > hi ? 1 : 0, x = out < 0 ? X0 - 6 : out > 0 ? X1 + 6 : px(v);
        m = `<g class="dg-mk ${mark.cls}" style="--x:${x}px">${out ? `<text x="${x}" y="22" text-anchor="middle" class="dg-mkt">${out < 0 ? '◀' : '▶'} ${mark.n.s}</text>` : `<circle cx="${x}" cy="52" r="8"/><text x="${x}" y="24" text-anchor="middle" class="dg-mkt">${mark.n.s}</text>`}</g>`;
      }
      return `<svg viewBox="0 0 400 96" dir="ltr" class="dg-line dg-mini" role="img" aria-label="ישר מספרים">${g}${m}</svg>`;
    }
    const RENDER = {};
    RENDER.pick = t => {
      say(`${lvNote()}איזה מספר נמצא <b>בין</b> ${N(t.A.s)} ל-${N(t.B.s)}?`);
      q('.dg-task').innerHTML = `<div class="dg-opts">${t.opts.map((o, i) => `<button type="button" class="dg-opt" data-i="${i}">${o.none ? o.s : N(o.n.s)}</button>`).join('')}</div><div class="dg-ml">${miniLine(t)}</div>`;
      dg.querySelectorAll('.dg-opt').forEach(b => b.onclick = () => {
        if (G.busy || b.disabled) return;
        const o = t.opts[+b.dataset.i];
        if (o.ok) {
          b.classList.add('ok'); dg.querySelectorAll('.dg-opt').forEach(x => { x.disabled = true; });
          q('.dg-ml').innerHTML = miniLine(t, { n: o.n, cls: 'ok dg-drop' }, { fine: true });
          return right(b, `${N(o.n.s)} נמצא בקטע – כי ${N(t.A.s + ' = ' + DNG.ds(DNG.at(t.A, t.P), t.P, true))} ו-${N(t.B.s + ' = ' + DNG.ds(DNG.at(t.B, t.P), t.P, true))}.`);
        }
        b.classList.add('bad'); b.disabled = true;
        const A1 = DNG.ds(DNG.at(t.A, t.P), t.P, true), B1 = DNG.ds(DNG.at(t.B, t.P), t.P, true);
        if (o.none) { q('.dg-ml').innerHTML = miniLine(t, null, { fine: true }); return wrong(`תראו מה קורה כשמגדילים את הקטע: יש בו עוד שנתות! כתבו ${N(t.A.s)} ו-${N(t.B.s)} עם עוד ספרה אחרי הנקודה.`, revealPick); }
        q('.dg-ml').innerHTML = miniLine(t, { n: o.n, cls: 'bad' });
        const big = DNG.at(o.n, Math.max(o.n.p, t.P)) > DNG.at(t.B, Math.max(o.n.p, t.P));
        const h1 = big ? `${N(o.n.s)} נמצא <b>אחרי</b> ${N(t.B.s)} – הוא גדול מדי.` : `${N(o.n.s)} נמצא <b>לפני</b> ${N(t.A.s)} – הוא קטן מדי.`;
        wrong(G.tries === 0 ? `${h1} השוו ספרה אחרי ספרה, משמאל לימין.` : `${h1} רמז: ${N(t.A.s + ' = ' + A1)} ו-${N(t.B.s + ' = ' + B1)}. איזה מספר מתחיל כמו ${N(A1.slice(0, -1))}…?`, revealPick);
      });
      function revealPick() {
        const i = t.opts.findIndex(o => o.ok), b = dg.querySelector(`.dg-opt[data-i="${i}"]`);
        b.classList.add('ok', 'reveal'); dg.querySelectorAll('.dg-opt').forEach(x => { x.disabled = true; });
        q('.dg-ml').innerHTML = miniLine(t, { n: t.ok, cls: 'ok dg-drop' }, { fine: true });
        say(`התשובה: ${N(t.ok.s)}. ${N(t.A.s)} = ${N(DNG.ds(DNG.at(t.A, t.P), t.P, true))} ו-${N(t.B.s)} = ${N(DNG.ds(DNG.at(t.B, t.P), t.P, true))} – ו-${N(t.ok.s)} ביניהם.`, 'idle');
      }
    };

    // ---------- 2. גרירת מספר למקומו על הישר ----------
    RENDER.drag = t => {
      const P = t.P, a = DNG.at(t.A, P), b = a + 10, tv = DNG.at(t.t, P);
      say(`${lvNote()}גררו את ${N(t.t.s)} למקום שלו על הישר.`);
      let hintLbl = {};
      const draw = () => {
        const lbl = { [a]: t.A.s, [b]: t.B.s, ...hintLbl }, cls = {}; Object.keys(hintLbl).forEach(k => { cls[k] = 'dg-hl'; });
        const { g } = axis(118, a, b, 1, { lbl, lblCls: cls });
        return g;
      };
      q('.dg-task').innerHTML = `<svg viewBox="0 0 400 170" dir="ltr" class="dg-line dg-drag" role="application" aria-label="ישר מספרים – גררו את המספר">
        <g class="dg-axg">${draw()}</g><rect x="${X0 - 14}" y="84" width="${X1 - X0 + 28}" height="70" class="dg-hitl"/>
        <g class="dg-chip" tabindex="0" role="button" aria-label="המספר ${t.t.s} – גררו או השתמשו בחצים"><g class="dg-chipin"><rect x="-38" y="-20" width="76" height="40" rx="12"/><text x="0" y="8" text-anchor="middle">${t.t.s}</text><polygon points="-8,20 8,20 0,32" class="dg-pin"/></g></g></svg>
        <div class="dg-tip muted">אפשר גם ללחוץ על הישר, או חצים ו-Enter.</div>`;
      const svg = q('.dg-drag'), chip = q('.dg-chip'), px = v => X0 + (v - a) / (b - a) * (X1 - X0);
      const home = { x: 200, y: 34 };
      let cur = { ...home }, at = null;
      const place = (x, y, anim) => { cur = { x, y }; chip.classList.toggle('dg-anim', !!anim && !still()); chip.style.transform = `translate(${x}px, ${y}px)`; };
      place(home.x, home.y);
      const toSvg = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 200, y: 34 }; };
      const snapK = x => Math.max(a, Math.min(b, Math.round(a + (x - X0) / (X1 - X0) * (b - a))));
      let drag = false;
      chip.addEventListener('pointerdown', e => { if (G.busy) return; drag = true; chip.setPointerCapture(e.pointerId); chip.classList.add('dg-lift'); e.preventDefault(); });
      chip.addEventListener('pointermove', e => { if (!drag) return; const p = toSvg(e); place(Math.max(10, Math.min(390, p.x)), Math.max(14, Math.min(150, p.y))); });
      const drop = () => { if (!drag) return; drag = false; chip.classList.remove('dg-lift'); if (cur.y > 70) settle(snapK(cur.x)); else place(home.x, home.y, true); };
      chip.addEventListener('pointerup', drop); chip.addEventListener('pointercancel', drop);
      q('.dg-hitl').addEventListener('click', e => { if (G.busy) return; settle(snapK(toSvg(e).x)); });
      chip.addEventListener('keydown', e => {
        if (G.busy) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); at = at == null ? a + 5 : Math.max(a, Math.min(b, at + (e.key === 'ArrowRight' ? 1 : -1))); place(px(at), 86, true); }
        if ((e.key === 'Enter' || e.key === ' ') && at != null) { e.preventDefault(); settle(at); }
      });
      function settle(k) {
        at = k; place(px(k), 86, true);
        if (k === tv) { chip.classList.add('ok'); return setTimeout(() => right(chip, `${N(t.t.s)} נמצא ${t.h === 1 ? 'שנתה אחת' : t.h + ' שנתות'} אחרי ${N(t.A.s)} – כל שנתה היא ${N(DNG.ds(1, P))}.`), still() ? 0 : 380); }
        chip.classList.add('bad');
        const kv = DNG.mk(k, P), bigger = k > tv, step = DNG.ds(1, P);
        setTimeout(() => { chip.classList.remove('bad'); if (!G.busy) place(home.x, home.y, true); }, still() ? 0 : 900);
        if (k === a || k === b) return wrong(`זה הקצה – ${N(kv.s)}. ${N(t.t.s)} נמצא <b>בתוך</b> הקטע. כל שנתה כאן היא ${N(step)}.`, revealDrag);
        if (G.tries === 0) { hintLbl = { [a + 1]: DNG.ds(a + 1, P) }; q('.dg-axg').innerHTML = draw(); return wrong(`הנחתם על ${N(kv.s)} – ${bigger ? 'גדול' : 'קטן'} מ-${N(t.t.s)}. השנתה הראשונה אחרי ${N(t.A.s)} היא ${N(DNG.ds(a + 1, P))}: כל שנתה = ${N(step)}. ספרו שנתות!`, revealDrag); }
        hintLbl = { [a + 1]: DNG.ds(a + 1, P), [a + 5]: DNG.ds(a + 5, P) }; q('.dg-axg').innerHTML = draw();
        wrong(`הנחתם על ${N(kv.s)} – ${bigger ? 'גדול' : 'קטן'} מדי. השנתה האמצעית היא ${N(DNG.ds(a + 5, P))}. ${N(t.t.s)} ${tv > a + 5 ? 'אחריה' : tv < a + 5 ? 'לפניה' : 'בדיוק שם'}?`, revealDrag);
      }
      function revealDrag() {
        hintLbl = { [tv]: t.t.s }; q('.dg-axg').innerHTML = draw(); place(px(tv), 86, true); chip.classList.add('ok', 'reveal');
        say(`${N(t.t.s)} נמצא ${t.h === 1 ? 'שנתה אחת' : t.h + ' שנתות'} אחרי ${N(t.A.s)}: כל שנתה היא ${N(DNG.ds(1, P))}.`, 'idle');
      }
    };

    // ---------- 3. הקטע נמתח – בוחרים שנתה ----------
    RENDER.zoom = t => {
      const P = t.P, p = t.p, lo = DNG.at(t.top.lo, p), hi = lo + 10, a = DNG.at(t.A, p), A2 = a * 10, tv = DNG.at(t.t, P);
      say(`${lvNote()}הקטע בין ${N(t.A.s)} ל-${N(t.B.s)} נמתח… <b>איפה נמצא ${N(t.t.s)}?</b> לחצו על השנתה.`);
      const top = axis(40, lo, hi, 1, { seg: [a, a + 1], lbl: { [lo]: t.top.lo.s, [hi]: t.top.hi.s } });
      let marks = '', hintLbl = {};
      const bottom = (e, fade) => {
        // הקטע עובר מהישר העליון לישר התחתון ונמתח לכל הרוחב
        const xa = top.px(a), xb = top.px(a + 1), L = xa + (X0 - xa) * e, Rr = xb + (X1 - xb) * e, y = 40 + (150 - 40) * e;
        let g = `<polygon points="${xa},44 ${xb},44 ${Rr},${y - 4} ${L},${y - 4}" class="dg-trap" opacity="${0.15 + 0.35 * e}"/>`;
        g += `<line x1="${L}" y1="${y}" x2="${Rr}" y2="${y}" class="dg-ax dg-axz"/>`;
        if (e >= 1) {
          const bl = axis(150, A2, A2 + 10, 1, { lbl: { [A2]: t.A.s, [A2 + 10]: t.B.s, ...hintLbl }, fade, lblCls: Object.fromEntries(Object.keys(hintLbl).map(k => [k, 'dg-hl'])) });
          g = `<polygon points="${xa},44 ${xb},44 ${X1},146 ${X0},146" class="dg-trap" opacity=".5"/>` + bl.g + marks;
          for (let k = A2 + 1; k < A2 + 10; k++) g += `<rect x="${bl.px(k) - 14}" y="118" width="28" height="64" class="dg-thit" data-k="${k}" tabindex="0" role="button" aria-label="שנתה ${k - A2}"/>`;
        }
        return g;
      };
      q('.dg-task').innerHTML = `<svg viewBox="0 0 400 200" dir="ltr" class="dg-line dg-zoom" role="img" aria-label="הישר שנמתח"><g>${top.g}</g><g class="dg-zb"></g></svg>`;
      const zb = q('.dg-zb');
      const wire = () => zb.querySelectorAll('.dg-thit').forEach(h => {
        const go = () => choose(+h.dataset.k);
        h.addEventListener('click', go); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
      G.busy = true;
      setTimeout(() => animate(1300, e => { zb.innerHTML = bottom(e, true); }, () => { G.busy = false; wire(); }), still() ? 0 : 450);
      const redraw = () => { zb.innerHTML = bottom(1, false); wire(); };
      function choose(k) {
        if (G.busy) return;
        const px2 = v => X0 + (v - A2) / 10 * (X1 - X0);
        if (k === tv) {
          marks = `<g class="dg-zm ok"><circle cx="${px2(k)}" cy="150" r="9"/><text x="${px2(k)}" y="${120}" text-anchor="middle" class="dg-mkt">${t.t.s}</text></g>`; redraw();
          return right(zb.querySelector('.dg-zm'), `כל שנתה בקטע היא ${N(DNG.ds(1, P))}.`);
        }
        const kv = DNG.mk(k, P);
        marks += `<g class="dg-zm bad"><text x="${px2(k)}" y="${120}" text-anchor="middle" class="dg-mkt">✗ ${kv.s}</text></g>`;
        if (G.tries >= 1) hintLbl = { [A2 + 1]: DNG.ds(A2 + 1, P) };
        redraw();
        wrong(G.tries === 0 ? `כאן נמצא ${N(kv.s)}. ${N(t.t.s)} ${tv > k ? 'גדול' : 'קטן'} ממנו – לאיזה כיוון צריך לזוז?` : `כל שנתה בקטע היא ${N(DNG.ds(1, P))} (ראו את השנתה הראשונה). ספרו מ-${N(t.A.s)}.`, () => {
          marks = `<g class="dg-zm ok"><circle cx="${px2(tv)}" cy="150" r="9"/><text x="${px2(tv)}" y="${120}" text-anchor="middle" class="dg-mkt">${t.t.s}</text></g>`; hintLbl = {}; redraw();
          say(`${N(t.t.s)} = ${N(t.A.s)} ועוד ${t.h === 1 ? 'שנתה אחת' : t.h + ' שנתות'} של ${N(DNG.ds(1, P))}.`, 'idle');
        });
      }
    };

    // ---------- 4. עוד מספר בין שניים (אחד כבר נמצא) ----------
    RENDER.between = t => {
      const P = t.P, a = DNG.at(t.A, P), b = a + 10;
      say(`${lvNote()}בין ${N(t.A.s)} ל-${N(t.B.s)} כבר מצאנו את ${N(t.m.s)}. <b>כתבו עוד מספר</b> שנמצא ביניהם.`);
      const line = (pin, fine, cls) => {
        const span = 10, lo = a - span, hi = b + span;
        const { g, px } = axis(56, lo, hi, fine ? 1 : 10, { seg: [a, b], lbl: { [a]: t.A.s, [b]: t.B.s } });
        let m = `<g class="dg-zm"><circle cx="${px(DNG.at(t.m, P))}" cy="56" r="7" class="dg-given"/><text x="${px(DNG.at(t.m, P))}" y="28" text-anchor="middle" class="dg-mkt dg-givent">${t.m.s}</text></g>`;
        if (pin) {
          const Q = Math.max(P, pin.p), v = DNG.at(pin, Q) / 10 ** (Q - P), out = v < lo ? -1 : v > hi ? 1 : 0, x = out < 0 ? X0 - 6 : out > 0 ? X1 + 6 : px(v);
          m += `<g class="dg-mk ${cls} dg-drop">${out ? '' : `<circle cx="${x}" cy="56" r="8"/>`}<text x="${x}" y="${out ? 30 : 92}" text-anchor="middle" class="dg-mkt">${out ? (out < 0 ? '◀ ' : '▶ ') : ''}${pin.s}</text></g>`;
        }
        return `<svg viewBox="0 0 400 104" dir="ltr" class="dg-line dg-mini" role="img" aria-label="ישר מספרים">${g}${m}</svg>`;
      };
      q('.dg-task').innerHTML = `<div class="dg-ml">${line()}</div><div class="dg-inrow"><label>המספר שלי: <input class="dg-in" inputmode="decimal" autocomplete="off" dir="ltr" maxlength="10" aria-label="מספר בין ${t.A.s} ל-${t.B.s}"></label><button type="button" class="dg-go" id="dgChk">בדיקה ✓</button></div>`;
      const inp = q('.dg-in');
      setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) { /* */ } }, 60);
      const check = () => {
        if (G.busy) return;
        const v = DNG.parse(inp.value);
        if (!v) { say('כתבו מספר עשרוני, למשל עם נקודה.', 'think'); return; }
        if (DNG.same(v, t.m)) return wrong(`את ${N(t.m.s)} כבר מצאנו 🙂 מצאו מספר <b>אחר</b> בקטע.`, reveal);
        if (DNG.between(v, t.A, t.B)) { q('.dg-ml').innerHTML = line(v, true, 'ok'); inp.disabled = true; q('#dgChk').disabled = true; return right(q('.dg-ml'), 'ויש עוד הרבה כאלה – בלי סוף!'); }
        q('.dg-ml').innerHTML = line(v, G.tries >= 1, 'bad');
        const A1 = DNG.ds(DNG.at(t.A, P), P, true), B1 = DNG.ds(DNG.at(t.B, P), P, true);
        wrong(G.tries === 0 ? `${N(v.s)} נמצא <b>מחוץ</b> לקטע – ראו על הישר. נסו מספר קרוב יותר ל-${N(t.m.s)}.` : `כתבו את הקצוות עם עוד ספרה: ${N(A1)} ו-${N(B1)}. אילו מספרים יש ביניהם?`, reveal);
      };
      function reveal() {
        const ex = [1, 2, 3, 4, 6, 7, 8, 9].map(h => DNG.ds(a + h, P));
        q('.dg-ml').innerHTML = line(DNG.mk(a + 7, P), true, 'ok'); inp.disabled = true; q('#dgChk').disabled = true;
        say(`למשל ${N(ex[5])}, ${N(ex[1])} או ${N(ex[3])}: כותבים ${N(t.A.s)} ו-${N(t.B.s)} עם עוד ספרה – ${N(DNG.ds(a, P, true))} ו-${N(DNG.ds(b, P, true))} – ומוצאים מספרים ביניהם.`, 'idle');
      }
      q('#dgChk').onclick = check;
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    };

    // ---------- 5. לוח מאה: המשבצת נפתחת לעשר רצועות ----------
    RENDER.grid = t => {
      say(`${lvNote()}המשבצת נפתחת לעשר רצועות… <b>כמה צבוע בסך הכול?</b>`);
      const C = 20, G0 = 6, sq = t.c, sx = G0 + Math.floor(sq / 10) * C, sy = G0 + (sq % 10) * C, BX = 250, BY = 30, BS = 150;
      const svg = e => {
        let g = '';
        for (let col = 0; col < 10; col++) for (let r = 0; r < 10; r++) g += `<rect x="${G0 + col * C}" y="${G0 + r * C}" width="${C}" height="${C}" class="${col * 10 + r < t.c ? 'dm-on' : 'dm-off'}"/>`;
        for (let j = 0; j < t.n; j++) g += `<rect x="${sx + j * C / 10}" y="${sy}" width="${C / 10}" height="${C}" class="dm-st"/>`;
        g += `<rect x="${G0}" y="${G0}" width="${10 * C}" height="${10 * C}" class="dm-frame"/><rect x="${sx}" y="${sy}" width="${C}" height="${C}" class="dm-next"/>`;
        const x = sx + (BX - sx) * e, y = sy + (BY - sy) * e, s = C + (BS - C) * e, w = s / 10;
        g += `<line x1="${sx + C}" y1="${sy}" x2="${x}" y2="${y}" class="dm-con" opacity="${e}"/><line x1="${sx + C}" y1="${sy + C}" x2="${x}" y2="${y + s}" class="dm-con" opacity="${e}"/>`;
        g += `<rect x="${x}" y="${y}" width="${s}" height="${s}" class="dm-big"/>`;
        for (let j = 0; j < t.n; j++) g += `<rect x="${x + j * w}" y="${y}" width="${w}" height="${s}" class="dm-st"/>`;
        for (let j = 1; j < 10; j++) g += `<line x1="${x + j * w}" y1="${y}" x2="${x + j * w}" y2="${y + s}" class="dm-sl" opacity="${Math.max(0, (e - 0.5) * 2)}"/>`;
        g += `<rect x="${x}" y="${y}" width="${s}" height="${s}" class="dm-bigf"/>`;
        return g;
      };
      q('.dg-task').innerHTML = `<svg viewBox="0 0 410 212" dir="ltr" class="dg-grid" role="img" aria-label="לוח מאה ותקריב"><g class="dg-gg"></g></svg><div class="dg-cap">הלוח כולו = ${N('1')} · משבצת = ${N('0.01')} · רצועה = ${N('0.001')}</div><div class="dg-opts dg-opts4" hidden>${t.opts.map((o, i) => `<button type="button" class="dg-opt" data-i="${i}">${N(o.n.s)}</button>`).join('')}</div>`;
      const gg = q('.dg-gg'); G.busy = true;
      gg.innerHTML = svg(0);
      setTimeout(() => animate(1200, e => { gg.innerHTML = svg(e); }, () => { G.busy = false; q('.dg-opts').hidden = false; }), still() ? 0 : 400);
      const H = { hund: 'רצועה היא <b>לא</b> משבצת שלמה! כמה רצועות צריך כדי למלא משבצת אחת?', tiny: `ספרו שוב: ${t.c} משבצות הן ${t.c} מאיות. ועוד ${t.n} רצועות – כמה אלפיות?`, swap: `מה גדול יותר – ${t.c} המשבצות או ${t.n} הרצועות? איזו ספרה באה קודם?`, round: 'המשבצת האחרונה לא צבועה כולה – רק חלק ממנה.' };
      dg.querySelectorAll('.dg-opt').forEach(b => b.onclick = () => {
        if (G.busy || b.disabled) return;
        const o = t.opts[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); dg.querySelectorAll('.dg-opt').forEach(x => { x.disabled = true; }); return right(b, `${N(DNG.ds(t.c, 2) + ' = ' + DNG.ds(t.c * 10, 3, true))} ואז ${N(DNG.ds(t.c * 10, 3, true) + ' + ' + DNG.ds(t.n, 3, true) + ' = ' + t.ok.s)}`); }
        b.classList.add('bad'); b.disabled = true;
        wrong(G.tries === 0 ? H[o.why] || 'הסתכלו שוב על התקריב.' : `${N(DNG.ds(t.c, 2))} = ${N(DNG.ds(t.c * 10, 3, true))}. כל רצועה = ${N('0.001')}. כמה זה ביחד?`, () => {
          const i = t.opts.findIndex(x => x.ok); dg.querySelector(`.dg-opt[data-i="${i}"]`).classList.add('ok', 'reveal'); dg.querySelectorAll('.dg-opt').forEach(x => { x.disabled = true; });
          say(`${N(DNG.ds(t.c, 2) + ' = ' + DNG.ds(t.c * 10, 3, true))}, ועוד ${N(DNG.ds(t.n, 3, true))} – בסך הכול ${N(t.ok.s)}.`, 'idle');
        });
      });
    };

    window.__dnGame = { G, next, RENDER };
    next();
    if (typeof track === 'function') track('צפיפות: משחק', 'כניסה');
  };
  // קישור ישיר: math6.html?grade=6&dngame – פותח את המשחק מיד (כיתה ו')
  try {
    if (root.location && new URLSearchParams(root.location.search).has('dngame') && typeof GRADE !== 'undefined' && GRADE === 6 && typeof EMBED !== 'undefined' && !EMBED && document.getElementById('app')) root.dnGameOpen('games');
  } catch (e) { /* בלי דף – node */ }
})(typeof window !== 'undefined' ? window : globalThis);
