/* פעולות בשברים עשרוניים (כיתה ו') – בדיקה בלתי תלויה של התוכן: node tests/suites/decops.test.js [--n=400]
 * הבודק לא משתמש בפונקציות החשבון של decops/core.js: הוא קורא את המחרוזות שמוצגות לתלמיד ומחשב בעצמו ב-BigInt.
 * נבדק לכל מיומנות ולכל רמה: התשובה, שלבי הפתרון (כל ביטוי שווה למה שכתוב), הפריסה במאונך (יישור, אפסים, העברות, פריטות),
 * הכפל (מכפלה בלי נקודה, ספירת ספרות, מודל שטח), האומדן (קרוב), הטעויות האופייניות (שונות מהתשובה ותקינות), והתאמה לרמה. */
'use strict';
const path = require('path');
const arg = process.argv.find(a => a.startsWith('--n='));
const NRUN = arg ? Number(arg.slice(4)) : 400;
global.window = {};
require(path.join(__dirname, '../../decops/core.js'));
const DOP = global.window.DOP;
let bad = 0, cnt = 0;
const fail = (m, P) => { if (bad++ < 40) console.log('✘', m, JSON.stringify(P && { skill: P.skill, lv: P.lv, fam: P.fam, a: P.a, b: P.b, c: P.c, ans: P.ans, x: P.x }).slice(0, 400)); };
// ---------- חשבון בלתי תלוי ----------
const okStr = s => /^\d+(\.\d*[1-9])?$/.test(s);
const big = s => { const [w, f = ''] = String(s).split('.'); return { n: BigInt(w + f), p: f.length }; };
const scale = (x, p) => x.n * 10n ** BigInt(p - x.p);
const out = (n, p) => { if (n < 0n) return '-'; let s = n.toString().padStart(p + 1, '0'); if (!p) return s; s = s.slice(0, -p) + '.' + s.slice(-p); return s.replace(/\.?0+$/, m => (m.startsWith('.') ? '' : '')).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); };
function calc(a, op, b) {
  const x = big(a), y = big(b);
  if (op === 'x') return out(x.n * y.n, x.p + y.p);
  const p = Math.max(x.p, y.p); return out(op === '+' ? scale(x, p) + scale(y, p) : scale(x, p) - scale(y, p), p);
}
// ביטוי פשוט משמאל לימין: "2.6 + 0.4 + 0.4", "6.2 - 2 + 0.1", "12 x 3"
function evalE(e) {
  const t = e.trim().split(/\s+/); let v = t[0];
  for (let i = 1; i < t.length; i += 2) { if (!/^[+\-x]$/.test(t[i])) return null; v = calc(v, t[i], t[i + 1]); }
  return v;
}
const val = s => Number(s);
const dp = s => (String(s).split('.')[1] || '').length;

