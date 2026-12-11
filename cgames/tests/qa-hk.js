/* בדיקת "שמונה לילות של חשיבה": חישוב בלתי תלוי של כל תשובה מתוך meta (לא דרך המחולל).
   הרצה: node cgames/tests/qa-hk.js [מספר פריטים לכל לילה ורמה, ברירת מחדל 500] */
require('../hk-content.js');
const HK = globalThis.CG.HK, N = Number(process.argv[2]) || 500;
// שברים מדויקים ב-BigInt
const g = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); const k = g(n, d) || 1n; return [n / k, d / k]; };
const add = (x, y) => Q(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), sub = (x, y) => add(x, [-y[0], y[1]]), mul = (x, y) => Q(x[0] * y[0], x[1] * y[1]), div = (x, y) => Q(x[0] * y[1], x[1] * y[0]);
const eq = (x, y) => x[0] === y[0] && x[1] === y[1], cmp = (x, y) => x[0] * y[1] - y[0] * x[1];
const dec = s => { s = String(s); const [i, f = ''] = s.split('.'); return Q(BigInt(i + f), 10n ** BigInt(f.length)); };
const sumTo = n => { let s = 0; for (let i = 1; i <= n; i++) s += i; return s; };
let bad = 0, total = 0; const errs = [], seenAns = {};
function expect(m) {
  switch (m.k) {
    case 'oil': { const tot = Q(m.w * m.b + m.a, m.b), per = Q(m.c, m.d), q = div(tot, per), k = q[0] / q[1], rest = sub(tot, mul([k, 1n], per)); return { k: Number(k), rest }; }
    case 'cnd1': return sumTo(m.n);
    case 'cnd2box': { let c = 0; for (let i = 1; i <= 8; i++) c += i + 1; return m.B - c; }
    case 'cnd2back': { let c = 0, i = 0; while (c < m.T) { i++; c += i + 1; } return c === m.T ? i : NaN; }
    case 'cnd3': { let c = 0; for (let i = 1; i <= m.n; i++) c += i + 1; return c; }
    case 'don1': return mul(dec(m.p), Q(m.n));
    case 'don2': return sub(Q(m.bill), add(mul(dec(m.p), Q(m.n)), mul(dec(m.q), Q(m.m))));
    case 'don3': { const all = Q(m.N), jam = mul(all, Q(m.a, m.b)), rest = sub(all, jam), choc = mul(rest, Q(m.c, m.d)); [jam, rest, choc].forEach(x => { if (x[1] !== 1n) throw new Error('לא שלם'); }); return sub(rest, choc); }
    case 'hgt1': return m.hs.map((h, i) => [dec(h), 'אבגד'[i]]).sort((x, y) => Number(cmp(y[0], x[0]))).map(x => x[1]).join('');
    case 'hgt2': return 'open';
    case 'hgt3': { const u = 10n ** BigInt(m.kk), A = mul(dec(m.a), Q(u)), B = mul(dec(m.b), Q(u)); return Number(B[0] - A[0] - 1n); }
    case 'pr1': return `${m.n + 2},${3 * m.n},${2 * m.n}`;
    case 'pr2': { for (let n = 3; n < 50; n++) if ({ E: 3 * n, V: 2 * n, F: n + 2 }[m.t] === m.gv) return String(n); return 'none'; }
    case 'pr3': { for (let n = 3; n < 100; n++) if ({ E: 3 * n, V: 2 * n, F: n + 2, S: 6 * n + 2 }[m.t] === m.gv) return `yes:${n}`; return 'no'; }
    case 'est': return 'est';
    case 'dr1': { const V = { 'נ': 50, 'ג': 3, 'ה': 5, 'פ': 80 }, L = Object.keys(V), sols = []; for (const a of L) for (const b of L) for (const c of L) if (V[a] + V[b] + V[c] === m.s) sols.push([a, b, c].sort().join('')); return [...new Set(sols)]; }
    case 'dr2': { let x = m.P; for (const l of m.seq) { if (l === 'ה') { if (x % 2) return NaN; x /= 2; } else if (l === 'פ') x++; else if (l === 'ג') x = 0; } return x; }
    case 'dr3': { const sols = []; for (let P = 1; P <= 400; P++) { let x = P, ok = true; for (const l of m.seq) { if (l === 'ה') { if (x % 2) { ok = false; break; } x /= 2; } else if (l === 'פ') x++; } if (ok && x === m.F) sols.push(P); } return sols; }
    case 'fin1': return Q(sumTo(m.n), m.d);
    case 'fin2': { const need = mul(Q(44), Q(m.c, m.d)), q = div(need, Q(m.a, m.b)); return Number((q[0] + q[1] - 1n) / q[1]); }
    case 'fin3': { const have = Q(m.J * m.d); let k = 0, c = 0; for (;;) { const nc = c + (k + 1) + 1; if (nc > m.J * m.d) break; c = nc; k++; } return k; }
  }
  throw new Error('סוג לא מוכר ' + m.k);
}
for (const night of HK.NIGHTS) for (const lv of [1, 2, 3]) {
  const keys = new Set();
  for (let i = 0; i < N; i++) {
    total++; let it;
    try { it = HK.item(night.id, lv, 1000 * night.id + 100000 * lv + i + 1); } catch (e) { bad++; errs.push(`${night.id}/${lv}: חריגה ${e.message}`); continue; }
    const html = [it.q, it.ans, it.hint, it.story, it.est || '', ...it.ways.flatMap(w => [w.t, ...w.s])].join(' ');
    const fail = m => { bad++; if (errs.length < 40) errs.push(`${night.id}/${lv} #${i}: ${m} | ${it.q.replace(/<[^>]+>/g, '')} → ${it.val}`); };
    if (/undefined|NaN|Infinity|null|\[object/.test(html)) fail('טקסט פגום');
    if (/%/.test(it.q + it.ans)) fail('אחוזים');
    if (!it.ways || it.ways.length < 2) fail('פחות משתי דרכים');
    keys.add(it.q);
    let e; try { e = expect(it.meta); } catch (err) { fail('בודק: ' + err.message); continue; }
    const m = it.meta;
    if (m.k === 'oil') { const [k, r] = it.val.split('|'); if (Number(k) !== e.k) fail(`לילות ${k} ≠ ${e.k}`); if (r) { const [a, b] = r.split('/'); if (!eq(Q(a, b), e.rest) || e.rest[0] === 0n) fail('שארית'); } else if (e.rest[0] !== 0n) fail('חסרה שארית'); if (e.k < 2) fail('מעט לילות'); }
    else if (['don1', 'don2', 'fin1'].includes(m.k) || m.k === 'don3') { const v = it.val.includes('/') ? Q(...it.val.split('/')) : dec(it.val); if (!eq(v, e)) fail(`ערך ${it.val}`); if (m.k === 'don2' && cmp(e, Q(0)) <= 0n) fail('עודף שלילי'); }
    else if (m.k === 'dr1') { if (e.length !== 1 || e[0] !== it.val) fail(`פתרונות ${e}`); }
    else if (m.k === 'dr3') { if (e.length !== 1 || String(e[0]) !== it.val) fail(`פתרונות ${e}`); }
    else if (m.k === 'est') { const v = Number(it.val); if (!(Math.abs(v - m.exact) < 1e-9)) fail('אומדן'); }
    else if (m.k === 'hgt2') { if (!(m.a < m.b)) fail('סדר'); }
    else if (String(e) !== String(it.val)) fail(`ציפינו ${e}`);
    if (m.k === 'hgt1' && new Set(m.hs.map(String)).size !== 4) fail('גבהים כפולים');
  }
  console.log(`לילה ${night.id} (${night.name}) רמה ${lv}: ${keys.size} שאלות שונות מתוך ${N}`);
}
console.log(errs.join('\n'));
console.log(`${total} פריטים, ${bad} שגיאות`);
process.exit(bad ? 1 : 0);
