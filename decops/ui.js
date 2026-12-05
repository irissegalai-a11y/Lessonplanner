/* פעולות בשברים עשרוניים – רכיבים מונפשים ואינטראקטיביים (window.DOPU)
 * משותפים לשיעורים (כרטיסיות LESSONS), למשחקים (decops/games.js) ולמורה:
 *   board  – לוח עמודות לחיבור/חיסור במאונך: יישור נקודות (מזיזים שורה), השלמת אפסים, עמודה אחרי עמודה, העברה (אסימון עולה) ופריטה (שלם נשבר ל-10)
 *   line   – ישר מספרים עם קפיצות מונפשות (חשבון בעל פה)
 *   area   – מודל שטח על רשת (כפל), strips – קבוצות של רצועות עשיריות (עשרוני × שלם)
 *   point  – מיקום הנקודה במכפלה (לוחצים על הרווח)
 *   strip/hund – שבר כחלקים שווים → הרחבה ל-10/100, divm – מכונת החילוק עם השאריות (מחזוריות)
 *   player – נגן שלבים להדגמה: הקודם/הבא/נגן/מההתחלה, "בלי תנועה"
 * כל רכיב: el = מיכל, מחזיר אובייקט עם פעולות. הכול LTR בתוך עטיפה עם dir="ltr". */
