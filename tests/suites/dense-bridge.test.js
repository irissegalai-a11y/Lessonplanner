/* צפיפות – משחק "בונים דרך בין המספרים": בדיקה בלתי תלויה של כל שלב שנוצר (node tests/suites/dense-bridge.test.js [--n=2000])
 * הבודק לא משתמש בפונקציות ההשוואה של המשחק: הוא קורא את המחרוזות שמוצגות לתלמיד ומשווה אותן כמספרים עשרוניים מדויקים (BigInt). */
'use strict';
const path = require('path');
const arg = process.argv.find(a => a.startsWith('--n='));
const NRUN = arg ? Number(arg.slice(4)) : 2000;
global.window = {};
require(path.join(__dirname, '../../dense/bridge.js'));
const D = global.window.DNB;
let bad = 0, cnt = 0;
const fail = (m, t) => { if (bad++ < 25) console.log('✘', m, JSON.stringify(t).slice(0, 300)); };
function cmp(a, b) {
  const [aw, af = ''] = a.split('.'), [bw, bf = ''] = b.split('.');
  const L = Math.max(af.length, bf.length), A = BigInt(aw + af.padEnd(L, '0')), B = BigInt(bw + bf.padEnd(L, '0'));
  return A < B ? -1 : A > B ? 1 : 0;
}
const inside = (x, a, b) => cmp(a, x) < 0 && cmp(x, b) < 0;
const dig = s => (s.split('.')[1] || '').length;
const okStr = s => /^\d+(\.\d*[1-9])?$/.test(s);
const padOk = s => /^\d+\.\d+$/.test(s) || okStr(s);
// מבנה הקצוות לכל שלב: [ספרות ב-A, ספרות ב-B, הפרש (באלפיות)]
const SHAPE = { meadow: [1, 1, 100], forest: [2, 2, 10], river: [2, 1, 10], mountain: [2, 0, 10], castle: [1, 2, 10] };
const milli = s => { const [w, f = ''] = s.split('.'); return Number(w) * 1000 + Number(f.padEnd(3, '0')); };
D.STAGES.forEach((S, i) => {
  for (let r = 0; r < NRUN; r++) {
    const st = D.stage(i); cnt++;
    const A = D.fmt(st.A), B = D.fmt(st.B), sh = SHAPE[S.id];
    if (!okStr(A) || !okStr(B)) fail('מחרוזת קצה', st);
    if (dig(A) !== sh[0] || dig(B) !== sh[1]) fail(`מבנה הקצוות לא לפי השלב ${S.id}`, [A, B]);
    if (milli(B) - milli(A) !== sh[2]) fail('הקטע לא צמוד', [A, B]);
    if (cmp(A, B) >= 0) fail('A לא קטן מ-B', [A, B]);
    if (st.tasks.map(t => t.kind).join() !== 'pick,drag,build') fail('סדר המשימות', st.tasks);
    // pick: בדיקת כל אפשרות לפי המחרוזת שמוצגת
    const pk = st.tasks[0], vals = pk.opts.map(o => o.s);
    if (pk.opts.length !== 4) fail('לא 4 אפשרויות', vals);
    vals.forEach(v => { if (!padOk(v) || dig(v) > 3) fail('אפשרות לא תקינה / יותר מ-3 ספרות', v); });
    for (let x = 0; x < vals.length; x++) for (let y = x + 1; y < vals.length; y++) if (cmp(vals[x], vals[y]) === 0) fail('שתי אפשרויות שוות בערכן', vals);
    const inn = pk.opts.filter(o => inside(o.s, A, B));
    if (inn.length !== 1 || !inn[0].ok) fail('לא בדיוק אפשרות אחת בתוך הקטע (והיא הנכונה)', [A, B, vals]);
    pk.opts.filter(o => !o.ok).forEach(o => {
      const c1 = cmp(o.s, A), c2 = cmp(o.s, B);
      const exp = c1 === 0 || c2 === 0 ? 'equal' : c1 < 0 ? ['low', 'place', 'long'] : ['high', 'digits'];
      if (Array.isArray(exp) ? !exp.includes(o.why) : o.why !== exp) fail('סוג הטעות לא מתאים למסיח', [A, B, o]);
    });
    // drag: היעד על שנתה בתוך הקטע, ושונה מהתשובה של pick
    const dr = st.tasks[1], ts = D.fmt(dr.t);
    if (!inside(ts, A, B)) fail('יעד הגרירה מחוץ לקטע', [A, B, ts]);
    if (milli(ts) !== milli(A) + dr.j * (milli(B) - milli(A)) / 10) fail('יעד הגרירה לא על שנתה', [A, B, ts, dr.j]);
    if (cmp(ts, pk.opts.find(o => o.ok).s) === 0) fail('גרירה = אותה תשובה כמו בבחירה', ts);
    // build: כל ההרכבות האפשריות (חלק שלם קבוע + עד 3 ספרות) – השופט של המשחק מול הבודק
    if (r < 20) {
      const used = [pk.ok, dr.t];
      for (let n = 0; n < 1000; n++) for (const L of [1, 2, 3]) {
        if (L < 3 && n >= 10 ** L) continue;
        const ds = String(n).padStart(L, '0').split('').concat(['', '', '']).slice(0, 3);
        const v = D.built(st.whole, ds), s = `${st.whole}.${ds.join('')}`;
        const exp = inside(s, A, B) ? (used.some(u => cmp(D.fmt(u), s) === 0) ? 'used' : 'ok') : 'no';
        const got = D.judge(st, v, used);
        if ((exp === 'no') !== (got !== 'ok' && got !== 'used') || (exp === 'used') !== (got === 'used')) fail('שופט ההרכבה לא מסכים עם הבודק', [A, B, s, got]);
      }
      const ex = D.fmt(D.example(st, used));
      if (!inside(ex, A, B) || used.some(u => cmp(D.fmt(u), ex) === 0)) fail('דוגמה לא תקינה', ex);
    }
  }
});
// הרכבה עם משבצת ריקה באמצע – לא מתקבלת
if (D.built(0, ['4', '', '5']) !== null || D.built(0, ['', '', '']) !== null) fail('הרכבה עם חור', '');
console.log(`בונים דרך: ${cnt} שלבים${bad ? ` · ${bad} שגיאות` : ' – הכול תקין'}`);
process.exit(bad ? 1 : 0);