// המרת שבר לעשרוני – בדיקה בלתי תלויה: הערך של המחרוזת (כולל מחזור) כשבר, מוכפל בהצלבה מול n/d
function keyFrac(k) { // "2.1(6)" → [מונה, מכנה] ב-BigInt
  const m = /^(\d+)(?:\.(\d*)(?:\((\d+)\))?)?$/.exec(k); if (!m) return null;
  const [, I, pre = '', rep = ''] = m;
  if (!rep) return [BigInt(I + pre), 10n ** BigInt(pre.length)];
  const A = BigInt(I + pre + rep) - BigInt(I + pre), B = 10n ** BigInt(pre.length) * (10n ** BigInt(rep.length) - 1n);
  return [A, B];
}
function checkConv(P) {
  const k = keyFrac(P.ans); if (!k) { fail('מחרוזת המרה לא קריאה ' + P.ans, P); return; }
  const N = BigInt(P.w * P.d + P.n), Dn = BigInt(P.d);
  if (k[0] * Dn !== N * k[1]) fail(`המרה שגויה: ${P.ans} ≠ ${P.w ? P.w + ' ' : ''}${P.n}/${P.d}`, P);
  const m = /\((\d+)\)$/.exec(P.ans);
  let d = P.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5;
  if (!!m === (d === 1)) fail('מסתיים/מחזורי לא לפי המכנה', P);
  if (m) { const rep = m[1]; for (let L = 1; L < rep.length; L++) if (rep.length % L === 0 && rep.slice(0, L).repeat(rep.length / L) === rep) fail('מחזור לא מינימלי', P);
    const pre = (P.ans.split('.')[1] || '').split('(')[0]; if (pre && pre.slice(-1) === rep.slice(-1)) fail('מחזור מתחיל מאוחר מדי', P); }
  if (P.kind === 'approx') { const v = Number(P.n) / P.d; if (Math.abs(Number(P.approx) - v) > 0.005 + 1e-12) fail('קירוב שגוי ' + P.approx, P); }
  if (P.kind === 'cmp') { const v = P.w + P.n / P.d; if ((v > Number(P.other)) !== (P.ansCmp === 'frac') || Math.abs(v - Number(P.other)) < 1e-12) fail('השוואה שגויה', P); }
  if (P.kind === 'cls' && (P.ansCls === 'מחזורי') !== !!m) fail('סיווג שגוי', P);
  (P.way || []).forEach(s => { if (s.e && s.v != null && evalE(s.e) !== s.v) fail('שלב הרחבה ' + s.e, P); });
  if (Math.abs(Number(P.est.v) - (P.w + P.n / P.d)) > 0.13) fail('עוגן אומדן רחוק', P);
  (P.mist || []).forEach(x => { if (x.v === P.ans || !x.why) fail('טעות אופיינית ' + x.v, P); const kk = keyFrac(x.v); if (kk && kk[0] * Dn === N * kk[1]) fail('טעות ששווה לתשובה ' + x.v, P); });
  if (P.lv === 1 && !/^(exp10|exp100)$/.test(P.fam)) fail('רמה 1: רק הרחבה', P);
  if (P.lv < 3 && m) fail('מחזורי לפני רמה 3 (קודם השיטה הכללית)', P);
}
for (const lv of [1, 2, 3]) { const fams = new Set(); for (let r = 0; r < NRUN; r++) { DOP.seed(r * 131 + lv); const P = DOP.make('conv', lv); cnt++; fams.add(P.fam); checkConv(P); } if (fams.size < 2) fail('המרה: מעט סוגים'); }
for (const sk of DOP.ORDER.filter(s => s !== 'conv')) for (const lv of [1, 2, 3]) {
  const fams = new Set();
  for (let r = 0; r < NRUN; r++) {
    DOP.seed(r * 7919 + lv * 31 + sk.length);
    const P = DOP.make(sk, lv); cnt++; fams.add(P.fam);
    const nums = [P.a, P.b, P.c].filter(x => x != null && x !== '?');
    if (!nums.every(okStr) || !okStr(P.ans)) { fail('מחרוזת לא תקינה', P); continue; }
    if (nums.concat([P.ans]).some(x => dp(x) > 3 && P.op !== 'x')) fail('יותר מ-3 ספרות אחרי הנקודה', P);
    // תשובה
    let exp;
    if (P.kind === 'missing') exp = P.op === '+' ? calc(P.tot, '-', P.a) : calc(P.a, '-', P.res);
    else exp = P.c != null ? calc(calc(P.a, P.op, P.b), P.op, P.c) : calc(P.a, P.op, P.b);
    if (exp !== P.ans) fail(`תשובה שגויה (צריך ${exp})`, P);
    if (val(P.ans) <= 0) fail('תשובה לא חיובית', P);
    // שלבי פתרון
    (P.way || []).forEach(s => {
      if (!s.e) return;
      const v = evalE(s.e);
      if (v == null) { fail('ביטוי לא קריא: ' + s.e, P); return; }
      if (s.v != null && v !== s.v) fail(`שלב "${s.e}" = ${v}, כתוב ${s.v}`, P);
      if (s.v == null && v !== P.ans) fail(`שלב "${s.e}" = ${v} ולא התשובה`, P);
    });
    const last = (P.way || [])[P.way.length - 1];
    if (!last) fail('אין שלבי פתרון', P);
    // אומדן
    if (P.est) {
      const ev = evalE(P.est.t.replace(/−/g, '-').replace(/×/g, 'x'));
      if (ev !== P.est.v) fail(`אומדן: ${P.est.t} ≠ ${P.est.v}`, P);
      const err = Math.abs(val(P.est.v) - val(P.ans));
      if (P.op === 'x' ? err > Math.max(1.2, val(P.ans) * 0.6) : err > 1.5) fail(`אומדן רחוק (${P.est.v})`, P);
    } else fail('אין אומדן', P);
    // טעויות אופייניות
    const seen = new Set();
    (P.mist || []).forEach(m => { if (!okStr(m.v) || m.v === P.ans || seen.has(m.v) || !m.why) fail('טעות אופיינית לא תקינה: ' + m.v, P); seen.add(m.v); });
    if (P.kind !== 'missing' && P.kind !== 'calc3' && (P.mist || []).length < 1) fail('אין טעויות אופייניות', P);
    // מאונך: בודקים את הפריסה בעצמנו
    if (P.lay) {
      const L = P.lay, Pp = Math.max(...nums.map(dp));
      if (L.P !== Pp) fail('מספר העמודות אחרי הנקודה', P);
      L.rows.forEach((rw, i) => {
        const s = rw.digits.slice(0, L.I).join('') + (L.P ? '.' + rw.digits.slice(L.I).join('') : '');
        if (calc(s.replace(/^\./, '0.'), '-', nums[i]) !== '0') fail('שורה לא תואמת למספר: ' + s, P);
        const padded = rw.pad.filter(Boolean).length; if (padded !== L.P - dp(nums[i])) fail('אפסים שהושלמו', P);
      });
      const rs = L.resRow.digits.map(d => d || '0'), rstr = rs.slice(0, L.I).join('') + (L.P ? '.' + rs.slice(L.I).join('') : '');
      if (calc(rstr, '-', P.ans) !== '0') fail('שורת התוצאה ' + rstr, P);
      if (P.op === '+') { // העברות: מחשבים עמודה אחרי עמודה
        let c = 0; for (let k = L.W - 1; k >= 0; k--) { const s = L.rows.reduce((t, rw) => t + Number(rw.digits[k] || 0), 0) + c; if (Number(rs[k]) !== s % 10) fail('ספרת תוצאה בעמודה ' + k, P); if (k > 0 && (L.carry[k] || 0) !== Math.floor(s / 10)) fail('העברה בעמודה ' + k, P); c = Math.floor(s / 10); }
        if (lv === 1 && !(L.nCarry >= 1 && L.nCarry <= 2)) fail('רמה 1: 1–2 העברות', P);
        if (lv === 1 && dp(P.a) !== dp(P.b)) fail('רמה 1: אותו מספר ספרות אחרי הנקודה', P);
        if (P.fam === 'diff' && dp(P.a) === dp(P.b)) fail('diff בלי השלמת אפס', P);
      } else { // פריטות: הספרות החדשות שוות לאותו מספר, וכל עמודה אפשרית
        let tot = 0n; L.newTop.forEach((d, k) => { tot += BigInt(d) * 10n ** BigInt(L.W - 1 - k); });
        const top = big(DOP.pad(P.a, L.P)).n; if (tot !== top) fail('הפריטה שינתה את המספר', P);
        L.newTop.forEach((d, k) => { const bb = Number(L.rows[1].digits[k] || 0); if (d < bb || d > 19) fail('עמודה לא אפשרית אחרי פריטה ' + k, P); if (d - bb !== Number(rs[k])) fail('ספרת תוצאה בחיסור ' + k, P); });
        if (lv === 1 && (dp(P.a) !== dp(P.b) || L.nBorrow < 1)) fail('רמה 1 בחיסור', P);
        if (P.fam === 'shortTop' && dp(P.a) >= dp(P.b)) fail('shortTop בלי השלמת אפס', P);
        if ((P.fam === 'zeros' || P.fam === 'wholeP3') && !L.across0) fail('פריטה מעבר לאפס חסרה', P);
      }
      if (P.hide && P.hide.digit !== String(L.rows[P.hide.row].digits[P.hide.col])) fail('ספרה חסרה', P);
    }
    // כפל
    if (P.op === 'x') {
      const ia = BigInt(P.a.replace('.', '')), ib = BigInt(P.b.replace('.', ''));
      if (P.int.prod !== (ia * ib).toString()) fail('מכפלה בלי נקודה', P);
      if (P.int.places !== dp(P.a) + dp(P.b)) fail('ספירת ספרות', P);
      if (calc(P.int.raw, '-', P.ans) !== '0') fail('raw ≠ ans', P);
      if (P.area) { const s = P.area.cells.reduce((t, c) => calc(t, '+', calc(c.r, 'x', c.c)), '0'); if (s !== P.ans) fail('מודל שטח לא מסתכם לתשובה', P); P.area.cells.forEach(c => { if (calc(c.r, 'x', c.c) !== c.v) fail('תא במודל השטח', P); }); }
      if (lv === 1 && !(Number.isInteger(val(P.a)) || Number.isInteger(val(P.b)))) fail('רמה 1: עשרוני × שלם', P);
      if (lv === 2 && (dp(P.a) > 1 || dp(P.b) > 1)) fail('רמה 2: עשיריות בלבד', P);
    }
    if (P.kind === 'word' && !(P.text && P.unit)) fail('בעיה מילולית בלי טקסט/יחידה', P);
  }
  if (fams.size < 2) fail(`${sk} רמה ${lv}: מעט מדי סוגים (${[...fams]})`);
}
// רשימות: בלי כפילויות, מדורג = לא יורד ברמה
for (const sk of DOP.ORDER) for (let r = 0; r < 40; r++) {
  const L = DOP.list(sk, 'mix', 12); const ks = L.map(P => `${P.a}|${P.b}|${P.c}|${P.n}/${P.d}|${P.w}|${P.kind}`);
  if (new Set(ks).size !== ks.length) fail('כפילות ברשימה', { skill: sk });
  if (L.some((P, i) => i && P.lv < L[i - 1].lv)) fail('מדורג לא עולה', { skill: sk });
  if (L.length !== 12) fail('רשימה קצרה', { skill: sk });
}
console.log(`${bad ? '✘' : '✔'} פעולות בעשרוניים: ${cnt} תרגילים נבדקו, ${bad} בעיות`);
process.exit(bad ? 1 : 0);
