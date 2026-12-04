/* בונים דרך בין המספרים – משחק צפיפות מספרים עשרוניים (כיתה ו', נושא decDense, 4.12, איריס)
 * דמות מקורית: "צְפִיפִי" – בונה דרכים קטנה עם קסדה. בכל שלב (עולם) צפיפי צריכה להגיע מ-A ל-B על ישר המספרים,
 * מעל נהר. הקטע בין A ל-B נראה "צמוד" – הישר נפתח (נמתח), מופיעות שנתות חדשות, ובכל משימה נבנה קרש לגשר:
 *   pick  – בוחרים קרש: מספר שנמצא בין A ל-B (מסיחים: קטן מ-A, גדול מ-B, שווה לקצה, ספרות שזזו).
 *   drag  – גוררים קרש עם מספר למקום שלו על הישר (או לוחצים על השנתה).
 *   build – מרכיבים מספר נוסף בין A ל-B (כל מספר מתאים, לא אחד שכבר נבנה).
 * 5 שלבים: אחו (0.4–0.5) · יער (0.45–0.46) · נהר הצמודים (0.39–0.4) · הר השלמים (2.99–3) · טירת הקצוות (0.7–0.71).
 * טעות → רמז חזותי (איפה המספר שבחרו, הקצוות עם אותו מספר ספרות), ואז כל ערכי השנתות; אחרי שלושה – "בונים יחד". בלי שעון.
 * כל המספרים באלפיות (מספר שלם m: ‎0.395 = 395), לכל היותר 3 ספרות אחרי הנקודה.
 * החלק העליון (DNB) – תוכן בלבד, עובד גם ב-node (בדיקה: tests/suites/dense-bridge.test.js). */
