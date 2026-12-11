/* בדיקת מאגר "אתגרי חשיבה": node think/tests/qa-bank.js
 * פותרים בלתי תלויים: לכל שאלה כמותית וצורנית הפותר מחשב בעצמו אילו מהאפשרויות מתאימות לחוק – וחייבת להיות בדיוק אחת,
 * והיא התשובה המסומנת. במילוליות – בדיקות מבנה (4 אפשרויות שונות, הסבר שמזכיר את התשובה, עברית בלי אותיות לטיניות).
 * יוצא עם קוד 1 אם יש כישלון. */
'use strict';
const T = require('../bank.js');
const { Q, SUBS, gl, sameShape, sameGlyph, SIDES } = T;
let fails = 0, checks = 0;
const bad = (q, msg) => { fails++; console.log(`✘ ${q.id}: ${msg}`); };
const ok = (cond, q, msg) => { checks++; if (!cond) bad(q, msg); };
const num = s => +String(s).replace(/[^\d.\-]/g, '');
const strip = s => String(s).replace(/<[^>]*>/g, '');

/* ---------- סדרות מספרים: כל משפחות החוקים הפשוטים שמתאימות חייבות לתת אותו המשך ---------- */
const eqA = a => a.every(x => Math.abs(x - a[0]) < 1e-9);
const diffs = a => a.slice(1).map((x, i) => x - a[i]);
const FAM = [
  ['הפרש קבוע', a => eqA(diffs(a)) ? a[a.length - 1] + diffs(a)[0] : null],
  ['מנה קבועה', a => a.every(x => x) && eqA(a.slice(1).map((x, i) => x / a[i])) ? a[a.length - 1] * a[1] / a[0] : null],
  ['הפרש שני קבוע', a => { const d = diffs(a); return a.length >= 4 && eqA(diffs(d)) ? a[a.length - 1] + d[d.length - 1] + diffs(d)[0] : null; }],
  ['הפרשים במנה קבועה', a => { const d = diffs(a); return a.length >= 4 && d.every(x => x) && eqA(d.slice(1).map((x, i) => x / d[i])) ? a[a.length - 1] + d[d.length - 1] * d[1] / d[0] : null; }],
  ['שני הפרשים לסירוגין', a => { const d = diffs(a); if (a.length < 5) return null; const e = d.filter((_, i) => !(i % 2)), o = d.filter((_, i) => i % 2); return eqA(e) && eqA(o) && e[0] !== o[0] ? a[a.length - 1] + d[d.length - 2] : null; }],
  ['שתי סדרות שלובות', a => { if (a.length < 6) return null; const e = a.filter((_, i) => !(i % 2)), o = a.filter((_, i) => i % 2), n = a.length % 2 ? o : e; return eqA(diffs(e)) && eqA(diffs(o)) ? n[n.length - 1] + diffs(n)[0] : null; }],
  ['כופל שגדל ב-1', a => { if (a.length < 4 || a.some(x => !x)) return null; const r = a.slice(1).map((x, i) => x / a[i]); return eqA(diffs(r)) && r.every(Number.isInteger) ? a[a.length - 1] * (r[r.length - 1] + diffs(r)[0]) : null; }],
  ['×k ועוד m', a => { if (a.length < 4) return null; const [x0, x1, x2] = a; if (x1 === x0) return null; const k = (x2 - x1) / (x1 - x0), m = x1 - k * x0; return Number.isInteger(k) && k !== 1 && a.slice(1).every((x, i) => x === k * a[i] + m) ? k * a[a.length - 1] + m : null; }]
];
function seqNext(a) { const got = FAM.map(([n, f]) => [n, f(a)]).filter(x => x[1] != null); return got; }
function seqAt(a, at) { let s = a.slice(); while (s.length < at) { const g = seqNext(s); if (!g.length || !g.every(x => x[1] === g[0][1])) return null; s.push(g[0][1]); } return s[at - 1]; }

