/* שאלות לדוגמה למבחני מחוננים – ממשק: בית (3 קטגוריות + סבב מעורב) → סוג שאלה או רמה → שאלה אחת בכל פעם → סיכום.
 * סוגי מענה: בחירה, הקלדת מספר, סידור (גרירה או חצים ▲▼), נכון / לא נכון / לא ניתן לדעת.
 * בלי הגבלת זמן, בלי שמות. שמירה רק לזמן הלשונית (sessionStorage) – כדי לא לחזור על אותה שאלה. */
(function () {
  'use strict';
  const G = window.GFT;
  const $ = id => document.getElementById(id);
  const app = $('app');
  const URLP = new URLSearchParams(location.search);
  const GRADE = URLP.get('grade') || '6';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const strip = s => String(s).replace(/<[^>]*>/g, '');
  const teacher = () => !!window.MIC_AUTH && window.MIC_AUTH.teacherOn();
  const LETTERS = ['א', 'ב', 'ג', 'ד'];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- דיווח לאתר הבקרה – אותו טופס כמו באתר, בלי שם ובלי תשובות ---------- */
  const TRACK = { form: 'https://docs.google.com/forms/d/e/1FAIpQLScbU-3oB6Sx3hsec4cxoQQUWUfSnuvGH8X7DOKLR5hldhe6CA/formResponse',
    f: { device: 'entry.218291459', grade: 'entry.2065505054', name: 'entry.1804780443', action: 'entry.285567241', detail: 'entry.1501454704' } };
  const TNAME = 'שאלות מחוננים';
  function micSess() { // אותו מזהה ביקור אקראי כמו באתר (לשונית אחת = ביקור אחד)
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
      const body = new URLSearchParams({ [TRACK.f.device]: TNAME + micSess(), [TRACK.f.grade]: GRADE, [TRACK.f.name]: nm, [TRACK.f.action]: TNAME + ': ' + action, [TRACK.f.detail]: String(detail || '').slice(0, 200) });
      fetch(TRACK.form, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
    } catch (e) { /* לא חובה */ }
  }

  /* ---------- חזרה לאתר – למחברת המצוינות ---------- */
  ['toSite', 'toSite2'].forEach(id => { const a = $(id); if (!a) return; a.href = 'nb6.html?grade=' + encodeURIComponent(GRADE) + '#nb-exc'; a.addEventListener('click', () => { try { sessionStorage.setItem('math-cat', 'exc'); } catch (e) { /* לא חובה */ } }); });

  // תרגילים בתוך משפט בעברית – תמיד משמאל לימין (כמו באתגרי החשיבה)
  const NUM = '\\d+(?:[.,]\\d+)?';
  const EQ_RE = new RegExp(`${NUM}(?:(?:\\s*[+\\-−×=<>]\\s*|\\s+:\\s+)${NUM})+`, 'g');
  const eqWrap = html => { let depth = 0; return String(html).split(/(<[^>]*>)/).map(part => { if (part.startsWith('<')) { if (/^<span class="eq"/.test(part)) depth++; else if (depth && part === '</span>') depth--; return part; } return depth ? part : part.replace(EQ_RE, m => `<span class="eq" dir="ltr">${m}</span>`); }).join(''); };

  /* ---------- מצב ---------- */
  let R = null; // הסבב הנוכחי
  const seen = (() => { try { return new Set(JSON.parse(sessionStorage.getItem('gft-seen') || '[]')); } catch (e) { return new Set(); } })();
  const saveSeen = () => { try { sessionStorage.setItem('gft-seen', JSON.stringify([...seen])); } catch (e) { /* לא חובה */ } };
  const catOf = id => G.CATS.find(x => x.id === id);
  const selName = s => s.sub ? G.SUBS[s.sub].name : s.cat === 'mix' ? 'סבב מעורב' : catOf(s.cat).name;
  const lvName = lv => lv ? 'רמה ' + G.LEVELS[lv] : 'מהקל לקשה';

  function pick(pool, k) { // קודם שאלות שעוד לא נראו בלשונית
    const fresh = shuffle(pool.filter(q => !seen.has(q.id))), old = shuffle(pool.filter(q => seen.has(q.id)));
    return fresh.concat(old).slice(0, k);
  }
  function spread(list) { const out = []; const rest = list.slice(); while (rest.length) { const i = rest.findIndex(q => !out.length || q.sub !== out[out.length - 1].sub); const k = i < 0 ? 0 : i; out.push(rest[k]); rest.splice(k, 1); } return out; }
  // sel = { cat, sub?, lv } ; lv 0 = מהקל לקשה
  function buildRound(sel) {
    const { cat, sub, lv } = sel, lvs = lv ? [lv] : [1, 2, 3];
    const inSel = q => sub ? q.sub === sub : cat === 'mix' ? true : q.cat === cat;
    let list = [];
    if (cat === 'mix' && !sub) { const per = lv ? 2 : 1; lvs.forEach(l => G.CATS.forEach(c => list.push(...pick(G.Q.filter(q => q.cat === c.id && q.lv === l), per)))); }
    else if (lv) list = pick(G.Q.filter(q => inSel(q) && q.lv === lv), 6);
    else lvs.forEach(l => list.push(...pick(G.Q.filter(q => inSel(q) && q.lv === l), 2)));
    list = lvs.flatMap(l => spread(shuffle(list.filter(q => q.lv === l))));
    return { sel, list, i: 0, res: [] };
  }

  /* ---------- ניווט ---------- */
  function show(html, focusSel) { app.innerHTML = html; window.scrollTo(0, 0); const f = focusSel && app.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  function push(s) { try { history.pushState({ s }, '', '#' + s); } catch (e) { /* קובץ מקומי */ } }
  window.addEventListener('popstate', () => { const s = (history.state && history.state.s) || ''; if (s.startsWith('c-')) catScreen(s.slice(2), true); else homeScreen(true); });

  /* ---------- בית ---------- */
  function homeScreen(noPush) {
    if (!noPush) push('home');
    R = null;
    const tile = (id, ic, nm, ds, cls) => `<button type="button" class="tile${cls ? ' ' + cls : ''}" data-cat="${id}"><span class="ti" aria-hidden="true">${ic}</span><span class="tn">${nm}</span><span class="td">${ds}</span></button>`;
    show(`<div class="hero"><div class="ic" aria-hidden="true">🧠</div><h1>אתגרי חשיבה</h1><p class="sub">שאלות לדוגמה למבחני מחוננים</p>
        <p class="muted">שאלה אחת בכל פעם. אחרי כל תשובה – הסבר איך מגיעים אליה. תרגול בלי הגבלת זמן.</p></div>
      <div class="tiles">${G.CATS.map(c => tile(c.id, c.icon, c.name, c.desc)).join('')}${tile('mix', '🎲', 'סבב מעורב', 'שאלות משלושת התחומים יחד', 'mix')}</div>
      <p class="note">כל השאלות מקוריות ונכתבו במיוחד לאתר – תרגול חשיבה בסגנון שאלות של מבחני מחוננים. זו לא הכנה רשמית של משרד החינוך, והשאלות אינן לקוחות ממבחן אמיתי.</p>`);
    app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => catScreen(b.dataset.cat));
  }

  /* ---------- קטגוריה: סוג שאלה או רמה ---------- */
  const LV_DESC = { 1: 'צעד אחד ברור – מתחילים כאן', 2: 'שני צעדים או שני רמזים יחד', 3: 'חושבים לעומק ובודקים כל אפשרות' };
  function catScreen(cat, noPush) {
    if (!noPush) push('c-' + cat);
    R = null;
    const c = catOf(cat), subs = Object.entries(G.SUBS).filter(([, s]) => s.cat === cat);
    show(`<button type="button" class="back" id="bkHome">→ לתפריט הפעילות</button>
      <h1>${c ? c.icon + ' ' + c.name : '🎲 סבב מעורב'}</h1>
      ${c ? `<h2 style="margin-top:10px">תרגול לפי סוג שאלה</h2><p class="muted small">6 שאלות מאותו סוג, מהקלה לקשה.</p>
        <div class="types">${subs.map(([id, s]) => `<button type="button" data-sub="${id}">${s.name}</button>`).join('')}</div>
        <h2 style="margin-top:16px">או: כל הסוגים יחד – באיזו רמה?</h2>` : '<p class="muted">שאלות כמותיות, מילוליות והיגיון – לסירוגין.</p><h2 style="margin-top:14px">באיזו רמה?</h2>'}
      <div class="lvls">${[1, 2, 3].map(lv => `<button type="button" class="lv" data-lv="${lv}"><span class="ln"><span class="dots" aria-hidden="true">${'●'.repeat(lv)}${'○'.repeat(3 - lv)}</span> ${G.LEVELS[lv]}</span><span class="ld">${LV_DESC[lv]}</span></button>`).join('')}
        <button type="button" class="lv" data-lv="0"><span class="ln">מהקל לקשה</span><span class="ld">קצת מכל רמה, בסדר עולה</span></button></div>`, '#bkHome');
    $('bkHome').onclick = () => homeScreen();
    app.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => start({ cat, sub: b.dataset.sub, lv: 0 }));
    app.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => start({ cat, lv: +b.dataset.lv }));
  }
  function start(sel) { R = buildRound(sel); qScreen(); }

  /* ---------- גוף השאלה ---------- */
  const nb = v => v === null ? '<span class="nb q" aria-label="חסר">?</span>' : v === '' ? '<span class="nb e" aria-label="משבצת ריקה"></span>' : `<span class="nb">${v}</span>`;
  function qBody(q) {
    if (q.seq) return `<div class="qbody"><div class="numrow" role="img" aria-label="סדרה: ${q.seq.map(v => v === null ? 'חסר' : v).join(', ')}">${q.seq.map(nb).join('')}</div></div>`;
    if (q.pair) {
      const n = q.pair.top.length;
      return `<div class="qbody"><p style="text-align:center">כל חץ פועל לפי <b>אותו חוק</b>.</p><div class="fig c"><div class="pair" style="grid-template-columns:repeat(${n}, auto)">${q.pair.top.map(nb).join('')}${q.pair.top.map(() => '<span class="ar" aria-hidden="true">↓</span>').join('')}${q.pair.bot.map(nb).join('')}</div></div></div>`;
    }
    if (q.pyr) return `<div class="qbody"><p style="text-align:center">כל לבנה שווה ל<b>סכום שתי הלבנים</b> שמתחתיה.</p><div class="pyr">${q.pyr.map(r => `<div class="pr">${r.map(nb).join('')}</div>`).join('')}</div></div>`;
    if (q.sub === 'est') return `<div class="qbody"><div class="big">${q.q} <span class="eq" dir="ltr">≈ ?</span></div></div>`;
    if (q.c) return `<div class="qbody">${eqWrap(q.q)}<ol class="clues">${q.c.map(([t]) => `<li>${eqWrap(esc(t))}</li>`).join('')}</ol></div>`;
    return `<div class="qbody">${eqWrap(q.q)}</div>`;
  }

  /* ---------- סוגי מענה ---------- */
  function answerUI(q) {
    if (q.type === 'ch') {
      const long = ['best', 'story', 'sent'].includes(q.sub);
      R.ord = shuffle([0, 1, 2, 3]);
      return `<div class="opts${long ? ' long' : ''}" role="group" aria-label="אפשרויות תשובה">${R.ord.map((k, j) => `<button type="button" class="opt" data-k="${k}"><span class="ol" aria-hidden="true">${LETTERS[j]}</span><span class="ot">${eqWrap(q.opts[k])}</span></button>`).join('')}</div>`;
    }
    if (q.type === 'num') return `<div class="ansrow"><label for="numIn" class="sr">התשובה</label><input id="numIn" type="text" inputmode="decimal" autocomplete="off" placeholder="?" aria-label="הקלידו את התשובה">${q.unit ? `<span class="unit">${q.unit}</span>` : ''}<button type="button" class="btn" id="chk" disabled>בדיקה</button></div>`;
    if (q.type === 'ord') {
      let start = shuffle(q.keys);
      for (let t = 0; t < 20 && start.join('|') === q.ans.join('|'); t++) start = shuffle(q.keys);
      return `<div class="ordwrap"><p class="ordend">▲ ${q.top}</p><ol class="ordl" id="ordl" aria-label="רשימה לסידור">${start.map(ordItem).join('')}</ol><p class="ordend">▼ ${q.bottom}</p>
        <div class="acts chk"><button type="button" class="btn" id="chk">בדיקה</button><span class="small muted">אפשר לגרור, או ללחוץ על ▲ ▼</span></div></div>`;
    }
    if (q.type === 'tfu') return `<ul class="tfl">${q.claims.map((c, i) => `<li data-i="${i}"><p class="ct">${i + 1}. ${eqWrap(esc(c.t))}</p><div class="tb" role="group" aria-label="טענה ${i + 1}">${['T', 'F', 'U'].map(a => `<button type="button" data-a="${a}" aria-pressed="false">${G.TF[a]}</button>`).join('')}</div></li>`).join('')}</ul>
      <div class="acts chk"><button type="button" class="btn" id="chk" disabled>בדיקה</button><span class="small muted" id="tfLeft">סמנו תשובה לכל שלוש הטענות</span></div>`;
    return '';
  }
  const ordItem = k => `<li data-k="${esc(k)}"><span class="pos" aria-hidden="true"></span><span class="grip" aria-hidden="true">⠿</span><span class="it">${eqWrap(esc(k))}</span><span class="mv"><button type="button" data-mv="-1" aria-label="למעלה: ${esc(k)}">▲</button><button type="button" data-mv="1" aria-label="למטה: ${esc(k)}">▼</button></span></li>`;

  function ordRefresh() {
    const lis = [...$('ordl').children];
    lis.forEach((li, i) => { li.querySelector('.pos').textContent = i + 1; const up = li.querySelector('[data-mv="-1"]'), dn = li.querySelector('[data-mv="1"]'); if (up) up.disabled = i === 0 || R.done; if (dn) dn.disabled = i === lis.length - 1 || R.done; });
  }
  function ordWire() {
    const ul = $('ordl');
    ul.addEventListener('click', e => {
      const b = e.target.closest('[data-mv]'); if (!b || R.done) return;
      const li = b.closest('li'), d = +b.dataset.mv;
      if (d < 0 && li.previousElementSibling) ul.insertBefore(li, li.previousElementSibling);
      if (d > 0 && li.nextElementSibling) ul.insertBefore(li.nextElementSibling, li);
      ordRefresh();
      const again = li.querySelector(`[data-mv="${d}"]`); (again.disabled ? li.querySelector(`[data-mv="${-d}"]`) : again).focus();
      $('sr').textContent = `${li.dataset.k} במקום ${[...ul.children].indexOf(li) + 1}`;
    });
    // גרירה – עכבר ומגע (Pointer Events). גוררים מכל מקום בשורה חוץ מהכפתורים
    let drag = null;
    ul.addEventListener('pointerdown', e => {
      const li = e.target.closest('li'); if (!li || R.done || e.target.closest('button')) return;
      e.preventDefault();
      drag = { li, y0: e.clientY, id: e.pointerId }; li.classList.add('drag');
      try { li.setPointerCapture(e.pointerId); } catch (err) { /* לא חובה */ }
    });
    ul.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const li = drag.li; let dy = e.clientY - drag.y0;
      const prev = li.previousElementSibling, next = li.nextElementSibling;
      if (prev && dy < -prev.offsetHeight / 2) { const t0 = li.offsetTop; ul.insertBefore(prev, li.nextSibling); /* מזיזים את השכן – הזזת הפריט הנגרר עצמו מבטלת את הגרירה */ drag.y0 += li.offsetTop - t0; ordRefresh(); }
      else if (next && dy > next.offsetHeight / 2) { const t0 = li.offsetTop; ul.insertBefore(next, li); drag.y0 += li.offsetTop - t0; ordRefresh(); }
      dy = e.clientY - drag.y0;
      li.style.transform = `translateY(${dy}px)`;
    });
    const end = e => { if (!drag || (e && e.pointerId !== drag.id)) return; drag.li.style.transform = ''; drag.li.classList.remove('drag'); $('sr').textContent = `${drag.li.dataset.k} במקום ${[...ul.children].indexOf(drag.li) + 1}`; drag = null; };
    ul.addEventListener('pointerup', end); ul.addEventListener('pointercancel', end); ul.addEventListener('lostpointercapture', end);
    ordRefresh();
  }

  /* ---------- שאלה ---------- */
  function qScreen() {
    const q = R.list[R.i], n = R.list.length, sub = G.SUBS[q.sub];
    R.done = false;
    const prog = R.list.map((_, i) => `<span class="${i < R.i ? 'done' : i === R.i ? 'cur' : ''}"></span>`).join('');
    show(`<div class="qbar"><button type="button" class="back" id="bkCat">→ לתפריט הפעילות</button><span class="pc">שאלה ${R.i + 1} מתוך ${n}</span></div>
      <div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${R.i + 1}" aria-label="התקדמות בסבב">${prog}</div>
      <section class="qcard">
        <span class="chip">${sub.name} · ${G.LEVELS[q.lv]}</span>
        <p class="ins">${sub.ins}</p>
        ${qBody(q)}
        ${answerUI(q)}
        <div id="fbBox"></div>
        ${teacher() ? '<div class="tacts" id="tActs"><button type="button" class="btn tch" id="tSol">👁️ הצגת הפתרון (מורה)</button><button type="button" class="btn tch" id="tSkip">דילוג לשאלה הבאה (מורה)</button></div>' : ''}
      </section>`);
    $('bkCat').onclick = () => homeScreen();
    if (q.type === 'ch') app.querySelectorAll('.opt').forEach(b => b.onclick = () => answer({ k: +b.dataset.k }));
    if (q.type === 'num') {
      const inp = $('numIn'), chk = $('chk');
      inp.oninput = () => { chk.disabled = !inp.value.trim(); };
      inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) answer({ v: inp.value }); };
      chk.onclick = () => answer({ v: inp.value });
    }
    if (q.type === 'ord') { ordWire(); $('chk').onclick = () => answer({ list: [...$('ordl').children].map(li => li.dataset.k) }); }
    if (q.type === 'tfu') {
      R.tf = [];
      app.querySelectorAll('.tfl li').forEach(li => li.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        if (R.done) return;
        li.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        R.tf[+li.dataset.i] = b.dataset.a;
        const left = q.claims.length - R.tf.filter(Boolean).length;
        $('chk').disabled = left > 0; $('tfLeft').textContent = left ? `נשארו ${left} טענות לסמן` : 'אפשר לבדוק';
      }));
      $('chk').onclick = () => answer({ tf: R.tf.slice() });
    }
    if ($('tSol')) $('tSol').onclick = () => answer(null, true);
    if ($('tSkip')) $('tSkip').onclick = () => next(true);
  }

  const toNum = s => { const t = String(s).replace(/[\s,₪]/g, '').replace(/[−–]/g, '-'); return /^-?\d+(\.\d+)?$/.test(t) ? +t : NaN; };
  function answer(a, reveal) {
    if (R.done) return;
    R.done = true;
    const q = R.list[R.i];
    let good = false, extra = '';
    if (q.type === 'ch') {
      good = !reveal && a.k === q.ans;
      app.querySelectorAll('.opt').forEach(b => {
        const bk = +b.dataset.k; b.disabled = true;
        if (bk === q.ans) { b.classList.add('right'); b.insertAdjacentHTML('beforeend', '<span class="om">✓ התשובה הנכונה</span>'); }
        else if (!reveal && bk === a.k) { b.classList.add('wrong'); b.insertAdjacentHTML('beforeend', '<span class="om">✗ הבחירה שלך</span>'); }
      });
    } else if (q.type === 'num') {
      const inp = $('numIn'), v = reveal ? NaN : toNum(a.v);
      good = Math.abs(v - q.ans) < 1e-9;
      inp.readOnly = true; $('chk').disabled = true;
      if (reveal) inp.value = q.ans;
      inp.classList.add(good || reveal ? 'right' : 'wrong');
      if (!good && !reveal) extra = `<p>${isNaN(v) ? 'צריך להקליד מספר.' : `הקלדתם <b class="eq" dir="ltr">${esc(a.v.trim())}</b>.`} התשובה הנכונה: <b class="eq" dir="ltr">${q.ans}</b>${q.unit ? ' ' + q.unit : ''}.</p>`;
    } else if (q.type === 'ord') {
      const ul = $('ordl');
      if (reveal) q.ans.forEach(k => ul.appendChild(ul.querySelector(`[data-k="${CSS.escape(k)}"]`)));
      const list = [...ul.children].map(li => li.dataset.k);
      good = !reveal && list.join('|') === q.ans.join('|');
      [...ul.children].forEach((li, i) => {
        const right = q.ans.indexOf(li.dataset.k) === i;
        li.classList.add(right ? 'right' : 'wrong');
        li.querySelector('.mv').innerHTML = `<span class="om">${right ? '✓ במקום' : `✗ המקום הנכון: ${q.ans.indexOf(li.dataset.k) + 1}`}</span>`;
      });
      $('chk').disabled = true;
      if (!good && !reveal) extra = `<p>הסדר הנכון: ${q.ans.map((k, i) => `<b>${i + 1}.</b> ${eqWrap(esc(k))}`).join(' · ')}</p>`;
      ordRefresh();
    } else if (q.type === 'tfu') {
      let k = 0;
      app.querySelectorAll('.tfl li').forEach(li => {
        const i = +li.dataset.i, c = q.claims[i], mine = reveal ? null : a.tf[i], right = mine === c.a;
        if (right) k++;
        li.classList.add(reveal || right ? 'right' : 'wrong');
        li.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; });
        li.insertAdjacentHTML('beforeend', `<p class="cw">${reveal ? '' : right ? '<b class="y">✓ נכון.</b> ' : `<b class="n">✗ סימנתם "${G.TF[mine]}".</b> `}התשובה: <b>${G.TF[c.a]}</b> – ${eqWrap(c.why)}</p>`);
      });
      good = !reveal && k === q.claims.length;
      $('chk').disabled = true;
      if (!reveal) extra = `<p>צדקתם ב-${k} מתוך ${q.claims.length} טענות. ההסבר לכל טענה מופיע מתחתיה.</p>`;
    }
    if (!reveal) { R.res[R.i] = good; seen.add(q.id); saveSeen(); }
    const last = R.i === R.list.length - 1;
    const head = reveal ? 'הפתרון' : good ? '✓ נכון! 🎉' : '✗ לא בדיוק – בואו נבין יחד';
    const way = q.type === 'tfu' ? '<p class="way">איך מחליטים:</p><p>"נכון" – חייב להיות כך לפי המידע. "לא נכון" – המידע סותר את הטענה. "לא ניתן לדעת" – המידע מתאים גם לאפשרות שהטענה נכונה וגם לאפשרות שלא.</p>' : `<p class="way">דרך הפתרון:</p><p>${eqWrap(q.ex)}</p>`;
    $('fbBox').innerHTML = `<div class="fb ${reveal || good ? 'ok' : 'no'}" tabindex="-1" id="fb">
        <p class="fh">${head}</p>${extra}${way}
        <p class="tip">💡 <b>לפעם הבאה:</b> ${G.SUBS[q.sub].tip}</p>
      </div>
      <div class="acts"><button type="button" class="btn" id="nxt">${last ? 'לסיכום הסבב ←' : 'לשאלה הבאה ←'}</button><span class="grow"></span><button type="button" class="btn sec" id="toCat">לתפריט הפעילות</button></div>`;
    if ($('tActs')) $('tActs').hidden = true;
    $('sr').textContent = reveal ? 'הפתרון מוצג' : good ? 'נכון' : 'לא נכון. ההסבר מוצג';
    $('nxt').onclick = () => next();
    $('toCat').onclick = () => homeScreen();
    $('fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); $('nxt').focus({ preventScroll: true });
  }
  function next(skip) {
    if (skip) R.res[R.i] = null; // דילוג של מורה – לא נספר
    if (R.i < R.list.length - 1) { R.i++; return qScreen(); }
    summary();
  }

  /* ---------- סיכום ---------- */
  function summary() {
    const done = R.res.filter(x => x !== null && x !== undefined), k = done.filter(Boolean).length, n = done.length;
    const msg = !n ? 'הסבב הסתיים.' : k === n ? 'כל הכבוד – חשבתם נכון בכל השאלות!' : k >= n / 2 ? 'יפה מאוד! כדאי לקרוא שוב את ההסברים של השאלות שסומנו.' : 'כל שאלה שמבינים את ההסבר שלה היא צעד קדימה. כדאי לנסות סבב נוסף.';
    track('סיום סבב', `${selName(R.sel)} · ${lvName(R.sel.lv)} · ${k}/${n}`);
    show(`<div class="sum"><div class="big" aria-hidden="true">🌟</div><h1>סיימתם את הסבב!</h1>
        ${n ? `<p>עניתם נכון על <b>${k}</b> מתוך <b>${n}</b> שאלות.</p>` : ''}<p class="muted">${msg}</p></div>
      <ul class="sumlist">${R.list.map((q, i) => R.res[i] === null || R.res[i] === undefined ? '' : `<li><span class="mk ${R.res[i] ? 'y' : 'n'}" aria-label="${R.res[i] ? 'נכון' : 'כדאי לחזור'}">${R.res[i] ? '✓' : '↺'}</span><span>${G.SUBS[q.sub].name} · ${G.LEVELS[q.lv]}</span></li>`).join('')}</ul>
      <div class="acts" style="justify-content:center"><button type="button" class="btn" id="again">סבב נוסף באותה בחירה</button><button type="button" class="btn sec" id="toCat">לתפריט הפעילות</button></div>`, '#again');
    const sel = R.sel;
    $('again').onclick = () => start(sel);
    $('toCat').onclick = () => homeScreen();
  }

  // בדיקות: גישה למצב
  window.GFTAPP = { eqWrap, buildRound, get R() { return R; }, start, only: ids => { const list = ids.map(id => G.Q.find(q => q.id === id)); R = { sel: { cat: 'mix', lv: 0 }, list, i: 0, res: [] }; qScreen(); }, answer, catScreen, homeScreen };
  try { if (!sessionStorage.getItem('gft-vis')) { sessionStorage.setItem('gft-vis', '1'); track('כניסה', 'כיתה ' + GRADE); } } catch (e) { /* לא חובה */ }
  try { history.replaceState({ s: 'home' }, '', location.pathname + location.search); } catch (e) { /* קובץ מקומי */ }
  homeScreen(true);
})();
