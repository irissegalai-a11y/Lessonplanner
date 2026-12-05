/* פעולות בשברים עשרוניים – דפי תרגול וחוברות להדפסה (window.DOPP) · כיתה ו' · 4.12
 * לכל מיומנות בנפרד: דף ממוקד (רמה אחת) או חוברת מדורגת (מבססים → מיישמים → מאתגרים). חוברת משולבת – רק כשהמורה בוחרת במפורש.
 * דף תשובות נפרד: תשובות בלבד, או תשובות עם דרך הפתרון. עיצוב רגוע (כמו דפי הצפיפות): רקע לבן, צבע אחד, אפשרות שחור-לבן.
 * מאונך – עמודות מיושרות במשבצות עם שורה להעברה/פריטה; מאוזן והמרה – מקום לדרך; כפל – גם מודל שטח ואומדן.
 * העימוד נמדד בדפדפן: כל פריט נכנס לעמוד הנוכחי, ואם גולש – עובר לעמוד הבא (עמוד קבוע 186×272 מ"מ). */
(function (root) {
  'use strict';
  const DOP = root.DOP;
  const M = s => `<span class="dpp-m m" dir="ltr">${s}</span>`;
  const F = (n, d) => `<span class="dpp-fr"><span>${n}</span><span>${d}</span></span>`;
  const D = e => String(e).replace(/ - /g, ' − ').replace(/ x /g, ' × ');
  const strip = h => String(h || '').replace(/<span class="m" dir="ltr">/g, '<span class="dpp-m m" dir="ltr">');
  const LVN = ['', 'מבססים', 'מיישמים', 'מאתגרים'];
  const sym = P => (P.op === '-' ? '−' : P.op === 'x' ? '×' : '+');
  const nums = P => [P.a, P.b, P.c].filter(x => x != null && x !== '?');
  const frOf = P => (P.w ? `${P.w}${F(P.n, P.d)}` : F(P.n, P.d));
  const ansOf = P => {
    if (P.skill === 'conv') {
      const x = P.x || DOP.divDec(P.n, P.d);
      if (P.kind === 'rep') return `<span class="dpp-m" dir="ltr">${x.int}.${x.pre}<span class="ov">${x.rep}</span></span> (${M(`${x.int}.${x.pre}${x.rep}${x.rep}${x.rep.length < 3 ? x.rep : ''}...`)})`;
      if (P.kind === 'cls') return x.term ? `מסתיים: ${M(P.ans)}` : `מחזורי: <span class="dpp-m" dir="ltr">${x.int}.${x.pre}<span class="ov">${x.rep}</span></span>`;
      if (P.kind === 'approx') return `${M(P.approx)} (בקירוב; ${frOf(P)} = <span class="dpp-m" dir="ltr">${x.int}.${x.pre}<span class="ov">${x.rep}</span></span>)`;
      if (P.kind === 'cmp') return `${P.ansCmp === 'eq' ? 'שווים' : P.ansCmp === 'dec' ? M(P.other) : frOf(P)} (${frOf(P)} = ${M(P.ans)})`;
    }
    if (P.kind === 'digit') return `הספרה ${M(P.hide.digit)} (${M(nums(P).map(D).join(` ${sym(P)} `) + ' = ' + P.ans)})`;
    return M(P.ans) + (P.unit ? ' ' + P.unit : '');
  };
  const steps = P => (P.way || []).map(w => (w.say ? strip(D(w.say)).replace(/(\d[\d.]*( [+−×:=] \d[\d.]*)+)/g, m => M(m)) : w.e ? M(D(w.e) + (w.v != null ? ' = ' + w.v : '')) : '')).filter(Boolean);

  // ---------- משבצות במאונך ----------
  function vgrid(P, o = {}) {
    const op = P.op === '-' ? '-' : '+', L = DOP.vlay(nums(P), op), W = L.W, I = L.I;
    const cells = (fill, cls) => Array.from({ length: W }, (_, k) => `<i class="${cls || ''}">${fill(k)}</i>` + (k === I - 1 && L.P ? `<b>${cls === 'cy' ? '' : fill('pt')}</b>` : '')).join('');
    const rowN = (r, sg) => {
      const rw = L.rows[r];
      return `<div class="vr"><u>${sg}</u>${cells(k => {
        if (k === 'pt') return '.';
        if (o.hide && o.hide.row === r && o.hide.col === k) return '<em></em>';
        return rw.pad[k] && !o.padded ? '' : rw.digits[k];
      })}</div>`;
    };
    const res = o.res ? `<div class="vr res"><u></u>${cells(k => (k === 'pt' ? '.' : L.resRow.digits[k]))}</div>` : `<div class="vr res"><u></u>${cells(k => (k === 'pt' ? '' : ''))}</div>`;
    if (o.blank) { // רמה 3: התלמיד כותב בעצמו – משבצות ריקות
      const bw = W + 2;
      return `<div class="dpp-v blank" dir="ltr">${Array.from({ length: L.rows.length + 2 }, (_, r) => `<div class="vr${r === L.rows.length ? ' ln' : ''}">${Array.from({ length: bw }, () => '<i></i>').join('')}</div>`).join('')}</div>`;
    }
    return `<div class="dpp-v" dir="ltr"><div class="vr cy"><u></u>${cells(() => '', 'cy')}</div>${L.rows.map((_, r) => rowN(r, r === L.rows.length - 1 ? (op === '+' ? '+' : '−') : '')).join('')}<div class="vl"></div>${res}</div>`;
  }
  // מודל שטח (כפל): ריבוע 10×10 לכל שלם
  function areaBox(P) {
    const na = Math.round(Number(P.a) * 10), nb = Math.round(Number(P.b) * 10), ua = Math.max(1, Math.ceil(na / 10)), ub = Math.max(1, Math.ceil(nb / 10)), cs = 3.2;
    let s = '';
    for (let i = 0; i <= ua * 10; i++) s += `<line x1="${i * cs}" y1="0" x2="${i * cs}" y2="${ub * 10 * cs}" stroke="#8a93a6" stroke-width="${i % 10 ? .15 : .5}"/>`;
    for (let j = 0; j <= ub * 10; j++) s += `<line x1="0" y1="${j * cs}" x2="${ua * 10 * cs}" y2="${j * cs}" stroke="#8a93a6" stroke-width="${j % 10 ? .15 : .5}"/>`;
    return `<svg class="dpp-area" viewBox="-1 -1 ${ua * 10 * cs + 2} ${ub * 10 * cs + 2}" width="${ua * 10 * cs + 2}mm" height="${ub * 10 * cs + 2}mm">${s}</svg>`;
  }
  // רצועה מחולקת (המרה, רמה 1)
  function stripBox(P) {
    const W = 120, n = P.d; let s = '';
    for (let i = 0; i < n; i++) s += `<rect x="${i * W / n}" y="0" width="${W / n}" height="9" fill="${i < P.n ? '#b9c0cc' : '#fff'}" stroke="#1d2430" stroke-width=".35"/>`;
    return `<svg class="dpp-strip" viewBox="-1 -1 ${W + 2} 11" width="${W + 2}mm" height="11mm">${s}</svg>`;
  }

  // ---------- פריט אחד ----------
  // מחזיר { html, w: 'third' | 'half' | 'full' }
  function item(P, no) {
    const N = `<span class="no">${no}</span>`, S = P.skill;
    const wl = (n = 2) => `<div class="wl" style="--n:${n}"></div>`;
    const ans = (lab = 'תשובה') => `<div class="an">${lab}: <span class="bl"></span></div>`;
    if (P.kind === 'word') return { w: 'full', html: `<div class="it word">${N}<div class="tx">${strip(P.text)}</div>${S === 'addV' || S === 'subV' ? `<div class="row2"><div class="sq" style="--r:4"></div>${ans()}</div>` : `${wl(2)}${ans()}`}</div>` };
    if (S === 'addV' || S === 'subV') {
      if (P.kind === 'digit') return { w: 'third', html: `<div class="it">${N}<div class="tx">איזו ספרה חסרה?</div>${vgrid(P, { hide: P.hide, padded: false, res: true })}</div>` };
      const ex = M(nums(P).map(D).join(` ${sym(P)} `));
      if (P.lv >= 3 || P.kind === 'calc3') return { w: 'third', html: `<div class="it">${N}<div class="tx">${ex}</div>${vgrid(P, { blank: true })}</div>` };
      return { w: 'third', html: `<div class="it">${N}${vgrid(P)}</div>` };
    }
    if (S === 'addH' || S === 'subH') {
      if (P.kind === 'missing') return { w: 'half', html: `<div class="it">${N}<div class="tx">${strip(P.text)}</div><div class="lb">איך חשבתי?</div>${wl(1)}${ans('המספר החסר')}</div>` };
      return { w: 'half', html: `<div class="it">${N}<div class="tx big">${M(nums(P).join(` ${sym(P)} `) + ' =')} <span class="bl"></span></div><div class="lb">איך חשבתי?</div>${wl(1)}</div>` };
    }
    if (S === 'mul') {
      if (P.kind === 'fromInt') return { w: 'half', html: `<div class="it">${N}<div class="tx">${strip(P.text)}</div>${ans()}<div class="lb">הסבירו:</div>${wl(1)}</div>` };
      if (P.vis) return { w: 'half', html: `<div class="it">${N}<div class="tx">צבעו במודל: ${M(P.a)} לרוחב ו-${M(P.b)} לגובה. כמה משבצות צבועות פעמיים?</div><div class="row2">${areaBox(P)}<div>${ans('משבצות')}<div class="an">${M(`${P.a} × ${P.b} =`)} <span class="bl"></span></div></div></div></div>` };
      if (P.estQ) {
        const ch = DOP.shuf([P.ans].concat((P.mist || []).map(m => m.v)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3));
        return { w: 'half', html: `<div class="it">${N}<div class="tx">בלי לחשב עד הסוף – הקיפו את התשובה הסבירה ל-${M(`${P.a} × ${P.b}`)}:</div><div class="chs">${ch.map(v => `<span>${M(v)}</span>`).join('')}</div><div class="an">אומדן: <span class="bl"></span></div></div>` };
      }
      return { w: 'half', html: `<div class="it">${N}<div class="tx big">${M(`${P.a} × ${P.b} =`)} <span class="bl"></span></div><div class="an">אומדן: <span class="bl s"></span></div><div class="sq" style="--r:2"></div></div>` };
    }
    // המרה
    const fr = frOf(P);
    if (P.kind === 'cls') return { w: 'half', html: `<div class="it">${N}<div class="tx">${fr} – מסתיים או מחזורי? הקיפו ונמקו.</div><div class="chs"><span>מסתיים</span><span>מחזורי</span></div>${wl(1)}</div>` };
    if (P.kind === 'cmp') return { w: 'half', html: `<div class="it">${N}<div class="tx">הקיפו את הגדול: ${fr} או ${M(P.other)} (או: שווים)</div><div class="lb">איך בדקתי?</div>${wl(1)}</div>` };
    if (P.kind === 'rep') return { w: 'half', html: `<div class="it">${N}<div class="tx">כתבו את ${fr} כשבר עשרוני. הספרות חוזרות? סמנו קו מעל המחזור.</div><div class="sq" style="--r:2"></div>${ans()}</div>` };
    if (P.kind === 'approx') return { w: 'half', html: `<div class="it">${N}<div class="tx">כתבו את ${fr} כשבר עשרוני <b>בקירוב</b>, עד המאיות.</div><div class="sq" style="--r:2"></div>${ans('בקירוב')}</div>` };
    if (P.vis) return { w: 'half', html: `<div class="it">${N}<div class="tx">איזה חלק צבוע? כתבו כשבר וכשבר עשרוני.</div>${stripBox(P)}<div class="an">${F('&nbsp;&nbsp;', '&nbsp;&nbsp;')} = <span class="bl s"></span></div></div>` };
    return { w: 'half', html: `<div class="it">${N}<div class="tx big">${fr} = <span class="bl"></span></div><div class="lb">${P.lv === 1 ? 'מרחיבים ל-10 / 100 / 1000:' : 'הרחבה או חילוק:'}</div>${wl(1)}</div>` };
  }

  // ---------- בחירת תרגילים ----------
  function pickSet(skill, lv, n) {
    let L = DOP.list(skill, lv, n * 3);
    const words = L.filter(P => P.kind === 'word'), rest = L.filter(P => P.kind !== 'word');
    const nw = Math.min(words.length, lv === 1 ? 1 : Math.max(1, Math.round(n / 5)));
    L = rest.slice(0, n - nw).concat(words.slice(0, nw));
    if (skill === 'mul') { // המחשה (מודל שטח) ואומדן – לפי הרמה
      const tt = L.filter(P => P.kind === 'calc' && P.area && Number(P.a) < 1.05 && Number(P.b) < 1.05);
      if (lv <= 2) { const v = tt[0] || null; if (v) v.vis = true; else if (lv <= 2) { const P = DOP.make('mul', 2, 'tt'); P.vis = true; L[0] = P; } }
      const e = L.filter(P => P.kind === 'calc' && !P.vis && P.mist && P.mist.length >= 2).slice(0, lv === 1 ? 1 : 2); e.forEach(P => { P.estQ = true; });
    }
    if (skill === 'conv' && lv === 1) L.filter(P => P.kind === 'calc' && !P.w && P.d <= 20).slice(0, 2).forEach(P => { P.vis = true; });
    // סדר: מהקל לקשה – תרגילים, אחר כך המחשה/אומדן, ובסוף בעיות מילוליות
    const rank = P => (P.kind === 'word' ? 3 : P.vis ? -1 : P.estQ ? 1 : 0);
    return L.slice(0, n).sort((a, b) => rank(a) - rank(b));
  }

  // ---------- עמודים ----------
  const TITLE = sk => DOP.SKILLS[sk].name;
  const INSTR = {
    addV: lv => lv >= 3 ? 'כתבו במאונך במשבצות: נקודה מתחת לנקודה, משלימים אפסים, ואז מחברים.' : 'השלימו אפסים במשבצות הריקות, וחברו מימין לשמאל. את ההעברה כתבו בשורה העליונה.',
    subV: lv => lv >= 3 ? 'כתבו במאונך במשבצות: נקודה מתחת לנקודה, משלימים אפסים, ואז מחסרים.' : 'השלימו אפסים במשבצות הריקות, וחסרו מימין לשמאל. כשפורטים – כתבו מעל הספרה.',
    addH: () => 'חשבו בעל פה. כתבו בקצרה איך חשבתם (השלמה לשלם, פירוק, עיגול ותיקון).',
    subH: () => 'חשבו בעל פה. כתבו בקצרה איך חשבתם (דרך השלם, ספירה קדימה, עיגול ותיקון).',
    mul: () => 'לפני כל תרגיל – אומדן. כופלים בלי נקודות, סופרים ספרות אחרי הנקודה, ובודקים מול האומדן.',
    conv: lv => lv >= 3 ? 'כתבו כשבר עשרוני. מחזורי – קו מעל הספרות שחוזרות. "בקירוב" – רק כשמבקשים.' : 'כתבו כשבר עשרוני: מרחיבים ל-10, 100 או 1000 – או מחלקים את המונה במכנה.'
  };
  const pageHead = (title, sub, first, sol) => `<div class="dpp-hd"><div class="t"><b>${title}</b></div><div class="lv${sol ? ' sol' : ''}">${sub}</div></div>${first && !sol ? '<div class="dpp-who"><span>שם: <i></i></span><span>כיתה: <i class="s"></i></span></div>' : ''}`;
  const pageEl = (head, sol) => { const d = document.createElement('section'); d.className = 'ws-page dpp-page' + (sol ? ' wskey dpp-sol' : ''); d.innerHTML = `${head}<div class="dpp-bd"></div><div class="dpp-ft"><span class="pn"></span><span class="br">mathinclass</span></div>`; return d; };
  // זרימה: מוסיפים "שורות" (קבוצות פריטים לפי רוחב) לעמוד; גולש → עמוד חדש
  function flow(out, sections, o) {
    const pages = [];
    let pg = null;
    const newPage = (head, sol) => { pg = pageEl(head, sol); out.appendChild(pg); pages.push(pg); return pg.querySelector('.dpp-bd'); };
    const fits = bd => bd.scrollHeight <= bd.clientHeight + 1;
    for (const sec of sections) {
      let bd = newPage(sec.head, sec.sol);
      const blocks = sec.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const wrap = document.createElement('div'); wrap.innerHTML = blocks[i]; const el = wrap.firstElementChild;
        bd.appendChild(el);
        if (!fits(bd) && bd.children.length > 1) { el.remove(); bd = newPage(sec.contHead || sec.head.replace(/<div class="dpp-who">[\s\S]*$/, ''), sec.sol); bd.appendChild(el); }
      }
    }
    pages.forEach((p, i) => { p.querySelector('.pn').textContent = `${o.label} · עמוד ${i + 1} מתוך ${pages.length}`; });
    return pages.length;
  }
  // שורות פריטים: שלישים / חצאים / מלא
  function rows(items) {
    const out = []; let cur = [], kind = null;
    const flush = () => { if (cur.length) out.push(`<div class="dpp-row ${kind}">${cur.join('')}</div>`); cur = []; };
    for (const it of items) {
      const per = it.w === 'third' ? 3 : it.w === 'half' ? 2 : 1;
      if (kind !== it.w || cur.length >= per) { flush(); kind = it.w; }
      cur.push(it.html);
    }
    flush(); return out;
  }
  function keyBlock(P, no, withSteps) {
    const st = withSteps ? steps(P) : [];
    return `<div class="dpp-k"><b>${no}.</b> ${ansOf(P)}${st.length ? `<div class="ks">${st.join(' · ')}</div>` : ''}${withSteps && P.est ? `<div class="ks">אומדן: ${M(D(P.est.t) + ' = ' + P.est.v)}</div>` : ''}</div>`;
  }

  // מסמך: o = { skills:[...], product:'sheet'|'booklet', lv, n, key:'none'|'ans'|'steps', bw }
  function build(out, o) {
    out.innerHTML = '';
    out.classList.toggle('dpp-bw', !!o.bw);
    const secs = [], keys = [];
    const combo = o.skills.length > 1;
    const label = combo ? 'חוברת משולבת' : TITLE(o.skills[0]);
    let no = 0;
    o.skills.forEach((sk, si) => {
      const lvs = o.product === 'booklet' ? [1, 2, 3] : [o.lv];
      lvs.forEach((lv, li) => {
        const n = o.product === 'booklet' ? Math.max(4, Math.round(o.n / 3)) : o.n;
        const set = pickSet(sk, lv, n); let k = 0;
        const its = set.map(P => { no = o.product === 'booklet' || combo ? no + 1 : ++k; return Object.assign(item(P, no), { P, no }); });
        const head = pageHead(TITLE(sk), `${o.product === 'booklet' ? 'חוברת מדורגת · ' : ''}רמה ${lv} – ${LVN[lv]}`, si === 0 && li === 0, false);
        const instr = `<p class="dpp-in">${INSTR[sk](lv)}</p>`;
        secs.push({ head, blocks: [instr].concat(rows(its)) });
        keys.push({ sk, lv, its });
      });
    });
    let total = flow(out, secs.length > 1 && o.product === 'booklet' ? merge(secs) : secs, { label });
    if (o.key !== 'none') {
      const head = pageHead(`${label} – דף תשובות`, o.key === 'steps' ? 'תשובות ודרך פתרון (למורה)' : 'תשובות (למורה)', false, true);
      const fine = [], ch = o.key === 'steps' ? 1 : 4;
      keys.forEach(K => {
        fine.push(`<h3 class="dpp-kh">${combo ? TITLE(K.sk) + ' · ' : ''}רמה ${K.lv} – ${LVN[K.lv]}</h3>`);
        for (let i = 0; i < K.its.length; i += ch) fine.push(`<div class="dpp-ks${o.key === 'steps' ? ' st' : ''}">${K.its.slice(i, i + ch).map(it => keyBlock(it.P, it.no, o.key === 'steps')).join('')}</div>`);
      });
      total += flow(out, [{ head, blocks: fine, sol: true }], { label: label + ' · תשובות' });
    }
    return total;
  }
  // חוברת: כל הרמות ברצף (רמה חדשה – כותרת ביניים, לא עמוד חדש)
  function merge(secs) {
    const blocks = [];
    secs.forEach((s, i) => { if (i) blocks.push(`<h3 class="dpp-kh lvh">${s.head.match(/<div class="lv[^"]*">([^<]+)</)[1]}</h3>`); blocks.push(...s.blocks); });
    return [{ head: secs[0].head, blocks }];
  }

  // ---------- כרטיס בדף ההדפסה ----------
  function form(el, outEl) {
    const $ = id => document.getElementById(id);
    let pre = null; try { pre = sessionStorage.getItem('math-dop'); } catch (e) { /* לא חובה */ }
    const opt = k => `<option value="${k}"${k === pre ? ' selected' : ''}>${DOP.SKILLS[k].icon} ${DOP.SKILLS[k].name}</option>`;
    el.innerHTML = `<div class="card pl-card noprint">
      <p class="muted small">כל מיומנות בנפרד: דף ממוקד ברמה אחת, או חוברת מדורגת (מבססים ← מיישמים ← מאתגרים). מאונך – משבצות מיושרות עם מקום להעברה ולפריטה; מאוזן והמרה – מקום לדרך; כפל – גם מודל שטח ואומדן. דף התשובות נפרד.</p>
      <div class="pl-form">
        <label>מיומנות <select id="dppS" class="tinput">${DOP.ORDER.map(opt).join('')}</select></label>
        <label>מה מדפיסים? <select id="dppP" class="tinput"><option value="sheet">דף תרגול ממוקד</option><option value="booklet">חוברת מדורגת (3 רמות)</option></select></label>
        <label id="dppLw">רמה <select id="dppL" class="tinput"><option value="1">רמה 1 – מבססים</option><option value="2" selected>רמה 2 – מיישמים</option><option value="3">רמה 3 – מאתגרים</option></select></label>
        <label>כמה תרגילים? <select id="dppN" class="tinput">${[6, 9, 12, 15, 18, 24].map(n => `<option${n === 12 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>דף תשובות <select id="dppK" class="tinput"><option value="ans">תשובות בלבד</option><option value="steps">תשובות + דרך הפתרון</option><option value="none">בלי דף תשובות</option></select></label>
        <label class="pl-chk"><input type="checkbox" id="dppBW"> שחור-לבן</label>
        <label class="pl-chk"><input type="checkbox" id="dppC"> חוברת משולבת – כמה מיומנויות יחד</label>
        <div id="dppCs" class="dpp-cs hidden">${DOP.ORDER.map(k => `<label class="pl-chk"><input type="checkbox" data-dpc="${k}"${k === (pre || DOP.ORDER[0]) ? ' checked' : ''}> ${DOP.SKILLS[k].name}</label>`).join('')}</div>
      </div>
      <div class="actions"><button type="button" id="dppGo">🖨️ יצירת הדף</button><button type="button" class="secondary hidden" id="dppPrint">🖨️ הדפסה</button></div>
      <div class="muted" id="dppMsg"></div></div>`;
    const sync = () => { const c = $('dppC').checked; $('dppCs').classList.toggle('hidden', !c); $('dppS').disabled = c; $('dppLw').hidden = $('dppP').value === 'booklet'; $('dppN').previousSibling.textContent = $('dppP').value === 'booklet' ? 'כמה תרגילים בכל החוברת? ' : 'כמה תרגילים? '; };
    ['dppC', 'dppP'].forEach(i => { $(i).onchange = sync; }); sync();
    $('dppGo').onclick = () => (root.wsGate || (f => f()))(() => {
      const skills = $('dppC').checked ? [...el.querySelectorAll('[data-dpc]:checked')].map(x => x.dataset.dpc) : [$('dppS').value];
      if (!skills.length) { $('dppMsg').textContent = 'בחרו לפחות מיומנות אחת.'; return false; }
      const o = { skills, product: $('dppP').value, lv: Number($('dppL').value), n: Number($('dppN').value), key: $('dppK').value, bw: $('dppBW').checked };
      const out = outEl || $('wsout');
      const pages = build(out, o);
      out.dataset.what = 'פעולות בעשרוניים: ' + skills.join(',');
      $('dppPrint').classList.remove('hidden');
      $('dppGo').textContent = '🔄 יצירה מחדש (תרגילים חדשים)';
      $('dppMsg').textContent = `מוכן – ${pages} עמודים. גללו למטה לתצוגה מקדימה, או לחצו "הדפסה".`;
      if (root.track) try { root.track('הדפסה: פעולות בעשרוניים', `${skills.join(',')} · ${o.product === 'booklet' ? 'חוברת' : 'רמה ' + o.lv}`); } catch (e) { /* לא חובה */ }
      return true;
    });
    $('dppPrint').onclick = () => window.print();
  }

  const DOPP = { form, build, item, pickSet, ansOf, steps, vgrid };
  if (typeof module !== 'undefined' && module.exports) module.exports = DOPP;
  root.DOPP = DOPP;
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof document !== 'undefined') {
  const el = document.getElementById('dppForm');
  if (el && !document.getElementById('dppGo') && window.DOP) window.DOPP.form(el, document.getElementById('wsout'));
}
