/* אתגרי חשיבה – ממשק: בית (3 קטגוריות + אתגר מעורב) → רמה → סבב של שאלה אחת בכל פעם → סיכום.
 * בלי שעון, בלי ניקוד תחרותי, בלי שמות. שמירה רק לזמן הלשונית (sessionStorage) – כדי לא לחזור על אותה שאלה. */
(function () {
  'use strict';
  const T = window.THK;
  const $ = id => document.getElementById(id);
  const app = $('app');
  const URLP = new URLSearchParams(location.search);
  const GRADE = URLP.get('grade') || '6';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const teacher = () => !!window.MIC_AUTH && window.MIC_AUTH.teacherOn();
  const LETTERS = ['א', 'ב', 'ג', 'ד'];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- דיווח לאתר הבקרה – אותו טופס כמו באתר, בלי שם ובלי תשובות ---------- */
  const TRACK = { form: 'https://docs.google.com/forms/d/e/1FAIpQLScbU-3oB6Sx3hsec4cxoQQUWUfSnuvGH8X7DOKLR5hldhe6CA/formResponse',
    f: { device: 'entry.218291459', grade: 'entry.2065505054', name: 'entry.1804780443', action: 'entry.285567241', detail: 'entry.1501454704' } };
  function micSess() { // אותו מזהה ביקור אקראי כמו באתר ובסודוקו (לשונית אחת = ביקור אחד)
    try {
      let s = sessionStorage.getItem('mic-s'), r = sessionStorage.getItem('mic-r');
      if (!s || !/^[a-z0-9]{6}$/.test(s)) {
        const a = new Uint8Array(6); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.random() * 256; });
        s = Array.from(a, x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
        const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        let last = ''; try { last = localStorage.getItem('mic-last') || ''; localStorage.setItem('mic-last', today); } catch (e) { /* לא חובה */ }
        const days = /^\d{4}-\d\d-\d\d$/.test(last) ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : -1;
        r = days < 0 ? 'new' : days === 0 ? 'today' : days <= 7 ? 'week' : days <= 30 ? 'month' : 'older';
        sessionStorage.setItem('mic-s', s); sessionStorage.setItem('mic-r', r);
      }
      return ` · s=${s} · r=${r || 'new'}`;
    } catch (e) { return ''; }
  }
  function track(action, detail) {
    const MA = window.MIC_AUTH;
    if (URLP.has('notrack') || URLP.has('teacher') || (MA && MA.isAdmin())) return;
    try {
      const nm = MA && MA.isStaff() ? 'מורה' : ''; // פרטיות: בלי שמות
      const body = new URLSearchParams({ [TRACK.f.device]: 'אתגרי חשיבה' + micSess(), [TRACK.f.grade]: GRADE, [TRACK.f.name]: nm, [TRACK.f.action]: 'אתגרי חשיבה: ' + action, [TRACK.f.detail]: String(detail || '').slice(0, 200) });
      fetch(TRACK.form, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
    } catch (e) { /* לא חובה */ }
  }

  /* ---------- חזרה לאתר – למחברת המצוינות ---------- */
  ['toSite', 'toSite2'].forEach(id => { const a = $(id); if (!a) return; a.href = 'nb6.html?grade=' + encodeURIComponent(GRADE) + '#nb-exc'; a.addEventListener('click', () => { try { sessionStorage.setItem('math-cat', 'exc'); } catch (e) { /* לא חובה */ } }); });

  /* ---------- ציור צורות (SVG) – אותה גאומטריה שהבדיקה משתמשת בה ---------- */
  let uid = 0;
  const INK = '#2a2440';
  const SPOTS = { 1: [[50, 50, 1]], 2: [[27, 50, .48], [73, 50, .48]], 3: [[50, 27, .44], [27, 72, .44], [73, 72, .44]], 4: [[28, 28, .43], [72, 28, .43], [28, 72, .43], [72, 72, .43]],
    5: [[20, 30, .36], [50, 30, .36], [80, 30, .36], [35, 72, .36], [65, 72, .36]], 6: [[20, 30, .34], [50, 30, .34], [80, 30, .34], [20, 72, .34], [50, 72, .34], [80, 72, .34]] };
  function glyph(str) {
    const g = T.gl(str), id = 'hp' + (++uid);
    const fill = g.f === 'b' ? INK : g.f === 's' ? `url(#${id})` : '#fff';
    const base = g.s === 'c' ? '<circle cx="50" cy="50" r="38"/>' : `<polygon points="${T.POLY[g.s].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    const tf = `rotate(${g.r} 50 50)${g.m ? ' translate(100 0) scale(-1 1)' : ''}`;
    const one = `<g transform="${tf}" fill="${fill}" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${base}</g>`;
    const copies = (SPOTS[g.n] || SPOTS[1]).map(([x, y, k]) => `<g transform="translate(${x - 50 * k} ${y - 50 * k}) scale(${k})">${one}</g>`).join('');
    return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(T.describe(g))}"><defs><pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#fff"/><rect width="3.6" height="9" fill="${INK}"/></pattern></defs>${copies}</svg>`;
  }
  const cell = s => s === null ? '<div class="cell q" aria-label="חסר">?</div>' : `<div class="cell">${glyph(s)}</div>`;
  function bgrid(rows, hole, holeQ) {
    const h = rows.length, w = rows[0].length, [r0, c0, hh, ww] = hole || [-1, -1, 0, 0];
    const inH = (i, j) => i >= r0 && i < r0 + hh && j >= c0 && j < c0 + ww;
    const mid = [r0 + Math.floor(hh / 2), c0 + Math.floor(ww / 2)];
    let out = '';
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) out += inH(i, j) ? `<i class="hole${holeQ && i === mid[0] && j === mid[1] ? ' qc' : ''}">${holeQ && i === mid[0] && j === mid[1] ? '?' : ''}</i>` : `<i class="${rows[i][j] === '1' ? 'on' : ''}"></i>`;
    return `<div class="bgrid" style="grid-template-columns:repeat(${w}, auto)" role="img" aria-label="תבנית משבצות">${out}</div>`;
  }
  // איורים לשאלות כמותיות
  const FIGS = {
    match: () => { // שורות של ריבועי גפרורים: 1, 2, 3
      const st = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b5651d" stroke-width="5" stroke-linecap="round"/>`;
      const row = (n, ox) => { let s = ''; for (let i = 0; i < n; i++) { const x = ox + i * 34; s += st(x, 10, x + 30, 10) + st(x, 44, x + 30, 44) + st(x + 32, 12, x + 32, 42); } return s + st(ox - 2, 12, ox - 2, 42); };
      return `<svg viewBox="0 0 330 56" width="330" role="img" aria-label="שורות של 1, 2 ו-3 ריבועים מגפרורים">${row(1, 6)}${row(2, 66)}${row(3, 170)}</svg>`;
    },
    tri: () => { let s = '', ox = 8; for (let k = 1; k <= 4; k++) { for (let r = 0; r < k; r++) for (let c = 0; c <= r; c++) s += `<circle cx="${ox + c * 14 + (k - 1 - r) * 7}" cy="${10 + r * 13}" r="5" fill="${INK}"/>`; s += `<text x="${ox + (k - 1) * 7}" y="72" font-size="12" text-anchor="middle" fill="#4f5668">שלב ${k}</text>`; ox += k * 14 + 26; } return `<svg viewBox="0 0 ${ox} 80" width="${ox * 1.3}" role="img" aria-label="תבנית משולשים של נקודות">${s}</svg>`; },
    chain: () => { // שרשרת עיגולים: שורה תחתונה ומספר מעל כל חץ (משמאל לימין)
      const B = [5, 14, 26, 41, 47], U = ['3', '4', '?', '2'], x = i => 34 + i * 92, xu = i => 80 + i * 92;
      const c = (cx, cy, t, q) => `<circle cx="${cx}" cy="${cy}" r="21" fill="${q ? '#fff6d6' : '#fff'}" stroke="${q ? '#d99a00' : INK}" stroke-width="2.5"/><text x="${cx}" y="${cy + 6}" font-size="17" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`;
      let s = '<defs><marker id="chh" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0L8,4L0,8z" fill="#4f5668"/></marker></defs>';
      for (let i = 0; i < 4; i++) s += `<line x1="${x(i) + 23}" y1="112" x2="${x(i + 1) - 25}" y2="112" stroke="#4f5668" stroke-width="2" marker-end="url(#chh)"/><line x1="${xu(i) + 9}" y1="52" x2="${x(i + 1) - 11}" y2="91" stroke="#4f5668" stroke-width="2" marker-end="url(#chh)"/>`;
      B.forEach((v, i) => { s += c(x(i), 112, v); }); U.forEach((v, i) => { s += c(xu(i), 34, v, v === '?'); });
      return `<svg viewBox="0 0 436 140" width="436" style="max-width:100%;height:auto;direction:ltr" role="img" aria-label="שורה תחתונה: 5, 14, 26, 41, 47. מעל החצים: 3, 4, סימן שאלה, 2">${s}</svg>`;
    },
    venn: () => `<svg viewBox="0 0 260 130" width="260" role="img" aria-label="עיגול שחמט בתוך עיגול מתמטיקה, ורוני מחוץ לשניהם"><ellipse cx="120" cy="65" rx="100" ry="58" fill="#efe8f8" stroke="${INK}" stroke-width="2"/><ellipse cx="135" cy="72" rx="44" ry="30" fill="#fff" stroke="${INK}" stroke-width="2" stroke-dasharray="5 3"/><text x="135" y="77" font-size="14" text-anchor="middle">שחמט</text><text x="80" y="38" font-size="14" text-anchor="middle">מתמטיקה</text><circle cx="243" cy="65" r="6" fill="${INK}"/><text x="243" y="92" font-size="13" text-anchor="middle">רוני</text></svg>`
  };
  function bars(b) { // עמודות עם המספר מעל כל עמודה (לא תלוי בצבע). היום הראשון מימין
    const n = b.v.length, W = 60, max = Math.max(...b.v), H = 120, w = n * W + 20;
    const cols = b.v.map((v, i) => { const x = w - 10 - (i + 1) * W + 12, h = Math.round(v / max * H); return `<rect x="${x}" y="${H + 20 - h}" width="${W - 24}" height="${h}" fill="#b9a6dc" stroke="${INK}" stroke-width="1.5"/><text x="${x + (W - 24) / 2}" y="${H + 14 - h}" font-size="15" font-weight="700" text-anchor="middle">${v}</text><text x="${x + (W - 24) / 2}" y="${H + 40}" font-size="15" text-anchor="middle">${b.l[i]}</text>`; }).join('');
    return `<div class="fig"><svg viewBox="0 0 ${w} ${H + 50}" width="${w}" role="img" aria-label="תרשים עמודות: ${b.l.map((l, i) => l + ' ' + b.v[i]).join(', ')}"><line x1="6" y1="${H + 20}" x2="${w - 6}" y2="${H + 20}" stroke="${INK}" stroke-width="2"/>${cols}</svg></div>`;
  }
  // תרגילים בתוך משפט בעברית – תמיד משמאל לימין (כמו SBD.eqWrap בסודוקו): עוטפים כל רצף של מספרים ופעולות
  // חילוק ":" רק עם רווח משני הצדדים (אחרת זו נקודתיים של משפט: "רבע מ-32: ...")
  const NUM = '\\d+(?:[.,/]\\d+)?';
  const EQ_RE = new RegExp(`${NUM}(?:(?:\\s*[+\\-−×=<>]\\s*|\\s+:\\s+)${NUM})+`, 'g');
  const eqWrap = html => String(html).split(/(<[^>]*>)/).map(part => part.startsWith('<') ? part : part.replace(EQ_RE, m => `<span class="eq" dir="ltr">${m}</span>`)).join('');
  const ROT_TXT = { 90: 'רבע סיבוב עם כיוון השעון', '-90': 'רבע סיבוב נגד כיוון השעון', 180: 'חצי סיבוב', 270: 'שלושה רבעים של סיבוב עם כיוון השעון' };

  /* ---------- מצב ---------- */
  let R = null; // הסבב הנוכחי
  const seen = (() => { try { return new Set(JSON.parse(sessionStorage.getItem('thk-seen') || '[]')); } catch (e) { return new Set(); } })();
  const saveSeen = () => { try { sessionStorage.setItem('thk-seen', JSON.stringify([...seen])); } catch (e) { /* לא חובה */ } };
  const catName = c => c === 'mix' ? 'אתגר מעורב' : T.CATS.find(x => x.id === c).name;
  const lvName = lv => lv === 0 ? 'מהקל לקשה' : 'רמה ' + T.LEVELS[lv];

  function pick(pool, k) { // קודם שאלות שעוד לא נראו בלשונית הזו, ובלי אותו סוג פעמיים ברצף כשאפשר
    const fresh = shuffle(pool.filter(q => !seen.has(q.id))), old = shuffle(pool.filter(q => seen.has(q.id)));
    return fresh.concat(old).slice(0, k);
  }
  function spread(list) { const out = []; let rest = list.slice(); while (rest.length) { const i = rest.findIndex(q => !out.length || q.sub !== out[out.length - 1].sub || q.lv !== out[out.length - 1].lv); const k = i < 0 ? 0 : i; out.push(rest[k]); rest.splice(k, 1); } return out; }
  function buildRound(cat, lv) {
    const cats = cat === 'mix' ? T.CATS.map(c => c.id) : [cat];
    const lvs = lv ? [lv] : [1, 2, 3];
    let list = [];
    if (cat === 'mix') { const per = lv ? 2 : 1; lvs.forEach(l => cats.forEach(c => { list.push(...pick(T.Q.filter(q => q.cat === c && q.lv === l), per)); })); }
    else if (lv) list = pick(T.Q.filter(q => q.cat === cat && q.lv === lv), 6);
    else lvs.forEach(l => list.push(...pick(T.Q.filter(q => q.cat === cat && q.lv === l), 2)));
    // בתוך כל רמה – ערבוב קל של הסוגים; הרמות נשארות מהקלה לקשה
    list = lvs.flatMap(l => spread(shuffle(list.filter(q => q.lv === l))));
    return { cat, lv, list, i: 0, res: [], order: list.map(q => shuffle([0, 1, 2, 3])) };
  }

  /* ---------- ניווט ---------- */
  function show(html, focusSel) { app.innerHTML = html; window.scrollTo(0, 0); const f = focusSel && app.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  function push(s) { try { history.pushState({ s }, '', '#' + s); } catch (e) { /* קובץ מקומי */ } }
  window.addEventListener('popstate', () => { const s = (history.state && history.state.s) || ''; if (s.startsWith('lv-')) levelScreen(s.slice(3), true); else homeScreen(true); });

  /* ---------- בית ---------- */
  function homeScreen(noPush) {
    if (!noPush) push('home');
    R = null;
    const tile = (id, ic, nm, ds, cls) => `<button type="button" class="tile${cls ? ' ' + cls : ''}" data-cat="${id}"><span class="ti" aria-hidden="true">${ic}</span><span class="tn">${nm}</span><span class="td">${ds}</span></button>`;
    show(`<div class="hero"><div class="ic" aria-hidden="true">💡</div><h1>אתגרי חשיבה</h1><p class="sub">מילולי, כמותי וצורני</p>
        <p class="muted">שאלה אחת בכל פעם, ואחרי כל תשובה – הסבר שמראה איך חושבים. בלי שעון ובלי לחץ.</p></div>
      <div class="tiles">${T.CATS.map(c => tile(c.id, c.icon, c.name, c.desc)).join('')}${tile('mix', '🎲', 'אתגר מעורב', 'שאלות משלושת סוגי החשיבה יחד', 'mix')}</div>
      <p class="note">כל השאלות נכתבו במיוחד לאתר, לתרגול חשיבה בסגנון כללי של שאלות חשיבה. זו לא הכנה רשמית לאף מבחן.</p>`);
    app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => levelScreen(b.dataset.cat));
  }

  /* ---------- בחירת רמה ---------- */
  const LV_DESC = { 1: 'חוק אחד ברור – מתחילים כאן', 2: 'שני צעדים או שני חוקים יחד', 3: 'חושבים לעומק ובודקים כל אפשרות' };
  function levelScreen(cat, noPush) {
    if (!noPush) push('lv-' + cat);
    R = null;
    const c = T.CATS.find(x => x.id === cat);
    const subs = [...new Set(Object.entries(T.SUBS).filter(([, s]) => cat === 'mix' || s.cat === cat).map(([, s]) => s.name))];
    show(`<button type="button" class="back" id="bkHome">→ לבחירת קטגוריה</button>
      <h1>${c ? c.icon + ' ' + c.name : '🎲 אתגר מעורב'}</h1>
      ${cat === 'mix' ? '<p class="muted">שאלות מילוליות, כמותיות וצורניות – לסירוגין.</p>' : `<ul class="subs" aria-label="סוגי השאלות">${subs.map(s => `<li>${s}</li>`).join('')}</ul>`}
      <h2 style="margin-top:14px">באיזו רמה?</h2>
      <div class="lvls">${[1, 2, 3].map(lv => `<button type="button" class="lv" data-lv="${lv}"><span class="ln"><span class="dots" aria-hidden="true">${'●'.repeat(lv)}${'○'.repeat(3 - lv)}</span> ${T.LEVELS[lv]}</span><span class="ld">${LV_DESC[lv]}</span></button>`).join('')}
        <button type="button" class="lv" data-lv="0"><span class="ln">מהקל לקשה</span><span class="ld">קצת מכל רמה, בסדר עולה</span></button></div>`, '#bkHome');
    $('bkHome').onclick = () => homeScreen();
    app.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { R = buildRound(cat, +b.dataset.lv); qScreen(); });
  }

  /* ---------- שאלה ---------- */
  function qBody(q) {
    if (q.cat !== 's') return `<div class="qbody">${/^<(p|table)/.test(q.q) ? eqWrap(q.q) : `<div class="big">${eqWrap(q.q)}</div>`}${q.bars ? bars(q.bars) : ''}${q.fig && FIGS[q.fig] ? `<div class="fig">${FIGS[q.fig]()}</div>` : ''}${q.q2 || ''}</div>`;
    if (q.seq) return `<div class="qbody"><div class="srow">${q.seq.map(cell).join('')}${q.seq.includes(null) ? '' : cell(null)}</div></div>`;
    if (q.mx) return `<div class="qbody"><div class="mxg">${q.mx.flat().map(cell).join('')}</div></div>`;
    if (q.src) return `<div class="qbody"><p style="text-align:center">מסובבים את הצורה <b>${ROT_TXT[q.turn]}</b>.</p><div class="rotbox"><div class="cell">${glyph(q.src)}</div><span class="turn" aria-hidden="true">${q.turn < 0 ? '↺' : '↻'}</span><div class="cell q">?</div></div></div>`;
    if (q.grid) return `<div class="qbody"><p style="text-align:center">${q.sym === 'v' ? 'התבנית סימטרית לקו האנכי שבאמצע.' : 'לתבנית יש שני קווי סימטריה – אנכי ואופקי.'}</p><div class="fig">${bgrid(q.grid, q.hole, true)}</div></div>`;
    return '';
  }
  function optHTML(q, k) {
    const o = q.opts[k];
    if (q.cat !== 's') return `<span class="ot">${eqWrap(o)}</span>`;
    if (q.grid) return bgrid(o);
    return glyph(o);
  }
  function qScreen() {
    const q = R.list[R.i], ord = R.order[R.i], n = R.list.length, sub = T.SUBS[q.sub];
    const prog = R.list.map((_, i) => `<span class="${i < R.i ? 'done' : i === R.i ? 'cur' : ''}"></span>`).join('');
    show(`<div class="qbar"><button type="button" class="back" id="bkCat">→ לבחירת קטגוריה</button><span class="pc">שאלה ${R.i + 1} מתוך ${n}</span></div>
      <div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${R.i + 1}" aria-label="התקדמות בסבב">${prog}</div>
      <section class="qcard">
        <span class="chip">${sub.name} · ${T.LEVELS[q.lv]}</span>
        <p class="ins">${sub.ins}</p>
        ${qBody(q)}
        <div class="opts${q.cat === 's' ? ' shp' : ''}" role="group" aria-label="אפשרויות תשובה">${ord.map((k, j) => `<button type="button" class="opt" data-k="${k}" aria-label="${LETTERS[j]}: ${q.cat === 's' ? (q.grid ? 'אפשרות ' + LETTERS[j] : esc(T.describe(q.opts[k]))) : esc(q.opts[k].replace(/<[^>]*>/g, ''))}"><span class="ol" aria-hidden="true">${LETTERS[j]}</span>${optHTML(q, k)}</button>`).join('')}</div>
        <div id="fbBox"></div>
        ${teacher() ? '<div class="tacts" id="tActs"><button type="button" class="btn tch" id="tSol">👁️ הצגת הפתרון (מורה)</button><button type="button" class="btn tch" id="tSkip">דילוג לשאלה הבאה (מורה)</button></div>' : ''}
      </section>`);
    $('bkCat').onclick = () => homeScreen();
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.k));
    if ($('tSol')) $('tSol').onclick = () => answer(null, true);
    if ($('tSkip')) $('tSkip').onclick = () => next(true);
  }
  function answer(k, reveal) {
    const q = R.list[R.i], good = k === q.ans;
    app.querySelectorAll('.opt').forEach(b => {
      const bk = +b.dataset.k; b.disabled = true;
      if (bk === q.ans) { b.classList.add('right'); b.insertAdjacentHTML('beforeend', '<span class="om">✓ התשובה הנכונה</span>'); }
      else if (bk === k) { b.classList.add('wrong'); b.insertAdjacentHTML('beforeend', '<span class="om">✗ הבחירה שלך</span>'); }
    });
    if (!reveal) { R.res[R.i] = good; seen.add(q.id); saveSeen(); }
    const last = R.i === R.list.length - 1;
    const head = reveal ? 'הפתרון' : good ? 'נכון! 🎉' : 'לא בדיוק – בואו נבין יחד';
    $('fbBox').innerHTML = `<div class="fb ${reveal || good ? 'ok' : 'no'}" tabindex="-1" id="fb">
        <p class="fh">${head}</p>
        <p class="way">דרך החשיבה:</p><p>${eqWrap(q.ex)}</p>${q.exFig && FIGS[q.exFig] ? `<div class="fig">${FIGS[q.exFig]()}</div>` : ''}
        <p class="tip">💡 <b>לפעם הבאה:</b> ${T.SUBS[q.sub].tip}</p>
      </div>
      <div class="acts"><button type="button" class="btn" id="nxt">${last ? 'לסיכום הסבב ←' : 'לשאלה הבאה ←'}</button><span class="grow"></span><button type="button" class="btn sec" id="toCat">לבחירת קטגוריה</button></div>`;
    if ($('tActs')) $('tActs').hidden = true;
    $('sr').textContent = reveal ? 'הפתרון מוצג' : good ? 'נכון' : 'לא נכון. ההסבר מוצג';
    $('nxt').onclick = () => next();
    $('toCat').onclick = () => homeScreen();
    const fb = $('fb'); fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); $('nxt').focus({ preventScroll: true });
  }
  function next(skip) {
    if (skip) R.res[R.i] = null; // דילוג של מורה – לא נספר
    if (R.i < R.list.length - 1) { R.i++; return qScreen(); }
    summary();
  }

  /* ---------- סיכום ---------- */
  function summary() {
    const done = R.res.filter(x => x !== null && x !== undefined), k = done.filter(Boolean).length, n = done.length;
    const msg = !n ? 'הסבב הסתיים.' : k === n ? 'כל הכבוד – חשבתם נכון בכל השאלות!' : k >= n / 2 ? 'יפה מאוד! קראו שוב את ההסברים של השאלות שסומנו – שם מסתתרת דרך החשיבה.' : 'כל שאלה שמבינים את ההסבר שלה היא צעד קדימה. כדאי לנסות סבב נוסף.';
    track('סיום סבב', `${catName(R.cat)} · ${lvName(R.lv)} · ${k}/${n}`);
    show(`<div class="sum"><div class="big" aria-hidden="true">🌟</div><h1>סיימתם את הסבב!</h1>
        ${n ? `<p>עניתם נכון על <b>${k}</b> מתוך <b>${n}</b> שאלות.</p>` : ''}<p class="muted">${msg}</p></div>
      <ul class="sumlist">${R.list.map((q, i) => R.res[i] === null || R.res[i] === undefined ? '' : `<li><span class="mk ${R.res[i] ? 'y' : 'n'}" aria-label="${R.res[i] ? 'נכון' : 'כדאי לחזור'}">${R.res[i] ? '✓' : '↺'}</span><span>${T.SUBS[q.sub].name} · ${T.LEVELS[q.lv]}</span></li>`).join('')}</ul>
      <div class="acts" style="justify-content:center"><button type="button" class="btn" id="again">סבב נוסף באותה בחירה</button><button type="button" class="btn sec" id="toCat">לבחירת קטגוריה</button></div>`, '#again');
    const { cat, lv } = R;
    $('again').onclick = () => { R = buildRound(cat, lv); qScreen(); };
    $('toCat').onclick = () => homeScreen();
  }

  // בדיקות: גישה למצב ולציור
  window.THKAPP = { eqWrap, glyph, buildRound, get R() { return R; }, start: (cat, lv) => { R = buildRound(cat, lv); qScreen(); }, only: (ids, ord) => { const list = ids.map(id => T.Q.find(q => q.id === id)); R = { cat: 'mix', lv: 0, list, i: 0, res: [], order: list.map(() => ord || shuffle([0, 1, 2, 3])) }; qScreen(); }, answer, levelScreen, homeScreen };
  try { if (!sessionStorage.getItem('thk-vis')) { sessionStorage.setItem('thk-vis', '1'); track('כניסה', 'כיתה ' + GRADE); } } catch (e) { /* לא חובה */ }
  try { history.replaceState({ s: 'home' }, '', location.pathname + location.search); } catch (e) { /* קובץ מקומי */ }
  homeScreen(true);
})();