/* ---------- מכונת מספרים: חוק ax+b שמתאים לכל הזוגות ---------- */
function lin(pairs) { const [[x0, y0], [x1, y1]] = pairs; const a = (y1 - y0) / (x1 - x0), b = y0 - a * x0; return pairs.every(([x, y]) => Math.abs(a * x + b - y) < 1e-9) ? { a, b } : null; }
/* ---------- שורות [א, ב, תוצאה]: כל החוקים הפשוטים שמתאימים חייבים להסכים ---------- */
const ROWF = [];
for (let k = -12; k <= 12; k++) { ROWF.push([`א+ב${k >= 0 ? '+' : ''}${k}`, (a, b) => a + b + k], [`א×ב${k >= 0 ? '+' : ''}${k}`, (a, b) => a * b + k], [`א−ב${k >= 0 ? '+' : ''}${k}`, (a, b) => a - b + k], [`ב−א${k >= 0 ? '+' : ''}${k}`, (a, b) => b - a + k]); }
for (let k = 2; k <= 5; k++) ROWF.push([`(א+ב)×${k}`, (a, b) => (a + b) * k], [`א×${k}+ב`, (a, b) => a * k + b], [`ב×${k}+א`, (a, b) => b * k + a]);

/* ---------- צורות: חוקים לכל תכונה ---------- */
const ROTS = ['ar', 'L', 'F'];
const attrs = g => { g = gl(g); return { s: g.s, f: g.f, n: g.n, r: ROTS.includes(g.s) ? g.r : 0, m: g.m ? 1 : 0 }; };
const AT = ['s', 'f', 'n', 'r', 'm'];
function fitsSeq(vals, key) {
  const L = vals.length;
  if (vals.every(v => v === vals[0])) return true;
  for (let p = 2; p <= Math.floor(L / 2); p++) if (vals.every((v, i) => i < p || v === vals[i - p])) return true;
  if (key === 'n' || key === 'r') { const md = key === 'r' ? (x => ((x % 360) + 360) % 360) : (x => x); const d = md(vals[1] - vals[0]); if (d && vals.every((v, i) => !i || md(v - vals[i - 1]) === d)) return true; }
  return false;
}
function seqValid(full) { const A = full.map(attrs); return AT.every(k => fitsSeq(A.map(a => a[k]), k)); }
function mxValid(M) {
  const A = M.map(r => r.map(attrs));
  return AT.every(k => {
    const v = A.map(r => r.map(a => a[k])), col = j => v.map(r => r[j]);
    const md = k === 'r' ? (x => ((x % 360) + 360) % 360) : (x => x);
    const allEq = a => a.every(x => x === a[0]), dist = a => new Set(a).size === a.length;
    const ar = a => { const d = md(a[1] - a[0]); return a.every((x, i) => !i || md(x - a[i - 1]) === d) ? d : null; };
    const key = a => [...a].sort().join();
    if (allEq(v.flat())) return true;
    if (v.every(allEq)) return true; // קבוע בשורה
    if ([0, 1, 2].every(j => allEq(col(j)))) return true; // קבוע בעמודה
    if (v.every(dist) && [0, 1, 2].every(j => dist(col(j))) && v.every(r => key(r) === key(v[0]))) return true; // ריבוע לטיני
    if ((k === 'n' || k === 'r')) { const d = v.map(ar); if (d.every(x => x != null && x === d[0])) return true; const c = [0, 1, 2].map(j => ar(col(j))); if (c.every(x => x != null && x === c[0])) return true; }
    return false;
  });
}
const chir = g => { g = gl(g); if (!['L', 'F', 'ar'].includes(g.s)) return 'x'; for (let r = 0; r < 360; r += 45) if (sameShape(g, { s: g.s, f: g.f, n: g.n, r, m: false })) return 'rot'; return 'mir'; };
const ODD_AT = { s: g => gl(g).s, f: g => gl(g).f, n: g => gl(g).n, curve: g => gl(g).s === 'c' ? 1 : 0, sides: g => gl(g).n * SIDES[gl(g).s], chir };
const mirrorV = rows => rows.map(r => r.split('').reverse().join(''));