(function (root) {
  'use strict';
  const DOP = root.DOP, M = DOP.M;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const still = () => { try { return localStorage.getItem('dop-still') === '1' || (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const setStill = v => { try { localStorage.setItem('dop-still', v ? '1' : '0'); } catch (e) { /* לא חובה */ } };
  const wait = ms => new Promise(r => setTimeout(r, still() ? 0 : ms));
  const disp = e => String(e).replace(/ - /g, ' − ').replace(/ x /g, ' × ');
  const ME = e => M(disp(e));
  const vib = () => { try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* לא חובה */ } };

  // ======================================================================
  // לוח עמודות – חיבור / חיסור במאונך
  // ======================================================================
  function board(el, nums, op, o = {}) {
    const L = DOP.vlay(nums, op), W = L.W, I = L.I, B = {};
    const mxLen = Math.max(...nums.map(x => String(x).length)), shift0 = o.whole ? nums.map(x => (o.misalign ? mxLen - String(x).length : 0)) : nums.map(s => L.P - DOP.dp(s)); // יישור "כמו במספרים שלמים" – כל שורה זזה ימינה לפי הספרות החסרות
    let S;
    const fresh = () => ({ shift: o.aligned ? nums.map(() => 0) : shift0.slice(), pad: nums.map(() => !!o.padded), top: L.rows[0].digits.map(d => (d === '' ? null : Number(d))),
      chg: Array(W).fill(null), ten: Array(W).fill(false), carry: Array(W).fill(0), res: Array(W).fill(null), k: W - 1, pt: false, phase: 'align', done: false });
    const need = () => ({ align: S.shift.some(Boolean), pad: L.rows.some((r, i) => r.pad.some(Boolean) && !S.pad[i]) });
    // עמודה פעילה: מדלגים על עמודות ריקות (אפסים מובילים)
    const resDig = k => L.resRow.digits[k];
    const colUsed = k => resDig(k) !== '';
    const nextK = k => { let j = k; while (j >= 0 && !colUsed(j)) j--; return j; };
    function html() {
      const cell = (r, k) => {
        const rw = L.rows[r], d = rw.digits[k], isPad = rw.pad[k];
        if (d === '') return '<span class="c e"></span>';
        // עמודה שכבר נפרטה (גם אפס שהושלם) מציגה את הספרה המחוקה והערך החדש – למשל 0 ← 10
        if (r === 0 && op === '-' && S.chg[k] != null && (!isPad || S.pad[r])) return `<span class="c chg" data-top="${k}"><s>${d}</s><b>${S.ten[k] ? '<i>1</i>' : ''}${S.ten[k] ? S.top[k] - 10 : S.top[k]}</b></span>`;
        if (isPad) return `<span class="c pad${S.pad[r] ? ' on' : ''}" data-pad="${r}" data-k="${k}">${S.pad[r] ? '0' : ''}</span>`;
        if (r === 0 && op === '-' && S.chg[k] != null) return `<span class="c chg" data-top="${k}"><s>${d}</s><b>${S.ten[k] ? '<i>1</i>' : ''}${S.ten[k] ? S.top[k] - 10 : S.top[k]}</b></span>`;
        return `<span class="c" ${r === 0 && op === '-' ? `data-top="${k}"` : ''}>${d}</span>`;
      };
      const row = (r, sign) => `<div class="dcb-row r${r}${S.shift[r] ? ' off' : ''}" style="--sh:${S.shift[r]}"><span class="sg">${sign || ''}</span>${Array.from({ length: W }, (_, k) => cell(r, k) + (k === I - 1 && L.P ? `<span class="pt">${L.rows[r].digits.slice(I).some((d, j) => d && !L.rows[r].pad[I + j]) || S.pad[r] ? '.' : '.'}</span>` : '')).join('')}${S.shift[r] ? '<span class="fx"></span>' : ''}</div>`;
      const carryRow = `<div class="dcb-row cr"><span class="sg"></span>${Array.from({ length: W }, (_, k) => `<span class="c cy">${op === '+' && k + 1 < W && S.carry[k + 1] ? `<i>${S.carry[k + 1]}</i>` : ''}</span>` + (k === I - 1 && L.P ? '<span class="pt"></span>' : '')).join('')}</div>`;
      const resRow = `<div class="dcb-row res"><span class="sg"></span>${Array.from({ length: W }, (_, k) => `<span class="c r${S.phase === 'calc' && k === S.k ? ' act' : ''}" data-res="${k}">${S.res[k] != null ? S.res[k] : ''}</span>` + (k === I - 1 && L.P ? `<span class="pt${S.pt ? ' on' : ''}">${S.pt ? '.' : ''}</span>` : '')).join('')}</div>`;
      const rows = L.rows.map((_, r) => row(r, r === L.rows.length - 1 ? (op === '+' ? '+' : '−') : '')).join('');
      return `<div class="dcb${S.phase === 'calc' ? ' calc' : ''}" dir="ltr" style="--W:${W}" data-col="${S.phase === 'calc' ? S.k : ''}">${carryRow}${rows}<div class="dcb-line"></div>${resRow}</div>`;
    }
    function paint() {
      el.innerHTML = html();
      if (S.phase === 'calc') el.querySelectorAll(`.dcb-row:not(.cr) .c[data-res="${S.k}"], .dcb-row .c`).forEach(() => {});
      // הדגשת העמודה הפעילה בכל השורות
      if (S.phase === 'calc' && S.k >= 0) el.querySelectorAll('.dcb-row').forEach(rw => { const cs = rw.querySelectorAll('.c'); if (cs[S.k]) cs[S.k].classList.add('col'); });
      if (o.onPaint) o.onPaint(S);
    }
    // ---- פעולות ----
    async function doShift(r, anim) {
      const rw = el.querySelector(`.dcb-row.r${r}`);
      S.shift[r] = 0;
      if (rw && anim && !still()) { rw.style.setProperty('--sh', 0); rw.classList.add('moving'); await wait(650); }
      paint(); el.querySelectorAll(`.dcb-row.r${r} .pt`).forEach(p => p.classList.add('flash'));
      if (!S.shift.some(Boolean)) el.querySelectorAll('.dcb-row:not(.cr):not(.res) .pt').forEach(p => p.classList.add('ok'));
    }
    async function doPad(r, anim) { S.pad[r] = true; paint(); if (anim) el.querySelectorAll(`.dcb-row.r${r} .c.pad`).forEach(c => c.classList.add('pop')); await wait(anim ? 450 : 0); }
    // עמודה: (פריטה אם צריך) → ספרה → העברה
    function colInfo(k) {
      const top = S.top[k] || 0, bot = op === '-' ? Number(L.rows[1].digits[k] || 0) : 0;
      if (op === '+') { const ds = L.rows.map(r => Number(r.digits[k] || 0)), cin = k + 1 < W ? S.carry[k + 1] : 0, s = ds.reduce((a, b) => a + b, 0) + cin; return { ds, cin, s, dig: s % 10, out: k > 0 ? Math.floor(s / 10) : 0 }; }
      return { top, bot, needB: top < bot, dig: top - bot };
    }
    async function doBorrow(k, anim) {
      let j = k - 1; while (j >= 0 && !(S.top[j] > 0)) j--;
      if (j < 0) return false;
      const chain = [];
      S.top[j]--; S.chg[j] = true; chain.push(j);
      for (let m = j + 1; m < k; m++) { S.top[m] = (S.top[m] || 0) + 10 - 1; S.chg[m] = true; chain.push(m); }
      S.top[k] = (S.top[k] || 0) + 10; S.chg[k] = true; S.ten[k] = true;
      if (anim && !still()) { // אנימציה: "שלם" נשבר ל-10 ועובר ימינה
        paint();
        const cs = el.querySelectorAll('.dcb-row.r0 .c');
        for (const m of chain.concat([k])) { const c = cs[m]; if (c) { c.classList.add('brk'); await wait(330); } }
        const f = cs[k]; if (f) { f.insertAdjacentHTML('beforeend', '<span class="ten">+10</span>'); await wait(520); }
      }
      paint(); return true;
    }
    async function doCol(k, anim, dig) {
      const ci = colInfo(k);
      if (op === '-' && ci.needB) await doBorrow(k, anim);
      const ci2 = colInfo(k);
      S.res[k] = resDig(k) === '' ? null : String(ci2.dig);
      if (op === '+' && ci2.out) S.carry[k] = ci2.out;
      paint();
      const rc = el.querySelector(`[data-res="${k}"]`); if (rc && anim) rc.classList.add('pop');
      if (op === '+' && ci2.out && anim && !still()) { const cy = el.querySelectorAll('.dcb-row.cr .c')[k - 1]; if (cy) { cy.classList.add('fly'); await wait(500); } }
      S.k = nextK(k - 1);
      if (S.k < 0) { S.phase = 'point'; }
      paint(); void dig;
    }
    async function doPoint(anim) { S.pt = true; S.done = true; S.phase = 'done'; paint(); if (anim) { const p = el.querySelector('.dcb-row.res .pt'); if (p) p.classList.add('drop'); await wait(500); } }
    // ---- תסריט הדגמה (כל השלבים) ----
    function script() {
      const A = [], names = DOP.colNames(L);
      shift0.forEach((s, r) => { if (s && !o.aligned) A.push({ t: 'shift', r, say: `<b>נקודה מתחת לנקודה.</b> ${M(nums[r])} כתוב "כמו מספר שלם" – מזיזים אותו כך ש${L.P ? 'הנקודה תעמוד מתחת לנקודה' : 'האחדות יעמדו מתחת לאחדות'}: אחדות מתחת לאחדות, עשיריות מתחת לעשיריות.` }); });
      L.rows.forEach((rw, r) => { if (rw.pad.some(Boolean) && !o.padded) A.push({ t: 'pad', r, say: `משלימים אפס: ${M(`${nums[r]} = ${DOP.pad(nums[r], L.P)}`)}. אפס בסוף לא משנה את הערך – רק שומר על המקום.` }); });
      let k = nextK(W - 1); const top = L.rows[0].digits.map(d => (d === '' ? 0 : Number(d))), carry = Array(W).fill(0);
      while (k >= 0) {
        if (op === '+') {
          const ds = L.rows.map(r => Number(r.digits[k] || 0)), cin = k + 1 < W ? carry[k + 1] : 0, s = ds.reduce((a, b) => a + b, 0) + cin;
          if (k > 0) carry[k] = Math.floor(s / 10);
          A.push({ t: 'col', k, say: `<b>${names[k]}:</b> ${M(`${ds.join(' + ')}${cin ? ' + ' + cin : ''} = ${s}`)}${s >= 10 && k > 0 ? ` – כותבים ${s % 10} ו<b>מעבירים 1</b> ל${names[k - 1]} (10 ${names[k]} = 1 מ${names[k - 1].replace(/^ה?/, '')})` : cin ? ' (כולל ההעברה)' : ''}.` });
        } else {
          const bot = Number(L.rows[1].digits[k] || 0); let say = '';
          if (top[k] < bot) {
            let j = k - 1; while (j >= 0 && top[j] === 0) j--;
            const across = k - j - 1; top[j]--; for (let m = j + 1; m < k; m++) top[m] = 9; top[k] += 10;
            say = `<b>${names[k]}:</b> אי אפשר להוריד ${bot} מ-${top[k] - 10}. <b>פורטים</b>${across ? ` – ב${names[k - 1]} יש 0, אז ממשיכים שמאלה ל${names[j]}: 1 מ${names[j].replace(/^ה?/, '')} = 10 ${names[j + 1]}, ומשם` : ''} 1 מ${names[k - 1].replace(/^ה?/, '')} = 10 ${names[k]}. עכשיו ${M(`${top[k]} − ${bot} = ${top[k] - bot}`)}.`;
          } else say = `<b>${names[k]}:</b> ${M(`${top[k]} − ${bot} = ${top[k] - bot}`)}.`;
          A.push({ t: 'col', k, say });
        }
        k = nextK(k - 1);
      }
      A.push({ t: 'point', say: `מורידים את הנקודה למטה – <b>מתחת לנקודות</b>: ${M(DOP.S(nums[0], nums[1], op === '+' ? '+' : '-') && (nums.length > 2 ? nums.reduce((x, y) => DOP.S(x, y, '+')) : DOP.S(nums[0], nums[1], op)))}.` });
      if (o.whole) A.forEach(a => {
        if (a.t === 'point') a.say = `<b>התשובה:</b> ${M(`${nums.join(' + ')} = ${L.res}`)}`;
        if (a.t === 'shift') a.say = `<b>יחידות מתחת ליחידות.</b> ${M(nums[a.r])} כתוב בצד הלא נכון – מזיזים אותו כך שהספרה האחרונה שלו תעמוד מתחת ליחידות.`;
      });
      return A;
    }
    async function apply(a, anim) {
      if (a.t === 'shift') await doShift(a.r, anim);
      else if (a.t === 'pad') await doPad(a.r, anim);
      else if (a.t === 'col') { if (S.phase !== 'calc') { S.phase = 'calc'; S.k = a.k; paint(); } await doCol(a.k, anim); }
      else if (a.t === 'point') await doPoint(anim);
    }
    // ---- פתרון אינטראקטיבי ----
    function startSolve() {
      const n = need();
      S.phase = n.align ? 'align' : n.pad ? 'pad' : 'calc'; S.k = nextK(W - 1); paint(); wire();
      if (o.onPhase) Promise.resolve().then(() => o.onPhase(S.phase, S)); // אחרי שהלוח הוחזר למי שקרא
    }
    function wire() {
      if (o.mode !== 'solve') return;
      // יישור: לחיצה על שורה שזזה → ממקמים (בלחיצה על החצים שליד הלוח)
      el.querySelectorAll('.dcb-row.off').forEach(rw => { rw.classList.add('tap'); rw.onclick = async () => { const r = Number(rw.className.match(/\br(\d)\b/)[1]); await doShift(r, true); vib(); if (!S.shift.some(Boolean)) next(); else wire(); if (o.onMove) o.onMove('align', r); }; });
      el.querySelectorAll('.c.pad:not(.on)').forEach(c => { c.onclick = async () => { if (S.phase !== 'pad') { if (o.onWrong) o.onWrong('alignFirst'); return; } await doPad(Number(c.dataset.pad), true); if (o.onMove) o.onMove('pad'); if (!S.pad.some((x, r) => !x && L.rows[r].pad.some(Boolean))) next(); else wire(); }; });
      if (op === '-') el.querySelectorAll('.dcb-row.r0 [data-top]').forEach(c => { c.onclick = () => tapTop(Number(c.dataset.top)); });
    }
    function next() {
      const n = need();
      if (n.align) S.phase = 'align'; else if (n.pad) S.phase = 'pad'; else if (S.phase !== 'calc' && S.phase !== 'point' && S.phase !== 'done') { S.phase = 'calc'; S.k = nextK(W - 1); }
      paint(); wire(); if (o.onPhase) o.onPhase(S.phase, S);
    }
    async function tapTop(j) {
      if (S.phase !== 'calc') return;
      const k = S.k, ci = colInfo(k);
      if (!ci.needB) { if (o.onWrong) o.onWrong('noBorrow', { k }); return; }
      let jj = k - 1; while (jj >= 0 && !(S.top[jj] > 0)) jj--;
      if (j !== jj && !(j < k && S.top[j] > 0 && j < jj)) { if (o.onWrong) o.onWrong(S.top[j] === 0 ? 'zeroBorrow' : 'farBorrow', { k, j }); return; }
      await doBorrow(k, true); vib(); wire(); if (o.onMove) o.onMove('borrow', k);
    }
    // הקלדת ספרה לעמודה הפעילה
    async function enter(d) {
      if (S.phase === 'align' || S.phase === 'pad') { if (o.onWrong) o.onWrong(S.phase === 'align' ? 'alignFirst' : 'padFirst'); return false; }
      if (S.phase !== 'calc') return false;
      const k = S.k, ci = colInfo(k);
      if (op === '-' && ci.needB) { if (o.onWrong) o.onWrong('needBorrow', { k, top: ci.top, bot: ci.bot, d }); return false; }
      if (String(d) !== String(ci.dig)) { if (o.onWrong) o.onWrong('digit', { k, d, ci }); return false; }
      await doCol(k, true, d); vib();
      if (o.onMove) o.onMove('col', k);
      if (S.phase === 'point') { await wait(250); await doPoint(true); if (o.onDone) o.onDone(); }
      else wire();
      return true;
    }
    // "פותרים יחד": מבצעים את הצעד הבא לבד
    async function help() {
      if (S.phase === 'align') { const r = S.shift.findIndex(Boolean); await doShift(r, true); next(); return; }
      if (S.phase === 'pad') { const r = S.pad.findIndex((x, i) => !x && L.rows[i].pad.some(Boolean)); await doPad(r, true); next(); return; }
      if (S.phase === 'calc') { await doCol(S.k, true); if (S.phase === 'point') { await doPoint(true); if (o.onDone) o.onDone(); } else wire(); }
    }
    B.reset = () => { S = fresh(); if (o.mode === 'solve') startSolve(); else paint(); };
    B.script = script; B.apply = apply; B.enter = enter; B.help = help; B.L = L; B.state = () => S; B.info = () => (S.phase === 'calc' ? colInfo(S.k) : null);
    B.names = DOP.colNames(L);
    B.whole = !!o.whole;
    B.reset();
    return B;
  }

  // ======================================================================
  // ישר מספרים עם קפיצות
  // ======================================================================
  function line(el, o) {
    const Wd = 640, H = o.h || 150, X0 = 34, X1 = Wd - 34, Y = H - 52;
    let lo = o.lo, hi = o.hi; const tick = o.tick || 0.1;
    const px = v => X0 + (v - lo) / (hi - lo) * (X1 - X0);
    const fm = v => DOP.str(DOP.parse(String(Math.round(v * 1000) / 1000)));
    const jumps = [];
    let mark = null, extra = '';
    el.innerHTML = `<svg class="dln" viewBox="0 0 ${Wd} ${H}" dir="ltr" role="img" aria-label="ישר מספרים"><g class="ax"></g><g class="jp"></g><g class="mk"></g></svg>`;
    const svg = el.querySelector('svg');
    function axis() {
      let g = `<line x1="${X0 - 18}" y1="${Y}" x2="${X1 + 18}" y2="${Y}" class="dln-ax"/><polygon points="${X1 + 24},${Y} ${X1 + 14},${Y - 5} ${X1 + 14},${Y + 5}" class="dln-arw"/>`;
      const n = Math.round((hi - lo) / tick);
      for (let i = 0; i <= n; i++) {
        const v = lo + i * tick, x = px(v), whole = Math.abs(v - Math.round(v)) < 1e-9, half = Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
        g += `<line x1="${x}" y1="${Y - (whole ? 11 : half ? 8 : 5)}" x2="${x}" y2="${Y + (whole ? 11 : half ? 8 : 5)}" class="dln-tk${whole ? ' w' : ''}"/>`;
        if (whole || (o.labelAll && n <= 12)) g += `<text x="${x}" y="${Y + 30}" text-anchor="middle" class="dln-lb${whole ? ' w' : ''}">${fm(v)}</text>`;
      }
      svg.querySelector('.ax').innerHTML = g + extra;
    }
    function drawJ() {
      svg.querySelector('.jp').innerHTML = jumps.map((j, i) => {
        const x1 = px(j.a), x2 = px(j.b), mx = (x1 + x2) / 2, hh = Math.min(70, 18 + Math.abs(x2 - x1) * 0.45), up = j.below ? 1 : -1, yy = Y + up * 4;
        const d = `M${x1},${yy} Q${mx},${yy + up * hh * 1.5} ${x2},${yy}`;
        const lab = `<text x="${mx}" y="${yy + up * (hh * 0.78 + 6) + (j.below ? 12 : 0)}" text-anchor="middle" class="dln-jl ${j.cls || ''}">${j.label}</text>`;
        return `<g class="dln-j ${j.cls || ''}${j.anim ? ' anim' : ''}" style="--i:${i}"><path d="${d}" pathLength="100"/><polygon points="${x2 - 5},${yy - up * 1} ${x2 + 5},${yy - up * 1} ${x2},${yy + up * 7}" class="hd" transform="rotate(${x2 > x1 ? -25 : 25} ${x2} ${yy})"/>${lab}</g>`;
      }).join('');
    }
    function drawM() {
      if (!mark) { svg.querySelector('.mk').innerHTML = ''; return; }
      const x = px(mark.v);
      svg.querySelector('.mk').innerHTML = `<g class="dln-m ${mark.cls || ''}" transform="translate(${x},${Y})"><circle r="7"/>${mark.label ? `<g transform="translate(0,${-26})"><rect x="${-mark.label.length * 4.6 - 8}" y="-14" width="${mark.label.length * 9.2 + 16}" height="22" rx="11"/><text y="2" text-anchor="middle">${mark.label}</text></g>` : ''}</g>`;
    }
    axis();
    const api = {
      px, Y, svg,
      range(a, b, t) { lo = a; hi = b; axis(); drawJ(); drawM(); },
      async jump(a, b, label, cls, below) { jumps.forEach(j => { j.anim = false; }); jumps.push({ a, b, label, cls, below, anim: !still() }); drawJ(); await wait(820); },
      set(v, label, cls) { mark = { v, label, cls }; drawM(); },
      async slide(v, label, cls) {
        if (!mark || still()) { api.set(v, label, cls); return; }
        const v0 = mark.v, t0 = performance.now(), dur = 600;
        await new Promise(res => { const f = t => { const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; mark = { v: v0 + (v - v0) * e, label: k >= 1 ? label : mark.label, cls }; drawM(); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      },
      clear() { jumps.length = 0; mark = null; extra = ''; axis(); drawJ(); drawM(); },
      dot(v, t, cls) { extra += `<g class="dln-dot ${cls || ''}"><circle cx="${px(v)}" cy="${Y}" r="5"/>${t ? `<text x="${px(v)}" y="${Y - 14}" text-anchor="middle">${t}</text>` : ''}</g>`; axis(); },
      hit(cb) { svg.onclick = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); const v = lo + (p.x - X0) / (X1 - X0) * (hi - lo); cb(Math.round(v / tick) * tick); }; }
    };
    return api;
  }
  // טווח נוח לישר: מעגלים החוצה לשלם/לחצי
  function rangeFor(vals, tick) { const mn = Math.min(...vals), mx = Math.max(...vals); let lo = Math.floor(mn), hi = Math.ceil(mx); if (hi - lo < 1) hi = lo + 1; if ((hi - lo) / tick > 40) tick = (hi - lo) / tick > 400 ? 1 : 0.5; return { lo, hi, tick }; }

  // ======================================================================
  // מודל שטח (כפל): ריבוע 1×1 = 10×10 משבצות; a לרוחב (עמודות), b לגובה (שורות)
  // ======================================================================
  function area(el, a, b, o = {}) {
    const na = Math.round(DOP.num(a) * 10), nb = Math.round(DOP.num(b) * 10), ua = Math.max(1, Math.ceil(na / 10)), ub = Math.max(1, Math.ceil(nb / 10));
    const cs = Math.max(9, Math.min(26, Math.floor(300 / Math.max(ua, ub) / 10))), gw = ua * 10 * cs, gh = ub * 10 * cs, PADL = 46, PADT = 30;
    let st = { cols: 0, rows: 0, both: false, count: false, split: false };
    el.innerHTML = `<div class="dar" dir="ltr"><svg viewBox="0 0 ${gw + PADL + 16} ${gh + PADT + 30}" role="img" aria-label="מודל שטח"></svg></div>`;
    const svg = el.querySelector('svg');
    function draw() {
      let g = '';
      for (let i = 0; i < ua * 10; i++) for (let j = 0; j < ub * 10; j++) {
        const inA = i < st.cols, inB = j < st.rows, both = inA && inB && st.both;
        g += `<rect x="${PADL + i * cs}" y="${PADT + j * cs}" width="${cs}" height="${cs}" class="dar-c${both ? ' both' : inA ? ' a' : inB ? ' b' : ''}"${both ? ` style="--d:${(i + j) * 12}ms"` : ''}/>`;
      }
      for (let u = 0; u <= ua; u++) g += `<line x1="${PADL + u * 10 * cs}" y1="${PADT}" x2="${PADL + u * 10 * cs}" y2="${PADT + gh}" class="dar-u"/>`;
      for (let u = 0; u <= ub; u++) g += `<line x1="${PADL}" y1="${PADT + u * 10 * cs}" x2="${PADL + gw}" y2="${PADT + u * 10 * cs}" class="dar-u"/>`;
      if (st.cols) g += `<line x1="${PADL}" y1="${PADT - 10}" x2="${PADL + st.cols * cs}" y2="${PADT - 10}" class="dar-dim a"/><text x="${PADL + st.cols * cs / 2}" y="${PADT - 15}" text-anchor="middle" class="dar-t a">${a}</text>`;
      if (st.rows) g += `<line x1="${PADL - 10}" y1="${PADT}" x2="${PADL - 10}" y2="${PADT + st.rows * cs}" class="dar-dim b"/><text x="${PADL - 14}" y="${PADT + st.rows * cs / 2 + 5}" text-anchor="end" class="dar-t b">${b}</text>`;
      if (st.split && (na > 10 || nb > 10)) { // קווי פירוק לפי ערך ספרה
        if (na > 10 && na % 10) g += `<line x1="${PADL + Math.floor(na / 10) * 10 * cs}" y1="${PADT - 4}" x2="${PADL + Math.floor(na / 10) * 10 * cs}" y2="${PADT + st.rows * cs + 4}" class="dar-sp"/>`;
        if (nb > 10 && nb % 10) g += `<line x1="${PADL - 4}" y1="${PADT + Math.floor(nb / 10) * 10 * cs}" x2="${PADL + st.cols * cs + 4}" y2="${PADT + Math.floor(nb / 10) * 10 * cs}" class="dar-sp"/>`;
      }
      if (st.count) g += `<text x="${PADL + gw / 2}" y="${PADT + gh + 24}" text-anchor="middle" class="dar-cnt">${na * nb} מאיות = ${DOP.D(na * nb, 2)}</text>`;
      svg.innerHTML = g;
    }
    draw();
    return {
      async cols() { if (still()) { st.cols = na; draw(); return; } for (let i = 1; i <= na; i++) { st.cols = i; draw(); await wait(Math.max(25, 380 / na)); } },
      async rows() { if (still()) { st.rows = nb; draw(); return; } for (let i = 1; i <= nb; i++) { st.rows = i; draw(); await wait(Math.max(25, 380 / nb)); } },
      async both() { st.both = true; draw(); await wait(700); },
      count() { st.count = true; draw(); },
      split() { st.split = true; draw(); },
      all() { st = { cols: na, rows: nb, both: true, count: true, split: true }; draw(); },
      reset() { st = { cols: 0, rows: 0, both: false, count: false, split: false }; draw(); },
      cells: na * nb
    };
  }
  // עשרוני × שלם: n רצועות של 10, בכל אחת a עשיריות צבועות → מקבצים לשלמים
  function strips(el, a, n) {
    const t = Math.round(DOP.num(a) * 10), cs = 22;
    el.innerHTML = `<div class="dst" dir="ltr">${Array.from({ length: n }, (_, r) => `<div class="dst-r"><span class="dst-n">${a}</span>${Array.from({ length: Math.max(10, t) }, (_, i) => `<i class="${i < t ? 'on' : ''}" style="--d:${(r * t + i) * 40}ms"></i>`).join('')}</div>`).join('')}<div class="dst-sum"></div></div>`;
    void cs;
    return { show(s) { el.querySelector('.dst-sum').innerHTML = s; } };
  }

  // ======================================================================
  // מיקום הנקודה במכפלה: לוחצים על הרווח שבו תעמוד הנקודה
  // ======================================================================
  function point(el, P, o = {}) {
    const raw = P.int.raw.replace('.', ''), places = P.int.places, digs = raw.split('');
    const lead = digs.findIndex(d => d !== '0'), ok = digs.length - places; // הנקודה אחרי ok ספרות
    let chosen = null;
    function draw(show) {
      el.innerHTML = `<div class="dpt" dir="ltr">${digs.map((d, i) => `${i ? `<button type="button" class="gap${chosen === i ? ' on' : ''}" data-g="${i}" aria-label="נקודה לפני הספרה ${i + 1}"></button>` : ''}<span class="dg${i < lead && i < ok ? ' ghost' : ''}">${d}</span>`).join('')}<button type="button" class="gap${chosen === digs.length ? ' on' : ''}" data-g="${digs.length}" aria-label="נקודה בסוף"></button></div>
        ${show ? `<div class="dpt-hop">${Array.from({ length: places }, (_, i) => `<span style="--i:${i}">${i + 1}</span>`).join('')}</div>` : ''}`;
      el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { chosen = Number(b.dataset.g); draw(); if (o.onPick) o.onPick(chosen === ok, chosen, ok); });
    }
    draw();
    return { ok, show() { chosen = ok; draw(true); }, reset() { chosen = null; draw(); } };
  }

  // ======================================================================
  // שבר כחלקים שווים: רצועה → הרחבה (כל חלק מתחלק ל-k), ריבוע מאה
  // ======================================================================
  function strip(el, n, d, o = {}) {
    let k = 1;
    const Wd = 600, H = 70;
    el.innerHTML = `<div class="dfs" dir="ltr"><svg viewBox="0 0 ${Wd + 20} ${H + 34}" role="img" aria-label="רצועה מחולקת לחלקים שווים"></svg><div class="dfs-lb"></div></div>`;
    const svg = el.querySelector('svg');
    function draw() {
      const parts = d * k, w = Wd / parts; let g = '';
      for (let i = 0; i < parts; i++) g += `<rect x="${10 + i * w}" y="10" width="${w}" height="${H - 20}" class="dfs-p${i < n * k ? ' on' : ''}"/>`;
      for (let i = 0; i <= d; i++) g += `<line x1="${10 + i * Wd / d}" y1="4" x2="${10 + i * Wd / d}" y2="${H - 4}" class="dfs-big"/>`;
      g += `<text x="${10 + Wd / 2}" y="${H + 22}" text-anchor="middle" class="dfs-t">${n * k}/${parts}</text>`;
      svg.innerHTML = g;
    }
    draw();
    return { async refine(kk) { if (still()) { k = kk; draw(); return; } const steps = [kk]; for (const s of steps) { k = s; draw(); svg.classList.add('pulse'); await wait(600); svg.classList.remove('pulse'); } }, get k() { return k; } };
  }
  function hund(el, n100) {
    el.innerHTML = `<div class="dhd" dir="ltr">${Array.from({ length: 100 }, (_, i) => { const c = i % 10, r = Math.floor(i / 10), idx = c * 10 + r; return `<i class="${idx < n100 ? 'on' : ''}" style="--d:${idx * 12}ms"></i>`; }).join('')}</div>`;
  }
  // מכונת החילוק: שאריות במעגל – כשהשארית חוזרת, הספרות חוזרות
  function divm(el, n, d, o = {}) {
    const x = DOP.divDec(n, d), digs = (x.pre + x.rep).split(''), rems = x.rems;
    let shown = 0;
    function draw() {
      const loopAt = x.term ? -1 : x.pre.length;
      el.innerHTML = `<div class="ddv"><div class="ddv-q" dir="ltr">${n} : ${d} = <b>${x.int}.${digs.slice(0, shown).map((g, i) => `<span class="${!x.term && i >= loopAt ? 'rp' : ''}">${g}</span>`).join('')}${shown >= digs.length && !x.term ? '<span class="rp more">' + x.rep.slice(0, 2) + '…</span>' : ''}</b></div>
        <div class="ddv-rems" dir="ltr">${rems.slice(0, shown).map((r, i) => `<div class="ddv-st${!x.term && i === loopAt ? ' loop' : ''}"><span class="rem">שארית ${r}</span><span class="arr">→ ${r * 10} : ${d} = <b>${Math.floor(r * 10 / d)}</b></span></div>`).join('')}
        ${shown >= digs.length ? (x.term ? '<div class="ddv-end ok">שארית 0 – נגמר ✔</div>' : `<div class="ddv-end loop">שארית ${rems[x.pre.length]} חוזרת ↺ – הספרות ${x.rep} חוזרות בלי סוף</div>`) : ''}</div></div>`;
    }
    draw();
    return { async step() { if (shown < digs.length) { shown++; draw(); await wait(350); } return shown >= digs.length; }, async all() { while (shown < digs.length) { shown++; draw(); await wait(260); } }, x, reset() { shown = 0; draw(); } };
  }
  // כתיב מחזורי: 0.333... עם קו מעל המחזור
  function repHTML(x, opt = {}) {
    if (x.term) return M(DOP.repKey(x));
    return `<span class="m drep" dir="ltr">${x.int}.${x.pre}<span class="ov">${x.rep}</span>${opt.dots === false ? '' : `<span class="tail">${x.rep.length > 2 ? '' : x.rep}…</span>`}</span>`;
  }
  const FRh = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;

  // ======================================================================
  // נגן שלבים להדגמה מונפשת
  // ======================================================================
  function player(el, mkStage, steps, o = {}) {
    // mkStage(stageEl) → ctx ; steps: [{say, run(ctx, anim)}] ; כל מעבר אחורה = בנייה מחדש + הרצה מהירה עד השלב
    el.innerHTML = `<div class="dpl"><div class="dpl-stage"></div><div class="dpl-say" aria-live="polite"></div>
      <div class="dpl-bar"><button type="button" class="secondary dpl-b" data-a="restart" aria-label="מההתחלה">⏮</button><button type="button" class="secondary dpl-b" data-a="prev">→ הקודם</button>
      <span class="dpl-n"></span><button type="button" class="dpl-b dpl-next" data-a="next">הבא ←</button><button type="button" class="secondary dpl-b" data-a="play">▶ נגן הכול</button>
      <button type="button" class="ghost dpl-still" aria-pressed="false"></button></div></div>`;
    const stageEl = el.querySelector('.dpl-stage'), sayEl = el.querySelector('.dpl-say');
    let ctx = null, i = -1, busy = false, playing = false;
    const upd = () => {
      el.querySelector('.dpl-n').textContent = `${Math.max(0, i + 1)} / ${steps.length}`;
      el.querySelector('[data-a="prev"]').disabled = i <= 0 || busy;
      el.querySelector('[data-a="next"]').disabled = i >= steps.length - 1 || busy;
      el.querySelector('[data-a="next"]').textContent = i < 0 ? '▶ מתחילים' : 'הבא ←';
      el.querySelector('[data-a="play"]').textContent = playing ? '⏸ עצירה' : '▶ נגן הכול';
      const sb = el.querySelector('.dpl-still'); sb.textContent = still() ? '🐢 בלי תנועה: פועל' : '🐢 בלי תנועה'; sb.setAttribute('aria-pressed', still());
    };
    async function go(t, anim = true) {
      if (busy) return; busy = true; upd();
      if (t <= i || !ctx) { ctx = mkStage(stageEl); for (let j = 0; j < t; j++) await steps[j].run(ctx, false); }
      else for (let j = i + 1; j < t; j++) await steps[j].run(ctx, false);
      i = t; sayEl.innerHTML = steps[t].say; sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop');
      await steps[t].run(ctx, anim);
      busy = false; upd(); if (o.onStep) o.onStep(i, steps.length);
    }
    async function play() { playing = !playing; upd(); while (playing && i < steps.length - 1) { await go(i + 1); await wait(1500); } playing = false; upd(); }
    el.querySelector('.dpl-bar').onclick = e => {
      const b = e.target.closest('[data-a]'); if (b) { const a = b.dataset.a; if (a === 'next') go(i + 1); else if (a === 'prev') go(i - 1); else if (a === 'restart') { i = -1; ctx = null; go(0); } else if (a === 'play') play(); return; }
      if (e.target.closest('.dpl-still')) { setStill(!still()); upd(); }
    };
    ctx = mkStage(stageEl); sayEl.innerHTML = o.intro || 'לחצו "מתחילים" – וההדגמה תתקדם צעד אחרי צעד.'; upd();
    return { go, get i() { return i; } };
  }

  // ======================================================================
  // הדגמות מונפשות לכל מיומנות (בשיעור, ואצל המורה בהקרנה)
  // ======================================================================
  const DEMOS = {
    addV(el, P) {
      P = P || { nums: ['23.6', '8.75'] };
      const nums = P.nums, B0 = { b: null };
      const mk = st => { st.innerHTML = '<div class="dcb-wrap"></div>'; B0.b = board(st.firstChild, nums, '+', { mode: 'demo' }); return B0; };
      const tmp = board(document.createElement('div'), nums, '+', { mode: 'demo' }), sc = tmp.script();
      const steps = [{ say: `מחברים ${M(`${nums.join(' + ')}`)}. ככה כתבו את התרגיל "כמו מספרים שלמים" – <b>הספרות האחרונות זו מתחת לזו</b>. מה לא בסדר?`, run: () => {} }]
        .concat(sc.map(a => ({ say: a.say, run: (c, an) => c.b.apply(a, an) })));
      steps.push({ say: `<b>בודקים סבירות:</b> ${M(`${DOP.round1(nums[0])} + ${DOP.round1(nums[1])} = ${DOP.S(DOP.round1(nums[0]), DOP.round1(nums[1]), '+')}`)} – והתשובה ${M(DOP.S(nums[0], nums[1], '+'))} קרובה לאומדן ✔`, run: () => {} });
      return player(el, mk, steps);
    },
    subV(el, P) {
      const nums = (P && P.nums) || ['5.2', '1.37'], B0 = {};
      const mk = st => { st.innerHTML = '<div class="dcb-wrap"></div>'; B0.b = board(st.firstChild, nums, '-', { mode: 'demo' }); return B0; };
      const sc = board(document.createElement('div'), nums, '-', { mode: 'demo' }).script();
      const steps = [{ say: `מחסרים ${M(`${nums[0]} − ${nums[1]}`)}. גם כאן כתבו "כמו מספרים שלמים". מה צריך לתקן קודם?`, run: () => {} }]
        .concat(sc.map(a => ({ say: a.say, run: (c, an) => c.b.apply(a, an) })));
      steps.push({ say: `<b>בדיקה בחיבור:</b> ${M(`${DOP.S(nums[0], nums[1], '-')} + ${nums[1]} = ${nums[0]}`)} ✔ (מה שנשאר ועוד מה שהורדנו = מה שהיה)`, run: () => {} });
      return player(el, mk, steps);
    },
    addH(el) {
      const mk = st => { st.innerHTML = '<div class="dl1"></div><div class="dsplit"></div>'; const l = line(st.firstChild, { lo: 2, hi: 4, tick: 0.1 }); return { l, sp: st.lastChild }; };
      const steps = [
        { say: `כמה זה ${M('2.6 + 0.8')}? חושבים בעל פה – <b>בלי</b> לכתוב במאונך. מתחילים ב-${M('2.6')} על הישר.`, run: c => c.l.set(2.6, '2.6') },
        { say: `${M('2.6')} חסרים ${M('0.4')} עד השלם ${M('3')}. לכן <b>מפרקים</b> את ${M('0.8')} ל-${M('0.4')} ועוד ${M('0.4')}.`, run: (c, an) => { c.sp.innerHTML = `<div class="dsp${an ? ' anim' : ''}" dir="ltr"><span class="whole">0.8</span><span class="parts"><b>0.4</b><b>0.4</b></span></div>`; } },
        { say: `קפיצה ראשונה: ${M('2.6 + 0.4 = 3')} – הגענו לשלם.`, run: async (c, an) => { if (an) await c.l.jump(2.6, 3, '+0.4', 'j1'); else c.l.jump(2.6, 3, '+0.4', 'j1'); c.l.set(3, '3'); } },
        { say: `קפיצה שנייה: ${M('3 + 0.4 = 3.4')}. <b>הרכבנו</b> את התשובה: ${M('2.6 + 0.8 = 3.4')}.`, run: async (c, an) => { if (an) await c.l.jump(3, 3.4, '+0.4', 'j2'); else c.l.jump(3, 3.4, '+0.4', 'j2'); c.l.set(3.4, '3.4', 'ok'); } },
        { say: `דרך נוספת – <b>פירוק לפי ערך ספרה</b>: ${M('3.7 + 2.6')} = (${M('3 + 2')}) + (${M('0.7 + 0.6')}) = ${M('5 + 1.3 = 6.3')}. שלמים עם שלמים, עשיריות עם עשיריות.`, run: c => { c.l.range(3, 7, 0.1); c.l.clear(); c.l.set(3.7, '3.7'); c.sp.innerHTML = '<div class="dsp" dir="ltr"><span class="parts"><b>3 + 2 = 5</b><b>0.7 + 0.6 = 1.3</b></span><span class="whole">5 + 1.3 = 6.3</span></div>'; } },
        { say: `ועוד דרך – <b>מעגלים ומתקנים</b>: ${M('2.9 + 1.4')}. ${M('2.9')} קרוב ל-${M('3')}: ${M('3 + 1.4 = 4.4')}, ואז מורידים את ה-${M('0.1')} שהוספנו: ${M('4.3')}.`, run: async (c, an) => { c.l.range(2, 5, 0.1); c.l.clear(); c.sp.innerHTML = ''; c.l.set(2.9, '2.9'); if (an) { await c.l.jump(2.9, 4.4, '+1.5 ?'); } await c.l.jump(3, 4.4, '+1.4', 'j1'); await c.l.jump(4.4, 4.3, '−0.1', 'j3', true); c.l.set(4.3, '4.3', 'ok'); } }
      ];
      return player(el, mk, steps);
    },
    subH(el) {
      const mk = st => { st.innerHTML = '<div class="dl1"></div><div class="dsplit"></div>'; const l = line(st.firstChild, { lo: 4, hi: 6, tick: 0.1 }); return { l, sp: st.lastChild }; };
      const steps = [
        { say: `כמה זה ${M('5.3 − 0.6')}? מתחילים ב-${M('5.3')} וקופצים <b>אחורה</b>.`, run: c => c.l.set(5.3, '5.3') },
        { say: `עד השלם ${M('5')} יש ${M('0.3')}. לכן מפרקים את ${M('0.6')} ל-${M('0.3')} ועוד ${M('0.3')}.`, run: (c, an) => { c.sp.innerHTML = `<div class="dsp${an ? ' anim' : ''}" dir="ltr"><span class="whole">0.6</span><span class="parts"><b>0.3</b><b>0.3</b></span></div>`; } },
        { say: `${M('5.3 − 0.3 = 5')}, ואחר כך ${M('5 − 0.3 = 4.7')}.`, run: async c => { await c.l.jump(5.3, 5, '−0.3', 'j1'); await c.l.jump(5, 4.7, '−0.3', 'j2'); c.l.set(4.7, '4.7', 'ok'); } },
        { say: `דרך נוספת – <b>משלימים (סופרים קדימה)</b>: ${M('4 − 1.75')}. מ-${M('1.75')} קופצים ${M('0.25')} עד ${M('2')}, ועוד ${M('2')} עד ${M('4')}. ההפרש = ${M('0.25 + 2 = 2.25')}.`, run: async c => { c.l.range(1, 4, 0.25); c.l.clear(); c.sp.innerHTML = ''; c.l.set(1.75, '1.75'); await c.l.jump(1.75, 2, '+0.25', 'j1'); await c.l.jump(2, 4, '+2', 'j2'); c.l.set(4, 'ההפרש 2.25', 'ok'); } },
        { say: `ועוד דרך – <b>מעגלים ומתקנים</b>: ${M('6.2 − 1.9')}. מורידים ${M('2')} (קל!): ${M('4.2')}. הורדנו ${M('0.1')} יותר מדי – מחזירים: ${M('4.3')}.`, run: async c => { c.l.range(4, 7, 0.1); c.l.clear(); c.l.set(6.2, '6.2'); await c.l.jump(6.2, 4.2, '−2', 'j1', true); await c.l.jump(4.2, 4.3, '+0.1', 'j3'); c.l.set(4.3, '4.3', 'ok'); } }
      ];
      return player(el, mk, steps);
    },
    mul(el) {
      const mk = st => { st.innerHTML = '<div class="dmul2"><div class="dar-w"></div><div class="dmul-side"></div></div>'; return { a: area(st.querySelector('.dar-w'), '0.3', '0.4'), side: st.querySelector('.dmul-side'), st }; };
      const steps = [
        { say: `כמה זה ${M('0.3 × 0.4')}? מציירים ריבוע שהוא <b>שלם אחד</b>: ${M('10 × 10')} משבצות. כל משבצת = <b>מאית</b> (${M('0.01')}).`, run: () => {} },
        { say: `לרוחב צובעים ${M('0.3')} – שלוש עשיריות (3 עמודות).`, run: (c, an) => (an ? c.a.cols() : c.a.cols()) },
        { say: `לגובה צובעים ${M('0.4')} – ארבע עשיריות (4 שורות).`, run: c => c.a.rows() },
        { say: `המכפלה = השטח <b>שגם וגם</b> צבוע: ${M('3 × 4 = 12')} משבצות, כלומר 12 מאיות.`, run: c => c.a.both() },
        { say: `${M('0.3 × 0.4 = 0.12')}. <b>עשיריות × עשיריות = מאיות.</b> שימו לב: התוצאה <b>קטנה</b> משני הגורמים – כי לוקחים חלק מחלק.`, run: c => { c.a.count(); c.side.innerHTML = `<div class="dmul-r">${M('3 × 4 = 12')}<br>${M('0.3 × 0.4 = 0.12')}</div>`; } },
        { say: `<b>האלגוריתם:</b> כופלים בלי נקודות (${M('3 × 4 = 12')}), סופרים ספרות אחרי הנקודה בשני הגורמים (${M('1 + 1 = 2')}), ומזיזים את הנקודה 2 מקומות שמאלה מסוף המספר: ${M('12 → 0.12')}.`, run: (c, an) => { c.side.innerHTML = `<div class="dmul-r">${M('3 × 4 = 12')}</div><div class="dpt-demo${an ? ' anim' : ''}" dir="ltr"><span>0</span><span class="g">.</span><span>1</span><span>2</span><i class="hop h1"></i><i class="hop h2"></i></div><div class="muted small">2 ספרות אחרי הנקודה</div>`; } },
        { say: `ועם מספר גדול מ-1: ${M('1.2 × 0.3')}. מפרקים לפי ערך ספרה: ${M('1 × 0.3 + 0.2 × 0.3 = 0.3 + 0.06 = 0.36')}. ובאלגוריתם: ${M('12 × 3 = 36')}, 2 ספרות אחרי הנקודה → ${M('0.36')}.`, run: c => { c.a = area(c.st.querySelector('.dar-w'), '1.2', '0.3'); c.a.all(); c.side.innerHTML = `<div class="dmul-r">${M('1 × 0.3 = 0.3')}<br>${M('0.2 × 0.3 = 0.06')}<br><b>${M('0.36')}</b></div>`; } },
        { say: `<b>אומדן ובדיקת סבירות:</b> ${M('1.2 × 0.3')} ≈ ${M('1 × 0.3 = 0.3')}. התשובה ${M('0.36')} קרובה ✔. אם יצא ${M('3.6')} – הנקודה במקום הלא נכון.`, run: () => {} }
      ];
      return player(el, mk, steps);
    },
    conv(el) {
      const mk = st => { st.innerHTML = '<div class="dcv"><div class="dcv-s"></div><div class="dcv-h"></div><div class="dcv-t"></div></div>'; return { st, s: strip(st.querySelector('.dcv-s'), 3, 4), h: st.querySelector('.dcv-h'), t: st.querySelector('.dcv-t') }; };
      const steps = [
        { say: `${M('3/4')} – השלם מחולק ל-4 חלקים שווים, וצבועים 3.`, run: () => {} },
        { say: `רוצים מכנה של <b>100</b>: כל רבע מתחלק ל-25 חלקים. ${M('4 × 25 = 100')} ו-${M('3 × 25 = 75')}.`, run: c => c.s.refine(25) },
        { say: `${M('3/4 = 75/100')} – 75 מאיות. בריבוע המאה: 75 משבצות.`, run: c => hund(c.h, 75) },
        { say: `ו-75 מאיות כותבים <b>${M('0.75')}</b>. זו הדרך הראשונה: <b>מרחיבים</b> למכנה 10, 100 או 1000.`, run: c => { c.t.innerHTML = `<div class="dcv-eq">${M('3/4 = 75/100 = 0.75')}</div>`; } },
        { say: `${M('3/8')}? 8 לא מגיע ל-100, אבל <b>כן</b> ל-1000: ${M('8 × 125 = 1000')}. ${M('3/8 = 375/1000 = 0.375')}.`, run: c => { c.h.innerHTML = ''; c.t.innerHTML = `<div class="dcv-eq">${M('3/8 = 375/1000 = 0.375')}</div>`; } },
        { say: `הדרך השנייה – <b>מחלקים את המונה במכנה</b> (${M('3 : 8')}). כל שארית "מתפרקת" ל-10 חלקים קטנים יותר וממשיכים.`, run: c => { c.t.innerHTML = ''; const d = divm(c.t, 3, 8); c.dv = d; return d.all(); } }
      ];
      return player(el, mk, steps);
    },
    convRep(el) {
      const mk = st => { st.innerHTML = '<div class="dcv"><div class="dcv-t"></div></div>'; return { t: st.querySelector('.dcv-t') }; };
      const steps = [
        { say: `${M('1/8')}: ${M('1 : 8')} – השארית מגיעה ל-0, והחילוק <b>נגמר</b>: ${M('0.125')}. שבר עשרוני <b>מסתיים</b>.`, run: c => { const d = divm(c.t, 1, 8); return d.all(); } },
        { say: `${M('1/3')}: ${M('1 : 3')}. שארית 1 → 10 : 3 = 3, נשאר <b>שוב 1</b>… השארית חוזרת, ולכן גם הספרה 3 חוזרת בלי סוף.`, run: c => { const d = divm(c.t, 1, 3); return d.all(); } },
        { say: `כותבים ${repHTML(DOP.divDec(1, 3))} – הקו מעל ה-3 אומר "חוזר שוב ושוב". שבר עשרוני <b>מחזורי</b>.`, run: () => {} },
        { say: `${M('1/9')}: גם כאן השארית 1 חוזרת → ${repHTML(DOP.divDec(1, 9))}.`, run: c => { const d = divm(c.t, 1, 9); return d.all(); } },
        { say: `${M('1/7')}: השאריות עוברות 1, 3, 2, 6, 4, 5 – ואז שוב 1! המחזור ארוך: ${repHTML(DOP.divDec(1, 7))}.`, run: c => { const d = divm(c.t, 1, 7); return d.all(); } },
        { say: `<b>מתי זה נגמר?</b> כשאפשר להרחיב את המכנה ל-10, 100, 1000… – כלומר כשהמכנה (אחרי צמצום) בנוי רק מ-2 ומ-5 (2, 4, 5, 8, 20, 25…). מכנה כמו 3, 7, 9 – מחזורי.`, run: c => { c.t.innerHTML = `<div class="dcv-cls"><div class="ok"><b>מסתיים</b><span>${['1/2', '3/4', '2/5', '7/20', '3/8'].map(s => M(s)).join(' ')}</span></div><div class="rp"><b>מחזורי</b><span>${['1/3', '2/3', '1/9', '1/7', '5/6'].map(s => M(s)).join(' ')}</span></div></div>`; } }
      ];
      return player(el, mk, steps);
    }
  };

  // ======================================================================
  // תרגול מודרך בתוך כרטיסייה (רכיב פתרון קטן עם רמזים מדורגים)
  // ======================================================================
  function pad10(cb) { return `<div class="dpad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button type="button" data-d="${d}">${d}</button>`).join('')}</div>`; }
  function guidedV(el, skill, o = {}) {
    // תרגיל חדש בכל פעם, מהמחולל (רמה 1 → 2)
    let n = 0, P, B, miss = 0;
    const lvAt = () => (n < 2 ? 1 : 2);
    function newQ() {
      P = DOP.make(skill, lvAt(), skill === 'addV' ? (n < 2 ? 'same2' : 'diff') : (n < 2 ? 'same2' : 'shortTop')); miss = 0;
      el.innerHTML = `<div class="dgd"><div class="dgd-q">פתרו במאונך: ${M(`${P.a} ${skill === 'addV' ? '+' : '−'} ${P.b}`)} <span class="muted">· אומדן: ${M(DOP.OPS[P.op] && `${P.est.t.replace(/ - /, ' − ')} = ${P.est.v}`)}</span></div>
        <div class="dgd-b"></div><div class="dgd-msg" aria-live="polite"></div>${pad10()}
        <div class="dgd-btns"><button type="button" class="secondary" data-hint>💡 רמז</button><button type="button" class="secondary" data-help>🤝 פותרים יחד צעד אחד</button><button type="button" data-new hidden>תרגיל נוסף ←</button></div></div>`;
      const msg = h => { el.querySelector('.dgd-msg').innerHTML = h; };
      B = board(el.querySelector('.dgd-b'), [P.a, P.b], skill === 'addV' ? '+' : '-', { mode: 'solve',
        onPhase: ph => msg(ph === 'align' ? '👆 לחצו על המספר שזז כדי ליישר <b>נקודה מתחת לנקודה</b>.' : ph === 'pad' ? '👆 לחצו על המשבצת הריקה כדי להשלים <b>אפס</b>.' : ph === 'calc' ? `✏️ ${B ? B.names[B.state().k] : ''}: הקלידו את הספרה (מהעמודה הימנית).` : ''),
        onMove: (t) => { if (t === 'col' && B.state().phase === 'calc') msg(`✔ יופי! עכשיו ה${B.names[B.state().k]}.`); if (t === 'borrow') msg('✔ פרטנו! עכשיו אפשר לחסר בעמודה הזו.'); },
        onWrong: (w, d) => { miss++; msg(WRONG(w, d, B, skill)); },
        onDone: () => { msg(`🎉 נכון! ${M(`${P.a} ${skill === 'addV' ? '+' : '−'} ${P.b} = ${P.ans}`)} – וזה קרוב לאומדן ${M(P.est.v)} ✔`); el.querySelector('[data-new]').hidden = false; n++; if (o.onSolved) o.onSolved(n, miss); } });
      el.querySelector('.dpad').onclick = e => { const b = e.target.closest('[data-d]'); if (b) B.enter(b.dataset.d); };
      el.querySelector('[data-hint]').onclick = () => msg(HINT(B, skill));
      el.querySelector('[data-help]').onclick = () => B.help();
      el.querySelector('[data-new]').onclick = newQ;
    }
    newQ();
    el.addEventListener('keydown', e => { if (/^\d$/.test(e.key) && B) B.enter(e.key); });
  }
  // הודעות טעות ורמזים לפתרון במאונך – משותף לשיעור ולמשחקים
  function WRONG(w, d, B, skill) {
    const nm = B ? B.names : [];
    if (w === 'alignFirst') return B && B.whole ? 'קודם מיישרים: <b>יחידות מתחת ליחידות, עשרות מתחת לעשרות</b> – לחצו על המספר שזז.' : 'קודם מיישרים: <b>נקודה מתחת לנקודה</b> – לחצו על המספר שזז.';
    if (w === 'padFirst') return 'קודם משלימים <b>אפס</b> במשבצת הריקה – כדי שלא נשכח עמודה.';
    if (w === 'needBorrow') return `אי אפשר להוריד ${d.bot} מ-${d.top}. <b>פורטים:</b> לחצו על הספרה שמשמאל (למעלה).`;
    if (w === 'noBorrow') return `כאן לא צריך לפרוט: ${d && B ? B.info().top + ' ≥ ' + B.info().bot : ''}. פשוט מחסרים.`;
    if (w === 'zeroBorrow') return 'מ-0 אי אפשר לפרוט – ממשיכים שמאלה לספרה הראשונה שאינה 0.';
    if (w === 'farBorrow') return 'פורטים מהספרה הקרובה ביותר משמאל (שאינה 0).';
    if (w === 'digit') {
      const ci = d.ci;
      if (skill === 'addV' || ci.ds) return ci.s >= 10 ? `${ci.ds.join(' + ')}${ci.cin ? ' + ' + ci.cin : ''} = ${ci.s}. כותבים רק את ספרת ה${nm[d.k]} – ${ci.s % 10}? והשאר עובר הלאה.` : `חברו שוב את ה${nm[d.k]}: ${ci.ds.join(' + ')}${ci.cin ? ' + ' + ci.cin + ' (העברה)' : ''}.`;
      return `חסרו שוב: ${ci.top} − ${ci.bot}.`;
    }
    return 'נסו שוב 💪';
  }
  function HINT(B, skill) {
    const S = B.state();
    if (S.phase === 'align' && B.whole) return 'המספר הקצר כתוב בצד הלא נכון. הספרה האחרונה שלו צריכה לעמוד <b>מתחת ליחידות</b> של המספר שמעליו. לחצו עליו – והוא יזוז.';
    if (S.phase === 'align') return 'המספר עם פחות ספרות אחרי הנקודה "ברח" ימינה. לחצו עליו – והוא יזוז כך שהנקודות יעמדו בעמודה אחת.';
    if (S.phase === 'pad') return 'במשבצת הריקה אין ספרה – כותבים 0. זה לא משנה את הערך (2.3 = 2.30).';
    const ci = B.info(); if (!ci) return '';
    if (skill === 'addV') return `ב${B.names[S.k]}: ${ci.ds.join(' + ')}${ci.cin ? ' + ' + ci.cin + ' (העברה)' : ''} = ?${ci.s >= 10 ? ' אם יוצא 10 או יותר – כותבים את האחדות ומעבירים 1.' : ''}`;
    return ci.needB ? `ב${B.names[S.k]}: ${ci.top} קטן מ-${ci.bot}, אז פורטים 1 מהעמודה שמשמאל – הוא שווה 10 כאן.` : `ב${B.names[S.k]}: ${ci.top} − ${ci.bot} = ?`;
  }

  root.DOPU = { board, line, rangeFor, area, strips, point, strip, hund, divm, repHTML, FRh, player, DEMOS, guidedV, pad10, WRONG, HINT, still, setStill, wait, esc, disp, ME };
})(typeof window !== 'undefined' ? window : globalThis);
