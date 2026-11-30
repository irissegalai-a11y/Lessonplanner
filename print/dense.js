/* צפיפות – מה יש בין לבין? · דפי עבודה להדפסה (כיתה ו', 30.11)
 * 3 רמות (מבססים / מיישמים / מאתגרים), בכל לחיצה מספרים אחרים, ודף פתרונות לכל רמה.
 * רק דוגמאות "צמודות" (איריס): 0.39 ו-0.4, 2.99 ו-3, 0.399 ו-0.4, שברים בלי מונה שלם ביניהם.
 * רמה 3 – בלי עשרוני מחזורי, בלי מכנה 7 ובלי ספירה של "עד ארבע ספרות" (איריס 30.11: "רמה 3 גבוהה מדי").
 * DNP.page(lv, sol, data) מחזיר HTML של עמוד; DNP.gen(lv) – הנתונים (גם ב-node, לבדיקה הבלתי תלויה ב-tests/suites/dense.test.js).
 * כל משימה נושאת chk – רשימת טענות מתמטיות שהבודק מאמת בעצמו. */
(function (root) {
  'use strict';
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  // מספר עשרוני = k יחידות של 10^-p, כמחרוזת בלי אפסים מיותרים
  const D = (k, p) => { const s = String(k).padStart(p + 1, '0'); const w = s.slice(0, s.length - p), f = p ? s.slice(-p).replace(/0+$/, '') : ''; return f ? w + '.' + f : w; };
  // קטע "צמוד": [k, k+1] ביחידות של 10^-p, והקצה העליון עגול (0.39 ← 0.4, 2.99 ← 3, 0.399 ← 0.4)
  function gap(p, whole) {
    const u = 10 ** p, a = whole ? R(1, 5) : R(0, 4);
    const k = whole ? a * u - 1 : a * u + R(1, 9) * (u / 10) - 1;
    return { k, p, lo: D(k, p), hi: D(k + 1, p) };
  }
  const DZ = (k, p) => { const s = String(k).padStart(p + 1, '0'); return s.slice(0, s.length - p) + '.' + s.slice(-p); }; // עם האפסים בסוף (0.390)
  // k שנתות שונות מתוך 2..8, במרחק 2 לפחות זו מזו (תיבות לא עולות זו על זו ולא על תוויות הקצוות)
  const spread = k => { for (;;) { const a = shuf([2, 3, 4, 5, 6, 7, 8]).slice(0, k).sort((x, y) => x - y); if (a.every((v, i) => !i || v - a[i - 1] >= 2)) return a; } };
  const at = (g, i, extra = 1) => D(g.k * 10 ** extra + i, g.p + extra); // שנתה i כשהקטע מחולק ל-10^extra
  const FR1 = [[[1, 3], [1, 2]], [[1, 4], [1, 3]], [[1, 2], [2, 3]], [[2, 3], [3, 4]], [[1, 4], [1, 2]], [[1, 2], [3, 4]], [[1, 2], [3, 5]]];
  const FR2 = [[1, 3], [2, 5], [3, 7], [1, 5], [3, 5], [2, 7], [4, 9]]; // k/n ו-(k+1)/n
  const FRDEC = [[[3, 4], 80], [[1, 4], 30], [[2, 5], 45], [[1, 2], 55], [[3, 5], 65], [[1, 5], 25], [[4, 5], 85]]; // שבר, ועשרוני במאיות שגדול ממנו
  const DECFR = [[45, [1, 2]], [70, [3, 4]], [20, [1, 4]], [55, [3, 5]], [35, [2, 5]], [75, [4, 5]]]; // עשרוני במאיות, ושבר שגדול ממנו
  const lcm = (a, b) => a / gcd(a, b) * b;
  const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

  // ---------- הנתונים ----------
  function gen(lv) {
    if (lv === 1) {
      const g1 = gap(2), g3 = gap(2, true);
      const b1 = spread(3);
      const [[a, b], [c, d]] = pick(FR1), L = lcm(b, d), na = a * L / b, nc = c * L / d;
      const ptA = R(1, 9); let mk; do mk = R(1, 9); while (Math.abs(mk - ptA) < 2);
      return { lv, g1, b1, g3, ptA, mk, fr: { a, b, c, d, L, na, nc }, tfX: at(g1, R(1, 9)), tfOut: D(g1.k + 2, g1.p) };
    }
    if (lv === 2) {
      const g = gap(3), box2 = spread(2), ptB = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(i => !box2.includes(i)))[0];
      const [k, n] = pick(FR2), [[fa, fb], dd] = pick(FRDEC);
      const og = gap(2), ord = [og.lo, at(og, 1), at(og, 9), at(og, 99, 2), og.hi];
      return { lv, g, box: box2, ptB, fr: { k, n }, fd: { fa, fb, dd }, og, ord, ordShow: shuf(ord) };
    }
    const m1 = gap(2), m2 = gap(2, true), [[a, b], [c, d]] = pick(FR1);
    // שבר עם תנאי בין שני שברים: מונה קבוע או מכנה קבוע – רק תנאים שיש להם פתרון
    const [[p1, q1], [p2, q2]] = pick([[[1, 3], [1, 2]], [[1, 4], [1, 3]], [[2, 3], [3, 4]], [[1, 2], [3, 4]]]);
    const inside = (n, dd) => n * q1 > p1 * dd && n * q2 < p2 * dd;
    const byNum = n => { const r = []; for (let dd = 1; dd <= 60; dd++) if (inside(n, dd)) r.push([n, dd]); return r; };
    const byDen = dd => { const r = []; for (let n = 1; n < dd; n++) if (inside(n, dd)) r.push([n, dd]); return r; };
    const num = shuf([2, 3, 4, 5]).find(n => byNum(n).length >= 1), den = [10, 12, 8].find(x => byDen(x).length >= 1);
    const [dv, [fn, fd]] = pick(DECFR), W = R(2, 5), H = R(1, 9);
    return { lv, m1, m2, fr: { a, b, c, d }, cond: { p1, q1, p2, q2, num, den, numSol: byNum(num), denSol: byDen(den) }, df: { dv, fn, fd }, cg: gap(2), W, H };
  }

  // ---------- תצוגה ----------
  const F = (n, d) => `<span class="dnp-fr"><i>${n}</i><i>${d}</i></span>`;
  const M = h => `<span class="dnp-m">${h}</span>`;
  function page(lv, sol, X) {
    const BL = (a, c = '') => `<span class="dnp-bl ${c}">${sol ? a : ''}</span>`;
    const LN = n => sol ? '' : `<div class="dnp-ln">${'<i></i>'.repeat(n)}</div>`;
    const MODEL = h => sol ? `<div class="dnp-model"><b>פתרון לדוגמה:</b> ${h}</div>` : '';
    const MIS = h => sol ? `<div class="dnp-mis"><b>טעות נפוצה:</b> ${h}</div>` : '';
    const TF = (q, ok) => `<div class="dnp-tf"><div class="q">${q}</div><div class="c"><span class="${sol && ok ? 'on' : ''}">נכון</span><span class="${sol && !ok ? 'on' : ''}">לא נכון</span></div></div>`;
    const TK = (n, t, kind, body) => `<div class="dnp-tk"><div class="dnp-th"><span class="n">${n}</span><span class="tt">${t}</span>${kind ? `<span class="kd">${kind}</span>` : ''}</div>${body}</div>`;
    const NL = (n, o) => numLine(n, Object.assign({ sol }, o));
    const STAR = '<svg width="4mm" height="4mm" viewBox="0 0 24 24" style="vertical-align:-0.6mm"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="currentColor"/></svg>';
    const NAME = ['', 'מבססים', 'מיישמים', 'מאתגרים'][lv];
    const head = `<div class="dnp-hd"><div class="t"><small>כיתה ו' · מספרים עשרוניים ושברים</small><b>צפיפות – מה יש בין לבין?</b></div>
      <div class="dnp-lv${sol ? ' sol' : ''}"><span class="st">${STAR.repeat(lv)}</span>${sol ? 'פתרונות למורה · ' : ''}רמה ${lv} – ${NAME}</div></div>
      ${sol ? '' : `<div class="dnp-who"><span>שם: <i></i></span><span>כיתה: <i class="s"></i></span><span>תאריך: <i class="s"></i></span></div>`}`;
    let body = '';
    if (lv === 1) {
      const { g1, b1, g3, ptA, mk, fr, tfX, tfOut } = X, mid = fr.na * 2 + 1;
      const boxes = Object.fromEntries(b1.map(i => [i, at(g1, i)]));
      body = (sol ? '' : `<div class="dnp-tip"><b>תזכורת:</b> בין כל שני מספרים יש עוד מספרים. כדי למצוא אותם <b>מוסיפים אפס בסוף</b> – ${M('0.4 = 0.40 = 0.400')} – ומחלקים את הקטע לחלקים קטנים יותר. בשברים: <b>מרחיבים</b> לאותו מכנה, ואם אין מונה ביניהם – מרחיבים שוב.</div>`) + `
      ${TK(1, `הקטע מ-${M(g1.lo)} עד ${M(g1.hi)} מחולק ל-10 חלקים שווים. כתבו בתיבות את המספרים.`, 'ישר מספרים',
        NL(10, { lab: { 0: g1.lo, 10: g1.hi }, box: boxes })
        + `<p>כל חלק קטן שווה ל-${BL('0.001')} &nbsp; כלומר: עשירית / מאית / <span class="${sol ? 'dnp-ans' : ''}">אלפית</span> (הקיפו).</p>`
        + MIS(`לחשוב שאחרי ${M(g1.lo)} בא מיד ${M(g1.hi)}, בלי כלום ביניהם.`))}
      ${TK(2, 'מוסיפים אפס ומוצאים מספרים ביניהם', '',
        `<ol class="dnp-ab"><li>כתבו עם שלוש ספרות אחרי הנקודה: &nbsp; ${M(g1.lo + ' = ' + BL(DZ(g1.k * 10, 3)))} &nbsp;&nbsp; ${M(g1.hi + ' = ' + BL(DZ(g1.k * 10 + 10, 3)))}</li>
        <li>כתבו <b>שלושה</b> מספרים שונים בין ${M(g1.lo)} ל-${M(g1.hi)}: ${BL(at(g1, 1))} ${BL(at(g1, 5))} ${BL(at(g1, 99, 2))}</li></ol>`)}
      ${TK(3, `הקטע מ-${M(g3.lo)} עד ${M(g3.hi)} מחולק ל-10 חלקים שווים.`, 'ישר מספרים',
        NL(10, { lab: { 0: g3.lo, 10: g3.hi }, pt: { [ptA]: 'A' }, ptSol: { [mk]: at(g3, mk) } })
        + `<ol class="dnp-ab"><li>איזה מספר מסמנת הנקודה A? ${BL(at(g3, ptA))}</li><li>סמנו על הישר את המספר ${M(at(g3, mk))}.</li>
        <li>כתבו מספר בין ${M(g3.lo)} ל-${M(g3.hi)} שיש בו <b>ארבע</b> ספרות אחרי הנקודה: ${BL(at(g3, 55, 2) + ' (למשל)', 'w')}</li></ol>`)}
      ${TK(4, 'שבר בין שני שברים', 'שברים',
        `<p>מחפשים שבר בין ${M(F(fr.a, fr.b))} ל-${M(F(fr.c, fr.d))}.</p>
        <ol class="dnp-ab"><li>מכנה משותף ${fr.L}: &nbsp;${M(F(fr.a, fr.b) + ' = ' + F(BL(fr.na, 's'), fr.L))} &nbsp;&nbsp; ${M(F(fr.c, fr.d) + ' = ' + F(BL(fr.nc, 's'), fr.L))} &nbsp;&nbsp; האם יש מונה שלם בין ${fr.na} ל-${fr.nc}? ${BL('לא')}</li>
        <li>מרחיבים שוב פי 2: &nbsp;${M(F(fr.a, fr.b) + ' = ' + F(BL(fr.na * 2, 's'), fr.L * 2))} &nbsp;&nbsp; ${M(F(fr.c, fr.d) + ' = ' + F(BL(fr.nc * 2, 's'), fr.L * 2))} &nbsp;&nbsp; שבר ביניהם: ${M(F(BL(mid, 's'), fr.L * 2))}</li>
        ${fr.L * 2 <= 24 ? `<li>על הישר (מ-0 עד 1, ב-${fr.L * 2} חלקים) כתבו בתיבה את השבר שמצאתם:</li>` : ''}</ol>`
        + (fr.L * 2 <= 24 ? NL(fr.L * 2, { lab: { 0: '0', [fr.L * 2]: '1', [fr.na * 2]: [fr.a, fr.b], [fr.nc * 2]: [fr.c, fr.d] }, box: { [mid]: [mid, fr.L * 2] } }) : ''))}
      ${TK(5, 'נכון או לא נכון? הקיפו.', '',
        TF(`${M(tfX)} נמצא בין ${M(g1.lo)} ל-${M(g1.hi)}.`, true)
        + TF(`בין ${M(g1.lo)} ל-${M(g1.hi)} אין אף מספר, כי הם "צמודים".`, false)
        + TF(`${M(tfOut)} נמצא בין ${M(g1.lo)} ל-${M(g1.hi)}.`, false)
        + MODEL(`${M(tfOut + ' = ' + DZ((g1.k + 2) * 10, 3))} והוא גדול מ-${M(DZ(g1.k * 10 + 10, 3))} – כבר אחרי הקטע.`))}`;
    } else if (lv === 2) {
      const { g, box, ptB, fr, fd, ord, ordShow, og } = X, n4 = fr.n * 4, s = fr.k * 4;
      const midR = red(s + 2, n4);
      const fdA = fd.fa * 100 / fd.fb, d1 = D(fdA + 1, 2), d2 = D(fdA + 3, 2), d1f = red(fdA + 1, 100);
      body = `${TK(1, `הקטע מ-${M(g.lo)} עד ${M(g.hi)} מחולק ל-10 חלקים שווים.`, 'ישר מספרים',
        NL(10, { lab: { 0: g.lo, 10: g.hi }, box: Object.fromEntries(box.map(i => [i, at(g, i)])), pt: { [ptB]: 'B' } })
        + `<ol class="dnp-ab"><li>כתבו בתיבות את המספרים. &nbsp; הנקודה B: ${BL(at(g, ptB))}</li>
        <li>כתבו מספר בין ${M(g.lo)} ל-${M(g.hi)} שאינו נמצא על אף שנתה: ${BL(at(g, 45, 2) + ' (למשל)', 'w')}</li></ol>`)}
      ${TK(2, `שלושה שברים בין ${M(F(fr.k, fr.n))} ל-${M(F(fr.k + 1, fr.n))}`, 'שברים',
        `<p>כתבו את ${M(F(fr.k, fr.n))} ואת ${M(F(fr.k + 1, fr.n))} עם המכנה ${n4}: &nbsp; ${M(F(BL(s, 's'), n4))} &nbsp; ${M(F(BL(s + 4, 's'), n4))}. &nbsp; הקטע ביניהם מחולק ל-4 חלקים – כתבו בתיבות:</p>`
        + NL(4, { lab: { 0: [fr.k, fr.n], 4: [fr.k + 1, fr.n] }, box: { 1: [s + 1, n4], 2: [s + 2, n4], 3: [s + 3, n4] } })
        + `<p>איזה מהשברים שמצאתם נמצא <b>בדיוק באמצע</b>? ${BL(M(F(s + 2, n4) + (midR[1] !== n4 ? ' = ' + F(midR[0], midR[1]) : '')), 'w')}</p>`
        + MIS(`לחשוב שבין ${M(F(fr.k, fr.n))} ל-${M(F(fr.k + 1, fr.n))} אין שבר, כי אין מונה שלם בין ${fr.k} ל-${fr.k + 1}.`))}
      ${TK(3, 'בין שבר לעשרוני', 'מעורב',
        `<ol class="dnp-ab"><li>כתבו כמספר עשרוני: ${M(F(fd.fa, fd.fb) + ' = ' + BL(D(fdA, 2)))}</li>
        <li>כתבו שני מספרים עשרוניים בין ${M(F(fd.fa, fd.fb))} ל-${M(D(fd.dd, 2))}: ${BL(d1)} ${BL(d2)}</li>
        <li>כתבו אחד מהם כשבר מצומצם: ${BL(M(d1 + ' = ' + F(d1f[0], d1f[1])), 'w')}</li></ol>`)}
      ${TK(4, 'סדרו מהקטן לגדול', '',
        `<p>${M(ordShow.join(' &nbsp;&nbsp; '))}</p>
        <p>${M(ord.map(x => BL(x)).join(' &nbsp;&lt;&nbsp; '))} &nbsp; (הקטן ביותר משמאל)</p>`
        + MIS(`"${M(ord[3])} הכי גדול כי יש בו הכי הרבה ספרות".`))}
      ${TK(5, 'נכון או לא נכון? נמקו את אחת התשובות.', 'נימוק',
        TF(`${M(ord[3])} קרוב יותר ל-${M(og.hi)} מאשר ${M(ord[2])}.`, true)
        + TF(`בין ${M(F(fr.k, fr.n))} ל-${M(F(fr.k + 1, fr.n))} יש רק שבר אחד – ${M(F(midR[0], midR[1]))}.`, false)
        + TF(`המספר הבא אחרי ${M(og.lo)} הוא ${M(og.hi)}.`, false)
        + LN(3) + MODEL(`אין "מספר הבא": בין ${M(og.lo)} ל-${M(og.hi)} יש ${M(at(og, 1))}, ${M(at(og, 1, 2))}, ${M(at(og, 1, 3))} ועוד – תמיד אפשר להוסיף ספרה. המרחק של ${M(ord[3])} מ-${M(og.hi)} הוא ${M('0.0001')}, ושל ${M(ord[2])} – ${M('0.001')}.`))}`;
    } else {
      const { m1, m2, fr, cond, df, cg, W, H } = X, L = lcm(fr.b, fr.d), na = fr.a * L / fr.b * 2, nc = fr.c * L / fr.d * 2;
      const mr = red(na + 1, L * 2), sols = a => a.map(([n, d]) => M(F(n, d))).join(' או ');
      const dvS = D(df.dv, 2), fdec = df.fn * 100 / df.fd;
      body = `${TK(1, 'בדיוק באמצע', 'ישר מספרים',
        `<div class="dnp-row2"><div>${NL(2, { lab: { 0: m1.lo, 2: m1.hi }, box: { 1: at(m1, 5) }, w: 320 })}</div><div>${NL(2, { lab: { 0: m2.lo, 2: m2.hi }, box: { 1: at(m2, 5) }, w: 320 })}</div></div>
        <p>ואיזה שבר נמצא בדיוק באמצע בין ${M(F(fr.a, fr.b))} ל-${M(F(fr.c, fr.d))}? ${BL(M(F(mr[0], mr[1])))} &nbsp; איך בדקתם? ${BL(M(F(na, L * 2) + ', ' + F(na + 1, L * 2) + ', ' + F(nc, L * 2)), 'w')}</p>`)}
      ${TK(2, `שבר בין ${M(F(cond.p1, cond.q1))} ל-${M(F(cond.p2, cond.q2))} – עם תנאי`, 'שברים',
        `<ol class="dnp-ab"><li>שהמונה שלו <b>${cond.num}</b>: ${BL(M(F(...cond.numSol[0])), 'w')}</li><li>שהמכנה שלו <b>${cond.den}</b>: ${BL(M(F(...cond.denSol[0])), 'w')}</li></ol>`
        + MODEL(`כל התשובות: מונה ${cond.num} – ${sols(cond.numSol)}; מכנה ${cond.den} – ${sols(cond.denSol)}. בודקים בהרחבה למכנה משותף או בעשרוני.`))}
      ${TK(3, `בין ${M(dvS)} ל-${M(F(df.fn, df.fd))}`, 'מעורב',
        `<p>כתבו שני מספרים בין ${M(dvS)} ל-${M(F(df.fn, df.fd))}. (רמז: כתבו את ${M(F(df.fn, df.fd))} כמספר עשרוני.) &nbsp; ${BL(D(df.dv + 1, 2))} ${BL(D(df.dv * 10 + 35, 3))}</p>`
        + MIS(`לכתוב מספר גדול מ-${M(D(fdec, 2))} – למשל ${M(D(fdec + 1, 2))} – ולשכוח ש-${M(F(df.fn, df.fd) + ' = ' + D(fdec, 2))}.`))}
      ${TK(4, 'כמה יש?', 'חשיבה',
        `<ol class="dnp-ab"><li>כמה מספרים בין ${M(cg.lo)} ל-${M(cg.hi)} כתובים עם <b>בדיוק שלוש</b> ספרות אחרי הנקודה? ${BL('9')}</li>
        <li>וכמה מספרים יש בין ${M(cg.lo)} ל-${M(cg.hi)} בסך הכול? ${BL('אינסוף', 'w')}</li></ol>`
        + MODEL(`מ-${M(at(cg, 1))} עד ${M(at(cg, 9))} – 9 מספרים. בסך הכול – אינסוף: תמיד אפשר להוסיף עוד ספרה.`))}
      ${TK(5, `נועה טוענת: "המספר הכי קרוב ל-${M('0.' + H)} שגדול ממנו הוא ${M('0.' + H + '1')}." האם היא צודקת? הסבירו.`, 'ניתוח טעות',
        LN(2) + MODEL(`לא. ${M('0.' + H + '01')} קרוב יותר, וגם ${M('0.' + H + '001')}… אין "מספר הכי קרוב" – בין ${M('0.' + H)} לכל מספר גדול ממנו יש עוד מספרים.`))}
      ${TK(6, `איזה מספר קרוב יותר ל-${M(W)}: ${M(D(W * 100 - 1, 2))} או ${M(D(W * 1000 - 1, 3))}? הסבירו.`, 'נימוק',
        LN(2) + MODEL(`${M(D(W * 1000 - 1, 3))}. חסרה לו רק אלפית אחת (${M('0.001')}) עד ${M(W)}, ול-${M(D(W * 100 - 1, 2))} חסרה מאית (${M('0.01')} = ${M('0.010')}).`))}`;
    }
    return `<section class="ws-page dnp-page${sol ? ' wskey dnp-sol' : ''}">${head}<div class="dnp-bd">${body}</div><div class="dnp-ft"><span>צפיפות · רמה ${lv}${sol ? ' · פתרונות' : ''}</span><span class="br">mathinclass</span></div></section>`;
  }

  // ישר מספרים מדויק: n חלקים שווים. lab/box/pt/ptSol: {מספר שנתה: טקסט או [מונה, מכנה]}
  function numLine(n, { lab = {}, box = {}, pt = {}, ptSol = {}, w = 640, sol } = {}) {
    const x0 = 40, x1 = w - 40, y = 34, bv = Object.values(box), lv = Object.values(lab);
    const H = bv.some(Array.isArray) ? 100 : bv.length ? 80 : lv.some(Array.isArray) ? 84 : 74;
    const X = i => x0 + (x1 - x0) * i / n, ink = '#1d2430', red = '#c0262d';
    let s = `<line x1="${x0 - 22}" y1="${y}" x2="${x1 + 26}" y2="${y}" stroke="${ink}" stroke-width="2"/><polygon points="${x1 + 30},${y} ${x1 + 20},${y - 5} ${x1 + 20},${y + 5}" fill="${ink}"/>`;
    for (let i = 0; i <= n; i++) { const big = i === 0 || i === n || lab[i] != null; s += `<line x1="${X(i)}" y1="${y - (big ? 11 : 7)}" x2="${X(i)}" y2="${y + (big ? 11 : 7)}" stroke="${ink}" stroke-width="${big ? 2 : 1.4}"/>`; }
    const T = (x, yy, t, col, wt) => `<text x="${x}" y="${yy}" text-anchor="middle" font-size="15" fill="${col}" font-family="Heebo, Assistant, sans-serif" font-weight="${wt}">${t}</text>`;
    const txt = (i, t, col = ink, yy = y + 34, wt = 500) => Array.isArray(t)
      ? T(X(i), yy - 8, t[0], col, wt) + `<line x1="${X(i) - 9}" y1="${yy - 3}" x2="${X(i) + 9}" y2="${yy - 3}" stroke="${col}" stroke-width="1.4"/>` + T(X(i), yy + 13, t[1], col, wt)
      : T(X(i), yy, t, col, wt);
    for (const i in lab) s += txt(+i, lab[i]);
    for (const i in box) {
      const fr = Array.isArray(box[i]), bw = fr ? 40 : 62, bh = fr ? 42 : 26, by = y + 18;
      s += `<line x1="${X(i)}" y1="${y + 11}" x2="${X(i)}" y2="${by}" stroke="${ink}" stroke-width="1" stroke-dasharray="2 2"/><rect x="${X(i) - bw / 2}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="#fff" stroke="${ink}" stroke-width="1.3"/>`;
      if (sol) s += fr ? txt(+i, box[i], red, by + 22, 700) : T(X(i), by + 19, box[i], red, 700);
    }
    for (const i in pt) s += `<circle cx="${X(i)}" cy="${y}" r="5" fill="#1e8a8a"/>` + T(X(i), y - 16, pt[i], '#1e8a8a', 700);
    if (sol) for (const i in ptSol) s += `<circle cx="${X(i)}" cy="${y}" r="6" fill="none" stroke="${red}" stroke-width="2.4"/>` + T(X(i), y - 16, ptSol[i], red, 700);
    return `<svg class="dnp-nl" viewBox="0 0 ${w} ${H}" width="${(w * 0.245).toFixed(1)}mm" height="${(H * 0.245).toFixed(1)}mm">${s}</svg>`;
  }

  // מסמך שלם: לכל רמה – דף תלמיד, ואחר כך דפי הפתרונות
  function doc(levels, key) {
    const data = levels.map(gen);
    return { data, html: data.map(X => page(X.lv, false, X)).join('') + (key ? data.map(X => page(X.lv, true, X)).join('') : '') };
  }

  // ---------- כרטיס בדף ההדפסה (?print) ----------
  function form(el, outEl) {
    const $ = id => document.getElementById(id);
    el.innerHTML = `<div class="card pl-card noprint">
      <p class="muted small">דפים ברמות: ★ מבססים · ★★ מיישמים · ★★★ מאתגרים. רק קטעים "צמודים" (כמו ${M('0.39')} ו-${M('0.4')}, ${M(F(1, 3))} ו-${M(F(1, 2))}), ישר מספרים עם שנתות מדויקות ומשימות נימוק. בכל לחיצה – מספרים אחרים.</p>
      <div class="pl-form">
        <label>רמה <select id="dnpL" class="tinput"><option value="1">רמה 1 – מבססים</option><option value="2">רמה 2 – מיישמים</option><option value="3">רמה 3 – מאתגרים</option><option value="all" selected>כל שלוש הרמות (דף לכל רמה)</option></select></label>
        <label class="pl-chk"><input type="checkbox" id="dnpKey" checked> דף פתרונות למורה (לכל רמה)</label>
      </div>
      <div class="actions"><button type="button" id="dnpGo">🔍 יצירת הדפים</button><button type="button" class="secondary hidden" id="dnpPrint">🖨️ הדפסה</button></div>
      <div class="muted" id="dnpMsg"></div></div>`;
    $('dnpGo').onclick = () => (root.wsGate || (f => f()))(() => {
      const v = $('dnpL').value, lvs = v === 'all' ? [1, 2, 3] : [Number(v)], key = $('dnpKey').checked;
      const out = outEl || $('wsout');
      out.innerHTML = doc(lvs, key).html;
      out.dataset.what = 'צפיפות: ' + lvs.join(',');
      $('dnpPrint').classList.remove('hidden');
      $('dnpGo').textContent = '🔄 יצירה מחדש (מספרים חדשים)';
      $('dnpMsg').textContent = `הדפים מוכנים – ${lvs.length} ${lvs.length > 1 ? 'רמות' : 'רמה'}${key ? ' + פתרונות' : ''}. גללו למטה לתצוגה מקדימה, או לחצו "הדפסה".`;
      if (root.track) try { root.track('הדפסה: צפיפות', 'רמות ' + lvs.join(',')); } catch (e) { /* לא חובה */ }
      return true;
    });
    $('dnpPrint').onclick = () => window.print();
  }

  const DNP = { gen, page, doc, form, numLine, D, DZ, at };
  if (typeof module !== 'undefined' && module.exports) module.exports = DNP;
  root.DNP = DNP;
})(typeof window !== 'undefined' ? window : globalThis);
// הסקריפט נטען אחרי הסקריפט הראשי: אם כרטיס הצפיפות כבר פתוח בדף ההדפסה – ממלאים אותו עכשיו
if (typeof document !== 'undefined') {
  const el = document.getElementById('dnpForm');
  if (el && !document.getElementById('dnpGo')) window.DNP.form(el, document.getElementById('wsout'));
}