(function (root) {
  'use strict';
  // ---------- תוכן ----------
  const fmt = m => { const w = Math.floor(m / 1000), r = String(m % 1000).padStart(3, '0').replace(/0+$/, ''); return r ? `${w}.${r}` : String(w); };
  const digits = m => (fmt(m).split('.')[1] || '').length;
  // אותו מספר עם dg ספרות אחרי הנקודה (מוסיפים אפסים בסוף)
  const pad = (m, dg) => { const w = Math.floor(m / 1000); if (!dg) return String(w); return `${w}.${String(m % 1000).padStart(3, '0').slice(0, dg)}`; };
  const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // השלבים: gen מחזיר A ו-B (B − A = עשר שנתות של d), traps – מסיחים מיוחדים לשלב
  const STAGES = [
    { id: 'meadow', name: 'אחו הפרחים', icon: '🌼',
      gen: R => { const A = R(0, 2) * 1000 + R(1, 8) * 100; return { A, B: A + 100 }; },
      traps: (A) => [{ v: (A + 50) / 10, why: 'place' }] },
    { id: 'forest', name: 'יער האלפיות', icon: '🌲',
      gen: R => { const A = R(0, 2) * 1000 + R(1, 8) * 100 + R(1, 8) * 10; return { A, B: A + 10 }; },
      traps: (A) => [{ v: Math.floor(A / 100) * 100 + (A % 100) / 10, why: 'place' }] },
    { id: 'river', name: 'נהר הצמודים', icon: '🌊',
      gen: R => { const w = R(0, 2) * 1000, t = R(1, 8); return { A: w + t * 100 + 90, B: w + (t + 1) * 100 }; },
      traps: (A, B) => [{ v: B + 10, why: 'high' }, { v: Math.floor(A / 100) * 100 + 9, why: 'long' }] },
    { id: 'mountain', name: 'הר השלמים', icon: '⛰️',
      gen: R => { const w = R(1, 5) * 1000; return { A: w + 990, B: w + 1000 }; },
      traps: (A, B) => [{ v: Math.floor(A / 1000) * 1000 + 900, why: 'low' }, { v: B + 10, why: 'high' }, { v: Math.floor(A / 1000) * 1000 + 99, why: 'long' }] },
    { id: 'castle', name: 'טירת הקצוות', icon: '🏰',
      gen: R => { const A = R(0, 2) * 1000 + R(1, 8) * 100; return { A, B: A + 10 }; },
      traps: (A) => [{ v: A + 50, why: 'digits' }, { v: A + 100, why: 'high' }, { v: Math.floor(A / 1000) * 1000 + (A % 1000) / 10, why: 'place' }] }
  ];
  const KINDS = ['pick', 'drag', 'build'];
  // בדיקת מספר מול הקטע (וכמה קרשים שכבר נבנו)
  function judge(st, v, used = []) {
    if (v <= st.A) return v === st.A ? 'equal' : 'low';
    if (v >= st.B) return v === st.B ? 'equal' : 'high';
    if (used.includes(v)) return 'used';
    return 'ok';
  }
  function stage(i, rnd = Math.random) {
    const R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const S = STAGES[i], { A, B } = S.gen(R), d = (B - A) / 10, fd = d === 10 ? 2 : 3;
    const jo = R(1, 9); let jd; do { jd = R(1, 9); } while (jd === jo);
    const ok = A + jo * d;
    // מסיחים: קודם של השלב, ואז שווה לקצה, ואז קטן/גדול – כולם מחוץ לקטע, בערכים שונים
    const cand = shuffle(S.traps(A, B).slice(), rnd)
      .concat([{ v: R(0, 1) ? B : A, why: 'equal' }], shuffle([{ v: A - R(1, 4) * d, why: 'low' }, { v: B + R(1, 4) * d, why: 'high' }], rnd));
    const opts = [], seen = new Set([ok]);
    for (const c of cand) {
      if (opts.length >= 3) break;
      if (!(c.v > 0) || c.v % 1 || seen.has(c.v) || judge({ A, B }, c.v) === 'ok') continue;
      seen.add(c.v);
      opts.push({ v: c.v, why: c.why, s: c.why === 'equal' ? pad(c.v, fd) : fmt(c.v) });
    }
    opts.push({ v: ok, ok: true, s: fmt(ok) });
    return {
      i, id: S.id, name: S.name, icon: S.icon, A, B, d, fd, whole: Math.floor(A / 1000),
      tasks: [{ kind: 'pick', ok, opts: shuffle(opts, rnd) }, { kind: 'drag', t: A + jd * d, j: jd }, { kind: 'build' }]
    };
  }
  // ערך שהתלמיד הרכיב: חלק שלם קבוע + עד 3 ספרות (משבצות ריקות בסוף מותרות)
  function built(whole, ds) {
    const t = ds.join('');
    if (!t || ds.indexOf('') !== -1 && ds.slice(ds.indexOf('')).some(x => x !== '')) return null;
    return whole * 1000 + Number(t.padEnd(3, '0'));
  }
  // דוגמה לתשובה (לא אחת שכבר נבנתה)
  function example(st, used = []) {
    for (const h of [5, 3, 7, 2, 8, 4, 6, 1, 9]) { const v = st.A + h * st.d; if (!used.includes(v)) return v; }
    for (let v = st.A + 1; v < st.B; v++) if (!used.includes(v)) return v;
    return null;
  }
  const DNB = { fmt, pad, digits, STAGES, KINDS, judge, stage, built, example, PER: 3 };
  root.DNB = DNB;
  if (typeof document === 'undefined' || typeof app === 'undefined') return;

  // ---------- ממשק ----------
  const E = t => `<span class="eq" dir="ltr">${t}</span>`;
  const reduce = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const still = () => (root.DN_STILL ? root.DN_STILL.get() : reduce()); // ברירת מחדל לפי הגדרת המערכת
  const PRAISE = ['מצוין!', 'כל הכבוד!', 'יפה מאוד!', 'בדיוק!', 'איזה בנאים!', 'וואו, נכון!'];
  const rnd1 = a => a[Math.floor(Math.random() * a.length)];
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function tween(dur, f, done) {
    if (still() || !dur) { f(1); if (done) done(); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / dur); f(k); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
    requestAnimationFrame(step);
  }
  // עולמות: שמיים, גבעות, קישוטים, מים
  const WORLD = {
    meadow: { sky: ['#bfe6ff', '#f3fbff'], h1: '#b5e28c', h2: '#72c45c', water: '#5ab8ec', cliff: '#9a734f', grass: '#5fb84a' },
    forest: { sky: ['#cdeee0', '#f4fff8'], h1: '#8fcf9c', h2: '#3f9c5a', water: '#4fa9d8', cliff: '#7c5b3d', grass: '#3f9c5a' },
    river: { sky: ['#ffd2a6', '#fff4e6'], h1: '#f3bd88', h2: '#de9560', water: '#3d8fd6', cliff: '#9a6a43', grass: '#7cbf5a' },
    mountain: { sky: ['#d3defd', '#f6f8ff'], h1: '#aab6e3', h2: '#7f8fcf', water: '#6aa7e0', cliff: '#7d7387', grass: '#8bbf7a' },
    castle: { sky: ['#343a8a', '#7d6fc9'], h1: '#5a54a6', h2: '#3c3784', water: '#4a63c9', cliff: '#5b4a6e', grass: '#5e9e6a' }
  };
  const W = 400, H = 250, X0 = 46, X1 = 354, Y = 158, WY = 204;
  function worldSVG(id) {
    const c = WORLD[id];
    let g = `<defs><linearGradient id="dnbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#dnbSky)"/>`;
    if (id === 'castle') {
      for (let i = 0; i < 26; i++) g += `<circle cx="${(i * 97) % 400}" cy="${(i * 53) % 110 + 6}" r="${i % 3 ? 1 : 1.6}" class="dnb-star" style="--d:${(i % 7) * 0.4}s"/>`;
      g += `<circle cx="330" cy="40" r="16" fill="#fff6cf"/><circle cx="337" cy="35" r="14" fill="${c.sky[0]}"/>`;
    } else g += `<circle cx="${id === 'river' ? 300 : 60}" cy="${id === 'river' ? 112 : 38}" r="${id === 'river' ? 30 : 18}" fill="${id === 'river' ? '#ffb35c' : '#ffd84d'}" class="dnb-sun"/>`;
    if (id !== 'castle') g += `<g class="dnb-cloud"><ellipse cx="120" cy="40" rx="26" ry="10" fill="#fff"/><ellipse cx="138" cy="34" rx="16" ry="10" fill="#fff"/></g><g class="dnb-cloud c2"><ellipse cx="260" cy="60" rx="22" ry="8" fill="#fff"/><ellipse cx="248" cy="55" rx="13" ry="8" fill="#fff"/></g>`;
    if (id === 'mountain') {
      g += `<path d="M-10 160 L70 70 L120 120 L190 50 L260 130 L320 80 L410 160 Z" fill="${c.h1}"/>
        <path d="M70 70 L84 86 L74 84 L62 90 Z M190 50 L206 68 L194 64 L178 70 Z M320 80 L334 94 L322 92 L310 96 Z" fill="#fff"/>`;
    } else {
      g += `<path d="M-10 150 Q70 100 150 140 T310 130 T410 140 L410 210 L-10 210 Z" fill="${c.h1}"/>`;
      g += `<path d="M-10 175 Q90 140 190 170 T410 165 L410 210 L-10 210 Z" fill="${c.h2}"/>`;
    }
    if (id === 'forest') for (const x of [70, 105, 140, 250, 290, 330]) g += `<path d="M${x} 112 l14 34 h-28 Z M${x} 124 l17 36 h-34 Z" fill="#2c7a46"/>`;
    if (id === 'meadow') for (const [x, y, f] of [[80, 172, '#ff7aa8'], [120, 166, '#ffd84d'], [250, 170, '#ff9a4d'], [300, 168, '#ff7aa8'], [200, 176, '#fff']]) g += `<circle cx="${x}" cy="${y}" r="3.2" fill="${f}"/><circle cx="${x}" cy="${y}" r="1.2" fill="#c9721b"/>`;
    if (id === 'castle') g += `<path d="M150 150 v-52 h10 v-8 h8 v8 h10 v-8 h8 v8 h10 v52 Z M196 150 v-70 h22 v70 Z" fill="#2e2a66"/><rect x="166" y="112" width="8" height="12" rx="4" fill="#ffd84d"/><rect x="203" y="96" width="8" height="12" rx="4" fill="#ffd84d"/><path d="M193 80 l14 -22 l14 22 Z" fill="#2e2a66"/>`;
    // מים וגדות
    g += `<rect x="0" y="${WY}" width="${W}" height="${H - WY}" fill="${c.water}"/>
      <path class="dnb-wave" d="M0 ${WY + 10} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/>
      <path d="M0 ${Y} H${X0} L${X0 - 8} ${H} H0 Z" fill="${c.cliff}"/><rect x="0" y="${Y - 2}" width="${X0 + 1}" height="7" rx="3" fill="${c.grass}"/>
      <path d="M${X1} ${Y} H${W} V${H} H${X1 + 8} Z" fill="${c.cliff}"/><rect x="${X1 - 1}" y="${Y - 2}" width="${W - X1 + 1}" height="7" rx="3" fill="${c.grass}"/>`;
    return g;
  }
  // הדמות – צפיפי. נקודת המוצא = בין הרגליים
  const CHAR = `<g class="ch-in"><ellipse cx="0" cy="1" rx="12" ry="3" class="ch-sh"/>
      <g class="ch-legs"><path class="lg lg1" d="M-5 -12 L-6 -2"/><path class="lg lg2" d="M5 -12 L6 -2"/></g>
      <g class="ch-bd"><path class="arm arm1" d="M-13 -22 q-6 2 -7 7"/><path class="arm arm2" d="M13 -22 q6 2 7 7"/>
        <circle cx="0" cy="-26" r="15" class="ch-b"/><ellipse cx="0" cy="-20" rx="8.5" ry="6.5" class="ch-belly"/>
        <circle cx="-5.5" cy="-29" r="3.8" fill="#fff"/><circle cx="5.5" cy="-29" r="3.8" fill="#fff"/>
        <g class="ch-eyes"><circle cx="-4.8" cy="-28.6" r="2" fill="#1d2b53"/><circle cx="6.2" cy="-28.6" r="2" fill="#1d2b53"/></g>
        <circle cx="-10" cy="-22" r="2.4" fill="#ff8fa3" opacity=".7"/><circle cx="10" cy="-22" r="2.4" fill="#ff8fa3" opacity=".7"/>
        <path class="ch-mouth" d="M-4.5 -22 q4.5 4.5 9 0" stroke="#1d2b53" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M-15 -34 q15 -19 30 0 Z" class="ch-hat"/><rect x="-17" y="-36" width="34" height="4.5" rx="2.2" class="ch-hat"/><circle cx="0" cy="-45" r="2.6" fill="#ffd84d"/></g></g>`;
  const pill = (x, y, t, cls = '') => { const w = String(t).length * 7.6 + 12; return `<g class="dnb-pill ${cls}"><rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="19" rx="9.5"/><text x="${x}" y="${y + 1}" text-anchor="middle">${t}</text></g>`; };

  root.dnBridgeOpen = function dnBridgeOpen(from) {
    const FG = from === 'games';
    // from: 'games' – לשונית המשחקים · 'class' – משחק לכל הכיתה (מורה, בהקרנה) · אחרת – דף הנושא
    const FC = from === 'class';
    const back = () => { if (FC && typeof classSub === 'function') classSub('games'); else if (FG && typeof home === 'function') { homeTab = 'games'; home(); } else topicHome('decDense'); };
    const backT = FC ? 'למשחק לכל הכיתה' : FG ? 'למשחקים' : 'לדף הנושא';
    if (typeof state !== 'undefined') state = null;
    if (typeof lessonView !== 'undefined') lessonView = null;
    if (typeof stopSpeak === 'function') stopSpeak();
    if (typeof navPush === 'function') navPush('dngame');
    window.scrollTo(0, 0);
    const G = { si: 0, st: null, ti: 0, tries: 0, planks: [], stars: 0, fixed: 0, cx: 22, cy: Y, view: [0, 1000], fine: 1, lbl: 'ends', marker: null, zone: false, tok: null, busy: false, ds: ['', '', ''], bad: [], flag: 0, bridge: 0, hot: null };
    app.innerHTML = `${typeof crumbs === 'function' ? crumbs('decDense', 'בונים דרך בין המספרים') : ''}
      <div class="topbar"><span class="title">🌉 בונים דרך בין המספרים</span><button class="ghost navhome" id="dgQuit">${typeof ic === 'function' ? ic('back') : '→'} ${backT}</button></div>
      <div class="dnb" id="dg">
        <div class="dnb-hud"><div class="dnb-map" aria-label="השלבים"></div><div class="dnb-score"><span class="dnb-stars" aria-label="כוכבים">⭐ <b>0</b></span><button type="button" class="dnb-still"></button></div></div>
        <div class="dnb-scene"><svg viewBox="0 0 ${W} ${H}" dir="ltr" role="img" aria-label="צפיפי על ישר המספרים מעל הנהר"><g class="dnb-world"></g><g class="dnb-line"></g><g class="dnb-flag"></g><g id="dnbCh" transform="translate(22,${Y})">${CHAR}</g><g class="dnb-tok"></g></svg><div class="dnb-fx" aria-hidden="true"></div></div>
        <div class="dnb-bub" aria-live="polite"></div>
        <div class="dnb-q" hidden></div>
        <div class="dnb-act"></div>
      </div>`;
    const dg = document.getElementById('dg'), q = s => dg.querySelector(s), svg = q('svg'), ch = q('#dnbCh');
    document.getElementById('dgQuit').onclick = back;
    const say = h => { const b = q('.dnb-bub'); b.innerHTML = `<span class="dnb-who">צפיפי:</span> ${h}`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
    const act = h => { q('.dnb-act').innerHTML = h; };
    // השאלה של הקרש – נשארת גלויה גם כשצפיפי נותנת רמז
    const ask = h => { const e = q('.dnb-q'); e.innerHTML = h ? `<span class="dnb-qk">השאלה:</span> ${h}` : ''; e.hidden = !h; };
    const stillBtn = () => { const b = q('.dnb-still'); b.textContent = still() ? '🐢 בלי תנועה: פועל' : '🐢 בלי תנועה'; b.setAttribute('aria-pressed', still()); dg.classList.toggle('dnb-noanim', still()); };
    q('.dnb-still').onclick = () => { if (root.DN_STILL) root.DN_STILL.set(!root.DN_STILL.get()); stillBtn(); };
    stillBtn();
    const mood = m => { ch.setAttribute('class', m || ''); };
    const map = () => {
      q('.dnb-map').innerHTML = STAGES.map((s, i) => `<span class="dnb-dot${i < G.si ? ' done' : i === G.si ? ' cur' : ''}" title="${s.name}">${s.icon}</span>`).join('<i></i>');
      q('.dnb-stars b').textContent = G.stars;
    };
    const setCh = () => ch.setAttribute('transform', `translate(${G.cx.toFixed(1)},${G.cy.toFixed(1)})`);
    // ---------- ציור הישר ----------
    const px = v => X0 + (v - G.view[0]) / (G.view[1] - G.view[0]) * (X1 - X0);
    function drawLine() {
      const st = G.st; if (!st) { q('.dnb-line').innerHTML = ''; return; }
      const { A, B, d } = st, D = d * 10, [vl, vh] = G.view, ends = G.lbl !== 'ends' ? [pad(A, st.fd), pad(B, st.fd)] : [fmt(A), fmt(B)];
      let g = '';
      if (G.zone) g += `<rect x="${px(A)}" y="${Y - 9}" width="${px(B) - px(A)}" height="18" rx="4" class="dnb-zone"/>`;
      // גשר מלא (בסוף השלב)
      if (G.bridge > 0) { const n = 24, x0 = px(A), x1 = px(B), w = (x1 - x0) / n; for (let k = 0; k < n * G.bridge; k++) g += `<rect x="${x0 + k * w + 0.6}" y="${Y + 1}" width="${w - 1.2}" height="7" rx="1.5" class="dnb-deck"/>`; }
      g += `<line x1="0" y1="${Y}" x2="${W - 8}" y2="${Y}" class="dnb-axh"/><line x1="0" y1="${Y}" x2="${W - 8}" y2="${Y}" class="dnb-ax"/><polygon points="${W - 2},${Y} ${W - 12},${Y - 6} ${W - 12},${Y + 6}" class="dnb-arw"/>`;
      // הקטע A–B על הישר הגדול (לפני שנפתח)
      if (G.fine < 1) g += `<line x1="${px(A)}" y1="${Y}" x2="${px(B)}" y2="${Y}" class="dnb-seg" style="opacity:${1 - G.fine}"/>`;
      // שנתות גסות (של הישר הגדול)
      const c0 = Math.ceil(vl / D) * D;
      for (let v = c0; v <= vh + 1e-6; v += D) if (v !== A && v !== B) { const x = px(v); if (x > -5 && x < W + 5) g += `<line x1="${x}" y1="${Y - 10}" x2="${x}" y2="${Y + 10}" class="dnb-tk"/>`; }
      // שנתות חדשות בתוך הקטע
      for (let j = 1; j < 10; j++) { const x = px(A + j * d); g += `<line x1="${x}" y1="${Y - 8}" x2="${x}" y2="${Y + 8}" class="dnb-tk dnb-tkf${G.hot === j ? ' hot' : ''}" style="opacity:${G.fine}"/>`; }
      g += `<line x1="${px(A)}" y1="${Y - 13}" x2="${px(A)}" y2="${Y + 13}" class="dnb-tke"/><line x1="${px(B)}" y1="${Y - 13}" x2="${px(B)}" y2="${Y + 13}" class="dnb-tke"/>`;
      // תוויות: הקצוות של הישר הגדול (נעלמות), A ו-B תמיד
      if (G.fine < 0.6) { const o = 1 - G.fine / 0.6; [vl, vh].forEach(v => { if (v !== A && v !== B) g += `<g style="opacity:${o}">${pill(px(v), Y + 31, fmt(v), 'dnb-lb')}</g>`; }); }
      g += pill(Math.max(px(A), 24), Y + 31, ends[0], 'dnb-end' + (G.lbl !== 'ends' ? ' glow' : '')) + pill(Math.min(px(B), W - 24), Y + 31, ends[1], 'dnb-end' + (G.lbl !== 'ends' ? ' glow' : ''));
      if (G.lbl === 'all' || G.lbl === 'two') for (let j = 1; j < (G.lbl === 'two' ? 2 : 10); j++) g += pill(px(A + j * d), j % 2 ? Y + 55 : Y + 31, pad(A + j * d, st.fd), 'dnb-lb');
      // קרשים שנבנו
      G.planks.forEach(p => {
        const x = px(p.v), yy = Y + (p.y || 0);
        g += `<g class="dnb-plank" style="opacity:${p.o == null ? 1 : p.o}"><line x1="${x}" y1="${Y + 8}" x2="${x}" y2="${WY + 6}" class="dnb-pole"/><rect x="${x - 14}" y="${yy + 1}" width="28" height="8" rx="2" class="dnb-wood"/>${G.lbl === 'all' || p.y ? '' : pill(x, Y - 60, fmt(p.v), 'dnb-plb')}</g>`;
      });
      // רמז: איפה המספר שבחרו
      if (G.marker != null) {
        const v = G.marker, x = px(v), t = fmt(v);
        if (x >= 6 && x <= W - 6) g += `<g class="dnb-mk"><line x1="${x}" y1="${Y - 40}" x2="${x}" y2="${Y - 4}"/><polygon points="${x - 6},${Y - 12} ${x + 6},${Y - 12} ${x},${Y - 3}"/>${pill(x, Y - 44, t, 'bad')}</g>`;
        else { const lft = x < 6, ax = lft ? 30 : W - 30; g += `<g class="dnb-mk">${pill(ax, Y - 74, lft ? `◄ ${t}` : `${t} ►`, 'bad')}</g>`; }
      }
      // אזורי לחיצה לשנתות (בגרירה)
      if (G.tok && !G.busy) for (let j = 0; j <= 10; j++) { const x = px(A + j * d), w = (px(B) - px(A)) / 10; g += `<rect x="${x - w / 2}" y="${Y - 26}" width="${w}" height="52" class="dnb-hit" data-j="${j}"><title>השנתה</title></rect>`; }
      q('.dnb-line').innerHTML = g;
      dg.querySelectorAll('.dnb-hit').forEach(h => h.onclick = () => { if (!G.busy && G.tok) dropAt(+h.dataset.j); });
    }
    function drawFlag() {
      const up = G.flag, fy = 104 + (1 - up) * 34;
      q('.dnb-flag').innerHTML = G.st ? `<line x1="388" y1="${Y}" x2="388" y2="96" class="dnb-polef"/><path d="M388 ${fy} l-26 8 l26 8 Z" class="dnb-fl${up >= 1 ? ' up' : ''}"/>` : '';
    }
    function drawTok() {
      const t = G.tok;
      q('.dnb-tok').innerHTML = t ? `<g class="dnb-tk0${G.busy ? '' : ' grab'}" transform="translate(${t.x.toFixed(1)},${t.y.toFixed(1)})"><rect x="-30" y="-14" width="60" height="26" rx="5" class="dnb-wood"/><path d="M-24 -6 h12 M6 4 h16" class="dnb-grain"/><text x="0" y="5" text-anchor="middle" class="dnb-tokt">${fmt(t.v)}</text></g>` : '';
    }
    const paint = () => { drawLine(); drawFlag(); drawTok(); setCh(); };
    // ---------- תנועה ----------
    function hop(x2, done, h = 30) {
      const x1 = G.cx; mood('hop');
      tween(Math.min(900, 380 + Math.abs(x2 - x1) * 2), k => { const e = ease(k); G.cx = x1 + (x2 - x1) * e; G.cy = Y - Math.sin(Math.PI * k) * h; setCh(); }, () => { G.cy = Y; setCh(); mood(''); if (done) done(); });
    }
    function walk(x2, done) {
      const x1 = G.cx; mood('walk');
      tween(Math.abs(x2 - x1) * 7, k => { G.cx = x1 + (x2 - x1) * k; G.cy = Y - Math.abs(Math.sin(k * Math.PI * 8)) * 2; setCh(); }, () => { G.cy = Y; setCh(); mood(''); if (done) done(); });
    }
    function cheer() { mood('cheer'); setTimeout(() => { if (ch.getAttribute('class') === 'cheer') mood(''); }, 1300); }
    function confetti(n = 26) {
      if (still()) return;
      const fx = q('.dnb-fx'), cols = ['#ff7aa8', '#ffd84d', '#5ab8ec', '#72c45c', '#ff9a4d', '#a98bff'];
      for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--dx:${(Math.random() * 2 - 1) * 60}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * 0.4}s`; fx.appendChild(s); setTimeout(() => s.remove(), 2400); }
    }
    function plankIn(v, done) {
      const p = { v, y: -90, o: 0 }; G.planks.push(p);
      tween(520, k => { const e = 1 - Math.pow(1 - k, 3); p.y = -90 * (1 - e); p.o = Math.min(1, k * 3); drawLine(); }, () => { p.y = 0; p.o = 1; drawLine(); if (done) done(); });
    }
    // ---------- מהלך המשחק ----------
    function intro() {
      G.st = null; G.cx = -30; paint();
      q('.dnb-world').innerHTML = worldSVG('meadow');
      map();
      say('<b>שלום! אני צפיפי, בונה דרכים.</b> אני צריכה לעבור את הנהר – מהמספר שעל הגדה שלי אל המספר שעל הגדה השנייה. עוזרים לי לבנות גשר?');
      act(`<div class="dnb-how">
          <div><b>🪵 בוחרים קרש</b><span>מספר שנמצא <b>בין</b> שני הקצוות</span></div>
          <div><b>✋ גוררים קרש</b><span>למקום שלו על ישר המספרים</span></div>
          <div><b>🔢 מרכיבים מספר</b><span>עוד מספר בין הקצוות – לבחירתכם</span></div>
        </div>
        <p class="dnb-note">5 שלבים, בלי שעון. טעות? מקבלים רמז ומנסים שוב.</p>
        <div class="dnb-btns"><button type="button" class="dnb-go" id="dnbStart">🚶 יוצאים לדרך!</button></div>`);
      walk(22, () => { mood('wave'); setTimeout(() => mood(''), 1400); });
      q('#dnbStart').onclick = () => startStage(0);
    }
    function startStage(i) {
      G.si = i; G.st = DNB.stage(i); G.ti = 0; G.planks = []; G.flag = 0; G.bridge = 0; G.marker = null; G.zone = false; G.lbl = 'ends'; G.tok = null;
      const { A, B, d } = G.st, D = d * 10, lo = Math.floor(A / D) * D;
      G.view = [lo, lo + D]; G.fine = 0; G.cx = 22; G.cy = Y;
      q('.dnb-world').innerHTML = worldSVG(G.st.id);
      dg.dataset.world = G.st.id;
      map(); paint(); ask('');
      say(`<b>שלב ${i + 1}: ${G.st.name}.</b> צריך לבנות גשר מ-${E(fmt(A))} ל-${E(fmt(B))}. על הישר הם נראים ממש קרובים… בואו נתקרב!`);
      act(`<div class="dnb-btns"><button type="button" class="dnb-go" id="dnbZoom">🔍 פותחים את הישר</button></div>`);
      q('#dnbZoom').onclick = () => {
        act(''); G.busy = true;
        const v0 = G.view.slice();
        tween(1700, k => { const e = ease(k); G.view = [v0[0] + (A - v0[0]) * e, v0[1] + (B - v0[1]) * e]; G.fine = Math.max(0, (k - 0.45) / 0.55); drawLine(); }, () => {
          G.view = [A, B]; G.fine = 1; G.busy = false; drawLine();
          say(`<b>הקטע נמתח!</b> בין ${E(fmt(A))} ל-${E(fmt(B))} הופיעו 9 שנתות חדשות – וכל שנתה היא מספר. יש מקום לקרשים!`);
          act(`<div class="dnb-btns"><button type="button" class="dnb-go" id="dnbT">🪵 בונים את הקרש הראשון</button></div>`);
          q('#dnbT').onclick = task;
        });
      };
    }
    const used = () => G.planks.map(p => p.v);
    function task() {
      const st = G.st, t = st.tasks[G.ti]; G.tries = 0; G.marker = null; G.zone = false; G.lbl = 'ends'; G.tok = null; G.hot = null; G.bad = [];
      paint();
      const { A, B } = st, n = `קרש ${G.ti + 1} מתוך ${DNB.PER}`;
      if (t.kind === 'pick') {
        say(`${n}: <b>איזה קרש מתאים לגשר?</b> בחרו מספר שנמצא <b>בין</b> ${E(fmt(A))} ל-${E(fmt(B))}.`);
        ask(`בחרו מספר שנמצא <b>בין</b> ${E(fmt(A))} ל-${E(fmt(B))}.`);
        act(`<div class="dnb-opts">${t.opts.map((o, i) => `<button type="button" class="dnb-opt" data-o="${i}"><span dir="ltr">${o.s}</span></button>`).join('')}</div>`);
        dg.querySelectorAll('.dnb-opt').forEach(b => b.onclick = () => { if (G.busy) return; const o = t.opts[+b.dataset.o]; if (o.ok) { b.classList.add('ok'); lockOpts(); good(o.v); } else { b.classList.add('bad'); b.disabled = true; miss(o.v, o.why); } });
      } else if (t.kind === 'drag') {
        say(`${n}: <b>גררו את הקרש ${E(fmt(t.t))} למקום שלו על הגשר.</b> אפשר גם ללחוץ על השנתה הנכונה.`);
        ask(`גררו את ${E(fmt(t.t))} לשנתה שלו על הישר (או לחצו על השנתה).`);
        G.tok = { v: t.t, x: 200, y: 84, hx: 200, hy: 84 };
        act(`<p class="dnb-note">✋ גוררים את הקרש מלמעלה אל השנתה – או לוחצים על השנתה.</p>`);
        paint();
      } else {
        G.ds = ['', '', ''];
        ask(G.planks.length ? `מרכיבים מספר <b>בין</b> ${E(fmt(A))} ל-${E(fmt(B))} – שעוד לא בנינו ממנו קרש.` : `מרכיבים מספר <b>בין</b> ${E(fmt(A))} ל-${E(fmt(B))}.`);
        say(G.planks.length ? `${n}: <b>מרכיבים מספר נוסף</b> בין ${E(fmt(A))} ל-${E(fmt(B))} – מספר שעוד לא בנינו ממנו קרש.` : `${n}: <b>מרכיבים מספר</b> בין ${E(fmt(A))} ל-${E(fmt(B))}.`);
        buildUI();
      }
    }
    const lockOpts = () => dg.querySelectorAll('.dnb-opt').forEach(b => { b.disabled = true; });
    function buildUI() {
      const st = G.st, cur = G.ds.indexOf('');
      act(`<div class="dnb-build" dir="ltr" aria-label="המספר שמרכיבים"><span class="dnb-w">${st.whole}</span><span class="dnb-pt">.</span>${G.ds.map((x, i) => `<span class="dnb-slot${i === cur ? ' cur' : ''}">${x || ''}</span>`).join('')}</div>
        <div class="dnb-pad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" data-k="del" aria-label="מחיקה">⌫</button></div>
        <div class="dnb-btns"><button type="button" class="dnb-go" id="dnbBuild"${G.ds[0] === '' ? ' disabled' : ''}>🔨 בונים את הקרש</button></div>
        ${G.bad.length ? `<p class="dnb-tried">ניסיתם: ${G.bad.map(x => `<span class="eq" dir="ltr">${fmt(x)}</span> ✗`).join(' · ')} – מקלידים מספר חדש.</p>` : ''}`);
      dg.querySelectorAll('.dnb-pad button').forEach(b => b.onclick = () => {
        if (G.busy) return;
        const k = b.dataset.k, i = G.ds.indexOf('');
        if (k === 'del') { const last = i === -1 ? 2 : i - 1; if (last >= 0) G.ds[last] = ''; }
        else if (i !== -1) G.ds[i] = k;
        buildUI();
      });
      q('#dnbBuild').onclick = () => {
        if (G.busy) return;
        const v = DNB.built(st.whole, G.ds); if (v == null) return;
        const why = DNB.judge(st, v, used());
        if (why === 'ok') good(v);
        else if (why === 'used') { G.marker = null; drawLine(); say(`את הקרש ${E(fmt(v))} כבר בנינו 🙂 <b>מצאו מספר אחר</b> בין ${E(fmt(st.A))} ל-${E(fmt(st.B))} – יש עוד הרבה!`); G.ds = ['', '', '']; buildUI(); }
        else { miss(v, why); if (G.tries < 3) { if (!G.bad.includes(v)) G.bad.push(v); G.ds = ['', '', '']; buildUI(); } }
      };
    }
    // גרירה
    const svgPt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    let dragId = null;
    svg.addEventListener('pointerdown', e => {
      if (!G.tok || G.busy || !e.target.closest('.dnb-tk0')) return;
      dragId = e.pointerId; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      const p = svgPt(e); G.tok.ox = p.x - G.tok.x; G.tok.oy = p.y - G.tok.y; e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (dragId !== e.pointerId || !G.tok) return;
      const p = svgPt(e); G.tok.x = Math.max(30, Math.min(W - 30, p.x - G.tok.ox)); G.tok.y = Math.max(20, Math.min(H - 20, p.y - G.tok.oy));
      const j = nearJ(G.tok.x); G.hot = Math.abs(G.tok.y + 14 - Y) < 70 ? j : null; drawTok(); drawLine();
    });
    const endDrag = e => {
      if (dragId !== e.pointerId || !G.tok) return; dragId = null;
      const j = nearJ(G.tok.x); G.hot = null;
      if (Math.abs(G.tok.y + 14 - Y) < 70) dropAt(j); else tokHome();
    };
    svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
    const nearJ = x => Math.max(0, Math.min(10, Math.round((x - px(G.st.A)) / ((px(G.st.B) - px(G.st.A)) / 10))));
    function tokHome(done) {
      const t = G.tok, x1 = t.x, y1 = t.y; G.busy = true;
      tween(360, k => { const e = ease(k); t.x = x1 + (t.hx - x1) * e; t.y = y1 + (t.hy - y1) * e; drawTok(); }, () => { G.busy = false; drawTok(); drawLine(); if (done) done(); });
    }
    function dropAt(j) {
      const st = G.st, t = G.tok, v = st.A + j * st.d, tk = st.tasks[G.ti];
      const x2 = px(v), x1 = t.x, y1 = t.y; G.busy = true;
      tween(300, k => { const e = ease(k); t.x = x1 + (x2 - x1) * e; t.y = y1 + (Y - 14 - y1) * e; drawTok(); }, () => {
        G.busy = false;
        if (v === tk.t) { G.tok = null; drawTok(); good(v); }
        else { q('.dnb-tok').classList.add('shake'); setTimeout(() => q('.dnb-tok').classList.remove('shake'), 500); tokHome(() => missDrag(v)); }
      });
    }
    // תשובה נכונה: הקרש נבנה, צפיפי קופצת אליו
    function good(v) {
      const st = G.st, first = G.tries === 0, dg2 = Math.max(digits(v), st.fd);
      if (first) G.stars++; else if (G.tries < 3) G.fixed++;
      G.marker = null; G.busy = true; map(); ask('');
      if (first) { const s = q('.dnb-stars'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
      const why = `${E(`${pad(st.A, dg2)} &lt; ${pad(v, dg2)} &lt; ${pad(st.B, dg2)}`)}`;
      const extra = st.tasks[G.ti].kind === 'build' ? ' בין כל שני מספרים יש עוד מספרים – גם בין שני מספרים קרובים מאוד.' : st.tasks[G.ti].kind === 'drag' ? ` כל שנתה גדולה ב-${E(fmt(st.d))} מהקודמת.` : '';
      say(`<b>${first ? rnd1(PRAISE) + ' ⭐' : 'נכון! לא ויתרתם 💪'}</b> ${why}${extra}`);
      act('');
      plankIn(v, () => { hop(px(v), () => { cheer(); G.busy = false; G.ti++; next(); }); });
    }
    function next() {
      if (G.ti < DNB.PER) { act(`<div class="dnb-btns"><button type="button" class="dnb-go" id="dnbN">🪵 לקרש הבא</button></div>`); q('#dnbN').onclick = task; q('#dnbN').focus({ preventScroll: true }); return; }
      // שלושה קרשים – משלימים את הגשר וחוצים
      G.busy = true; G.lbl = 'ends';
      say('<b>שלושה קרשים!</b> עכשיו הגשר נשלם…');
      tween(900, k => { G.bridge = k; drawLine(); }, () => {
        walk(px(G.st.B) + 20, () => {
          tween(600, k => { G.flag = k; drawFlag(); }, () => {
            G.flag = 1; drawFlag(); cheer(); confetti(); G.busy = false;
            const last = G.si === STAGES.length - 1;
            say(`<b>הגענו ל-${E(fmt(G.st.B))}! 🎉</b> בין ${E(fmt(G.st.A))} ל-${E(fmt(G.st.B))} מצאנו מקום לשלושה קרשים – ויש שם עוד המון מספרים.`);
            act(`<div class="dnb-btns"><button type="button" class="dnb-go" id="dnbNext">${last ? '🏆 לחגיגת הסיום' : `➜ לשלב הבא: ${STAGES[G.si + 1].icon} ${STAGES[G.si + 1].name}`}</button></div>`);
            q('#dnbNext').onclick = () => last ? finale() : startStage(G.si + 1);
          });
        });
      });
    }
    // טעות: רמז חזותי וניסיון נוסף; בפעם השלישית – בונים יחד
    function why(st, v, w) {
      const dg2 = Math.max(digits(v), st.fd), a = pad(st.A, dg2), b = pad(st.B, dg2), x = pad(v, dg2);
      if (w === 'equal') return `${E(fmt(v))} שווה ל-${E(v === st.A ? fmt(st.A) : fmt(st.B))} – הוא <b>על הקצה</b> של הגשר, לא בין הקצוות.`;
      if (w === 'digits') return `${E(fmt(v))} רק <b>נראה</b> בין ${E(fmt(st.A))} ל-${E(fmt(st.B))}. כותבים עם אותו מספר ספרות: ${E(`${x} &gt; ${b}`)} – הוא אחרי הקצה.`;
      if (w === 'place') return `הספרות זזו למקום אחר: ${E(fmt(v))} קטן בהרבה מ-${E(fmt(st.A))}. ראו את הנקודה האדומה.`;
      if (w === 'long') return `יותר ספרות זה לא אומר "יותר גדול": ${E(`${x} &lt; ${a}`)}.`;
      if (w === 'low' || v < st.A) return `${E(fmt(v))} נמצא <b>לפני</b> ${E(fmt(st.A))} – כותבים עם אותו מספר ספרות: ${E(`${x} &lt; ${a}`)}.`;
      return `${E(fmt(v))} נמצא <b>אחרי</b> ${E(fmt(st.B))} – כותבים עם אותו מספר ספרות: ${E(`${x} &gt; ${b}`)}.`;
    }
    function hint2(st) {
      G.lbl = 'all'; G.zone = true; drawLine();
      return `<div class="dnb-h2">💡 הוספתי לישר את כל ערכי השנתות. כל מספר <b>בתוך הפס הירוק</b> מתאים – גם מספר שבין שתי שנתות.</div>`;
    }
    function miss(v, w) {
      const st = G.st; G.tries++;
      mood('think'); setTimeout(() => { if (ch.getAttribute('class') === 'think') mood(''); }, 1400);
      G.marker = v; G.lbl = 'pad';
      if (G.tries === 1) { drawLine(); say(`<b>כמעט!</b> ${why(st, v, w)} נסו שוב.`); return; }
      if (G.tries === 2) { say(`${why(st, v, w)} ${hint2(st)} <b>נסו שוב.</b>`); return; }
      // בונים יחד
      const tk = st.tasks[G.ti], ans = tk.kind === 'pick' ? tk.ok : DNB.example(st, used());
      if (tk.kind === 'pick') dg.querySelectorAll('.dnb-opt').forEach(b => { if (tk.opts[+b.dataset.o].ok) b.classList.add('ok'); });
      lockOpts();
      say(`בואו נבנה יחד: ${E(fmt(ans))} נמצא בין ${E(fmt(st.A))} ל-${E(fmt(st.B))}.`);
      setTimeout(() => good(ans), still() ? 0 : 1300);
    }
    function missDrag(v) {
      const st = G.st, tk = st.tasks[G.ti]; G.tries++;
      mood('think'); setTimeout(() => { if (ch.getAttribute('class') === 'think') mood(''); }, 1400);
      const dist = (tk.t - st.A) / st.d;
      if (G.tries === 1) { G.lbl = 'two'; drawLine(); say(`<b>כמעט!</b> השנתה הזו היא ${E(pad(v, st.fd))}. כל שנתה גדולה ב-${E(fmt(st.d))} מהקודמת – ספרו מ-${E(fmt(st.A))}: ${E(pad(st.A + st.d, st.fd))}, ${E(pad(st.A + 2 * st.d, st.fd))}, … נסו שוב.`); return; }
      if (G.tries === 2) { G.lbl = 'all'; drawLine(); say(`💡 הוספתי לישר את כל ערכי השנתות. ${E(fmt(tk.t))} = ${E(pad(tk.t, st.fd))} – השנתה ה-${dist} אחרי ${E(fmt(st.A))}. <b>נסו שוב.</b>`); return; }
      say(`בואו נבנה יחד: ${E(fmt(tk.t))} הוא השנתה ה-${dist} אחרי ${E(fmt(st.A))}.`);
      G.busy = true; setTimeout(() => { G.busy = false; dropAt(dist); }, still() ? 0 : 1100);
    }
    function finale() {
      const max = STAGES.length * DNB.PER;
      G.si = STAGES.length; map(); ask('');
      q('.dnb-line').innerHTML = ''; q('.dnb-flag').innerHTML = ''; G.st = null; G.tok = null; drawTok();
      q('.dnb-world').innerHTML = worldSVG('castle') + STAGES.map((s, i) => `<g class="dnb-fin" style="--d:${i * 0.15}s"><line x1="${70 + i * 65}" y1="${Y}" x2="${70 + i * 65}" y2="${Y - 46}" class="dnb-polef"/><path d="M${70 + i * 65} ${Y - 46} l-22 7 l22 7 Z" class="dnb-fl up"/><text x="${58 + i * 65}" y="${Y - 54}" text-anchor="middle" font-size="16">${s.icon}</text></g>`).join('') + `<rect x="0" y="${Y}" width="${W}" height="9" class="dnb-deck"/>`;
      dg.dataset.world = 'castle';
      G.cx = 200; G.cy = Y; setCh(); mood('party'); confetti(40); setTimeout(() => confetti(30), 900);
      say(`<b>עשיתם את זה! 🏆</b> בניתם ${STAGES.length} גשרים ו-${max} קרשים.`);
      act(`<div class="dnb-end"><div class="dnb-endt">⭐ ${G.stars} מתוך ${max} בניסיון הראשון</div>
        ${G.fixed ? `<p>ראיתי שלא ויתרתם: <b>${G.fixed} פעמים</b> תיקנתם אחרי רמז – ככה בדיוק לומדים! 💪</p>` : '<p>כל הקרשים בניסיון הראשון – בנאים אמיתיים! 💪</p>'}
        <div class="dnb-rule">💡 <b>בין כל שני מספרים יש תמיד עוד מספרים.</b> כשהמספרים נראים "צמודים" – מוסיפים אפס בסוף, כמו ${E('0.39 = 0.390')} ו-${E('0.4 = 0.400')}, ומגלים מקום למספרים חדשים.</div></div>
        <div class="dnb-btns"><button type="button" class="dnb-go" id="dnbAgain">🌉 משחק חדש</button><button type="button" class="secondary" id="dnbBack">${backT}</button></div>`);
      q('#dnbAgain').onclick = () => dnBridgeOpen(from);
      q('#dnbBack').onclick = back;
      if (typeof track === 'function') track('צפיפות: משחק', `בונים דרך · סיום · ⭐${G.stars}/${max}`);
    }
    window.__dnBridge = { G, startStage, task, good, finale, DNB };
    intro();
    if (typeof track === 'function') track('צפיפות: משחק', 'בונים דרך · כניסה');
  };
  // כל הכניסות למשחק הצפיפות (דף הנושא, לשונית המשחקים, תוכן העניינים) פותחות את "בונים דרך"
  if (root.dnGameOpen && !root.dnQuizOpen) root.dnQuizOpen = root.dnGameOpen;
  root.dnGameOpen = root.dnBridgeOpen;
  // קישור ישיר: math6.html?grade=6&dngame – פותח את המשחק מיד (כיתה ו')
  try {
    if (root.location && new URLSearchParams(root.location.search).has('dngame') && typeof GRADE !== 'undefined' && GRADE === 6 && typeof EMBED !== 'undefined' && !EMBED && document.getElementById('app')) root.dnBridgeOpen('games');
  } catch (e) { /* */ }
})(typeof window !== 'undefined' ? window : globalThis);
