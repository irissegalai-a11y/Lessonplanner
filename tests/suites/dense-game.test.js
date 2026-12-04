/* צפיפות – משחק "מתרגלים במשחק": בדיקה בלתי תלויה של כל משימה שנוצרת (node tests/suites/dense-game.test.js [--n=2000])
 * הבודק לא משתמש בפונקציות ההשוואה של המשחק: הוא קורא את המספרים כמחרוזות שמוצגות לתלמיד ומשווה אותם כמספרים עשרוניים מדויקים. */
'use strict';
const path = require('path');
const arg = process.argv.find(a => a.startsWith('--n='));
const NRUN = arg ? Number(arg.slice(4)) : 2000;
global.window = {};
require(path.join(__dirname, '../../dense/game.js'));
const D = global.window.DNG;
let bad = 0, cnt = 0;
const fail = (m, t) => { if (bad++ < 25) console.log('✘', m, JSON.stringify(t).slice(0, 300)); };
// השוואה מדויקת של שתי מחרוזות עשרוניות (בלי float)
function cmp(a, b) {
  const [aw, af = ''] = a.split('.'), [bw, bf = ''] = b.split('.');
  const L = Math.max(af.length, bf.length), A = BigInt(aw + af.padEnd(L, '0')), B = BigInt(bw + bf.padEnd(L, '0'));
  return A < B ? -1 : A > B ? 1 : 0;
}
const inside = (x, a, b) => cmp(a, x) < 0 && cmp(x, b) < 0;
const digits = s => (s.split('.')[1] || '').length;
const okStr = s => /^\d+(\.\d*[1-9])?$/.test(s); // בלי אפסים מיותרים בסוף, בלי מספר שלילי
for (const lv of [1, 2, 3]) for (const kind of D.KINDS[lv]) for (let i = 0; i < NRUN; i++) {
  const t = D.make(lv, kind); cnt++;
  if (t.A) {
    if (!okStr(t.A.s) || !okStr(t.B.s)) fail('מחרוזת קצה', t);
    if (cmp(t.A.s, t.B.s) >= 0) fail('A לא קטן מ-B', t);
    // קטע "צמוד": ההפרש = יחידה אחת בספרה האחרונה (p ספרות)
    const p = Math.max(digits(t.A.s), digits(t.B.s));
    if (p !== { 1: 1, 2: 2, 3: 2 }[lv]) fail('מספר ספרות לא לפי הרמה', t);
    const scale = s => BigInt(s.split('.')[0] + (s.split('.')[1] || '').padEnd(p, '0'));
    if (scale(t.B.s) - scale(t.A.s) !== 1n) fail('הקטע לא צמוד', t);
    if (lv === 3 && digits(t.B.s) >= digits(t.A.s)) fail('רמה 3 בלי מעבר (0.39 ו-0.4)', t);
  }
  if (kind === 'pick' || kind === 'grid') {
    const vals = t.opts.filter(o => !o.none).map(o => o.n.s);
    if (new Set(vals).size !== vals.length) fail('אפשרויות כפולות', t);
    for (let x = 0; x < vals.length; x++) for (let y = x + 1; y < vals.length; y++) if (cmp(vals[x], vals[y]) === 0) fail('שתי אפשרויות שוות בערכן', t);
    if (t.opts.filter(o => o.ok).length !== 1) fail('לא בדיוק תשובה נכונה אחת', t);
    if (t.opts.length < 3) fail('פחות מ-3 אפשרויות', t);
    vals.forEach(v => { if (!okStr(v)) fail('מחרוזת אפשרות', v); if (digits(v) > 4) fail('יותר מ-4 ספרות', v); });
  }
  if (kind === 'pick') {
    t.opts.forEach(o => {
      if (o.none) { if (o.ok) fail('"אין מספר" נכון', t); return; }
      if (!!o.ok !== inside(o.n.s, t.A.s, t.B.s)) fail('אפשרות לא תואמת (בפנים/בחוץ)', { o, A: t.A.s, B: t.B.s });
    });
    if (digits(t.ok.s) > 3) fail('תשובה עם יותר מ-3 ספרות', t);
  }
  if (kind === 'grid') {
    // c משבצות + n רצועות = c/100 + n/1000
    const exp = (t.c * 10 + t.n), s = '0.' + String(exp).padStart(3, '0').replace(/0+$/, '');
    const ok = t.opts.find(o => o.ok).n.s;
    if (cmp(ok, s) !== 0) fail('לוח מאה: תשובה שגויה', { ok, s, c: t.c, n: t.n });
    if (t.n < 1 || t.n > 9 || t.c < 1 || t.c > 98) fail('לוח מאה: נתונים', t);
  }
  if (kind === 'drag' || kind === 'zoom') {
    if (!inside(t.t.s, t.A.s, t.B.s)) fail('המספר לגרירה לא בתוך הקטע', t);
    if (digits(t.t.s) > 3) fail('יותר מ-3 ספרות', t);
    // המספר חייב לשבת על אחת מ-9 שנתות הביניים: (t − A) × 10^(p+1) שלם בין 1 ל-9
    const P = t.P, sc = s => BigInt(s.split('.')[0] + (s.split('.')[1] || '').padEnd(P, '0'));
    if ((s => (s.split('.')[1] || '').length)(t.t.s) > P) fail('לא על שנתה', t);
    const off = sc(t.t.s) - sc(t.A.s); if (off < 1n || off > 9n) fail('לא על שנתת ביניים', t);
    if (kind === 'zoom' && !(cmp(t.top.lo.s, t.A.s) <= 0 && cmp(t.B.s, t.top.hi.s) <= 0)) fail('הקטע לא בתוך הישר העליון', t);
  }
  if (kind === 'between') {
    if (!inside(t.m.s, t.A.s, t.B.s)) fail('המספר שכבר נמצא לא בקטע', t);
    // כל קלט מתקבל לפי התנאי – בודקים דוגמאות: כל אלפית/מאית בקטע מתקבלת, הקצוות וה"נמצא" לא
    const P = t.P, base = BigInt(t.A.s.split('.')[0] + (t.A.s.split('.')[1] || '').padEnd(P, '0')) * 10n;
    for (let h = 0n; h <= 100n; h++) {
      const v = base + h, str = (() => { const z = v.toString().padStart(P + 2, '0'); const w = z.slice(0, -(P + 1)), f = z.slice(-(P + 1)).replace(/0+$/, ''); return f ? `${Number(w)}.${f}` : String(Number(w)); })();
      const want = inside(str, t.A.s, t.B.s) && cmp(str, t.m.s) !== 0;
      const x = D.parse(str), got = !!x && D.between(x, t.A, t.B) && !D.same(x, t.m);
      if (want !== got) { fail('קלט חופשי לא נבדק נכון', { str, A: t.A.s, B: t.B.s }); break; }
    }
  }
}
// קלט: פסיק, נקודה בהתחלה, קלט לא חוקי
[['0,455', '0.455'], ['.5', '0.5'], ['3', '3'], ['0.4500', '0.45']].forEach(([i, o]) => { const x = D.parse(i); if (!x || cmp(x.s, o) !== 0) fail('parse ' + i, x); });
['abc', '', '1.2.3', '-0.4', '0.12345678'].forEach(i => { if (D.parse(i)) fail('parse אמור להיכשל: ' + i, D.parse(i)); });
// תוכנית: כל סוג מופיע לפני חזרה
const pl = D.plan(); const seen = []; for (let i = 0; i < 5; i++) seen.push(pl.next(2)); if (new Set(seen).size !== 5) fail('שקית הסוגים', seen);
console.log(`${bad ? '✘' : '✔'} משחק צפיפות: ${cnt} משימות נבדקו, ${bad} בעיות`);
process.exit(bad ? 1 : 0);