/* ---------- הבדיקות ---------- */
const ids = new Set();
for (const q of Q) {
  ok(!ids.has(q.id), q, 'מזהה כפול'); ids.add(q.id);
  ok(SUBS[q.sub] && SUBS[q.sub].cat === q.cat, q, 'סוג שאלה לא מוכר');
  ok([1, 2, 3].includes(q.lv), q, 'רמה לא תקינה');
  ok(Array.isArray(q.opts) && q.opts.length === 4, q, 'לא 4 אפשרויות');
  ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 4, q, 'תשובה מחוץ לטווח');
  ok(q.ex && strip(q.ex).length > 40, q, 'אין הסבר מספיק');
  const txt = strip([q.q || '', q.q2 || '', q.ex, ...q.opts.filter(o => typeof o === 'string')].join(' '));
  ok(!/[a-zA-Z]{2,}/.test(txt.replace(/[a-z]:[a-z:0-9]*/g, '')) || q.cat === 's', q, 'אותיות לטיניות בטקסט');
  ok(!/undefined|NaN|null/.test(txt), q, 'טקסט פגום');
  // אפשרויות שונות זו מזו
  if (q.cat === 's' && !q.grid) { for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) ok(!sameGlyph(q.opts[i], q.opts[j]), q, `אפשרויות ${i + 1} ו-${j + 1} נראות זהות`); }
  else ok(new Set(q.opts.map(o => JSON.stringify(o))).size === 4, q, 'אפשרויות כפולות');

  if (q.cat === 'v') {
    const a = strip(q.opts[q.ans]), first = q.key || a.split(/[ :–]+/)[0];
    ok(strip(q.ex).includes(first), q, `ההסבר לא מזכיר את התשובה "${a}"`);
  }
  if (q.cat === 'q') {
    const c = q.chk; ok(!!c, q, 'אין בדיקה בלתי תלויה'); if (!c) continue;
    let want = null;
    if (c.seq && !c.at) { const g = seqNext(c.seq); ok(g.length > 0, q, 'אף חוק לא מתאים לסדרה'); ok(g.every(x => x[1] === g[0][1]), q, 'כמה חוקים נותנים המשכים שונים: ' + g.map(x => x.join('→')).join(', ')); want = g.length ? g[0][1] : null; }
    if (c.seq && c.at) want = seqAt(c.seq, c.at);
    if (c.pairs) { const L = lin(c.pairs); ok(!!L, q, 'אין חוק ax+b'); want = L ? L.a * c.x + L.b : null; }
    if (c.rows) { const fit = ROWF.filter(([, f]) => c.rows.every(([a, b, r]) => f(a, b) === r)); ok(fit.length > 0, q, 'אף חוק לא מתאים לשורות'); const v = [...new Set(fit.map(([, f]) => f(...c.last)))]; ok(v.length === 1, q, 'חוקים מתחרים: ' + fit.map(x => x[0]).join(', ')); want = v[0]; }
    if (c.f) want = c.f();
    if (want != null) {
      const vals = q.opts.map(num);
      ok(vals[q.ans] === want, q, `התשובה המסומנת ${vals[q.ans]} אבל הפותר מצא ${want}`);
      ok(vals.filter(v => v === want).length === 1, q, 'יותר מאפשרות אחת שווה לתשובה');
    }
    if (c.t && c.d && !Array.isArray(c.t)) { const r = q.opts.map(o => c.t(c.d, o)); ok(r.filter(Boolean).length === 1 && r[q.ans], q, 'לא בדיוק אפשרות נכונה אחת: ' + r); }
    if (Array.isArray(c.t)) { const r = c.t.map(f => f(c.d || c.sets)); ok(r.filter(Boolean).length === 1 && r[q.ans], q, 'לא בדיוק טענה נכונה אחת: ' + r); }
    if (c.order) { // סדר מלא מהיחסים "גבוה מ"
      const names = [...new Set(c.order.flat())], above = (x, y, seen = new Set()) => c.order.some(([a, b]) => a === x && (b === y || (!seen.has(b) && above(b, y, new Set([...seen, b])))));
      const mins = names.filter(n => names.every(m => m === n || above(m, n)));
      ok(mins.length === 1 && q.opts[q.ans] === mins[0], q, 'הנמוך ביותר לא נקבע ביחידות: ' + mins);
    }
    if (c.logic === 'subset') { // כל העולמות האפשריים: שחמט ⊆ מתמטיקה, רוני ∉ מתמטיקה; "בוודאות" = נכון בכל עולם
      const worlds = []; const P = ['רוני', 'א', 'ב'];
      for (let m = 0; m < 8; m++) for (let c2 = 0; c2 < 8; c2++) { const M = P.filter((_, i) => m >> i & 1), C = P.filter((_, i) => c2 >> i & 1); if (C.every(x => M.includes(x)) && !M.includes('רוני')) worlds.push({ M, C }); }
      const st = [w => !w.C.includes('רוני'), w => w.C.includes('רוני'), w => w.M.every(x => w.C.includes(x))];
      const must = st.map(f => worlds.every(f)); const cannot = !(worlds.every(st[1]) || worlds.every(st[0]));
      const r = [...must, cannot]; ok(r.filter(Boolean).length === 1 && r[q.ans], q, 'הסקה לוגית: ' + r);
    }
  }
  if (q.cat === 's') {
    let valid = null;
    if (q.seq && !q.seq.includes(null)) valid = q.opts.map(o => seqValid([...q.seq, o]));
    if (q.seq && q.seq.includes(null)) valid = q.opts.map(o => seqValid(q.seq.map(x => x === null ? o : x)));
    if (q.mx) valid = q.opts.map(o => mxValid(q.mx.map(r => r.map(x => x === null ? o : x))));
    if (q.src) valid = q.opts.map(o => sameShape(o, Object.assign(gl(q.src), { r: (((gl(q.src).r + q.turn) % 360) + 360) % 360 })) && gl(o).f === gl(q.src).f);
    if (q.grid) {
      const [r0, c0, h, w] = q.hole;
      valid = q.opts.map(o => { const g = q.grid.map((row, i) => row.split('').map((ch, j) => i >= r0 && i < r0 + h && j >= c0 && j < c0 + w ? o[i - r0][j - c0] : ch).join(''));
        const v = g.every((row, i) => row === mirrorV([row])[0]); const hz = g.every((row, i) => row === g[g.length - 1 - i]);
        return q.sym === 'v' ? v : v && hz; });
      ok(q.grid.every(r => r.length === q.grid[0].length), q, 'רשת לא מלבנית');
      const g0 = q.grid; ok(q.sym === 'v' ? g0.every(r => r === mirrorV([r])[0]) : g0.every((r, i) => r === mirrorV([r])[0] && r === g0[g0.length - 1 - i]), q, 'התבנית המקורית אינה סימטרית');
    }
    if (q.oddBy) {
      // לכל תכונה: אם שלוש שוות ואחת שונה – השונה מועמדת. חייבת להיות מועמדת אחת בדיוק
      const cand = new Set(), why = [];
      for (const [k, f] of Object.entries(ODD_AT)) { const v = q.opts.map(f); for (let i = 0; i < 4; i++) { const others = v.filter((_, j) => j !== i); if (others.every(x => x === others[0]) && v[i] !== others[0]) { cand.add(i); why.push(`${k}→${i + 1}`); } } }
      ok(cand.size === 1 && cand.has(q.ans), q, 'יוצא דופן לא יחיד: ' + why.join(', '));
      ok(why.some(w => w.startsWith(q.oddBy)), q, 'התכונה המוצהרת לא מבדילה');
    }
    ok(!!valid || !!q.oddBy, q, 'אין פותר לשאלה הצורנית');
    if (valid) ok(valid.filter(Boolean).length === 1 && valid[q.ans], q, 'לא בדיוק אפשרות מתאימה אחת: ' + valid.map(Number).join(''));
  }
}
// כיסוי: לפחות 10 שאלות בכל קטגוריה, וכל רמה מיוצגת בכל קטגוריה
for (const c of T.CATS) { const qs = Q.filter(q => q.cat === c.id); checks++; if (qs.length < 10) { fails++; console.log(`✘ ${c.name}: רק ${qs.length} שאלות`); } for (const lv of [1, 2, 3]) { checks++; if (qs.filter(q => q.lv === lv).length < 3) { fails++; console.log(`✘ ${c.name} רמה ${lv}: פחות מ-3 שאלות`); } } }
// כל תת-סוג שהמפרט דורש קיים
for (const s of ['ana', 'sent', 'rel', 'oddW', 'ser', 'rule', 'steps', 'data', 'seq', 'miss', 'oddS', 'rot', 'mx']) { checks++; if (!Q.some(q => q.sub === s || (s === 'ana' && q.sub === 'anaP'))) { fails++; console.log('✘ חסר סוג ' + s); } }
const by = c => [1, 2, 3].map(l => Q.filter(q => q.cat === c && q.lv === l).length).join('/');
console.log(`מאגר: ${Q.length} שאלות · מילולי ${by('v')} · כמותי ${by('q')} · צורני ${by('s')} (בסיסית/בינונית/מאתגרת)`);
console.log(`${fails ? '✘' : '✔'} ${checks} בדיקות, ${fails} כישלונות`);
process.exit(fails ? 1 : 0);
