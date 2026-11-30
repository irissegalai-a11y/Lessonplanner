/* צפיפות – דפי הדפסה (print/dense.js, כיתה ו').
 * חלק א' (בלי דפדפן): לכל רמה N דפים אקראיים – כל טענה מתמטית שבדף נבדקת מחדש בשברים מדויקים (BigInt),
 *   מתוך המחרוזות שמודפסות, בלי להשתמש בחישובים של המחולל.
 * חלק ב' (דפדפן): דף ההדפסה של כיתה ו' – הכרטיס קיים, יוצרים 3 רמות + פתרונות שוב ושוב, ובמצב הדפסה אף משימה לא נחתכת;
 *   ב-PDF כל הגופנים מוטמעים כ-TrueType (לא Type 3, שנראה ריק אצל איריס).
 * הרצה: node tests/suites/dense.test.js [--n=300]
 */
'use strict';
const H = require('../lib/harness');
const DNP = require('../../print/dense.js');
const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v == null ? true : v]));
const N = Number(ARG.n || 300);
const TEACHER = { local: { 'math-role': 't', 'math-teacher-key': '3d9bf467' }, session: { 'math-noname': '1' } };

// ---- שברים מדויקים ----
const g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); const k = g(n, d) || 1n; return [n / k, d / k]; };
const dec = s => { s = String(s); if (!/^\d+(\.\d+)?$/.test(s)) throw new Error('לא מספר עשרוני: ' + s); const [w, f = ''] = s.split('.'); return Q(BigInt(w + f), 10n ** BigInt(f.length)); };
const num = x => Array.isArray(x) && typeof x[0] !== 'bigint' ? Q(x[0], x[1]) : Array.isArray(x) ? x : dec(x);
const cmp = (a, b) => { a = num(a); b = num(b); const l = a[0] * b[1], r = b[0] * a[1]; return l < r ? -1 : l > r ? 1 : 0; };
const btw = (lo, hi, x) => cmp(lo, x) < 0 && cmp(x, hi) < 0;
const eq = (a, b) => cmp(a, b) === 0;
const add = (a, b) => { a = num(a); b = num(b); return Q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); };
const sub = (a, b) => { b = num(b); return add(a, [-b[0], b[1]]); };
const mul = (a, k) => { a = num(a); return Q(a[0] * BigInt(k[0]), a[1] * BigInt(k[1])); };
const tick = (lo, hi, i, n) => add(lo, mul(sub(hi, lo), [i, n])); // שנתה i מתוך n
const decs = s => (String(s).split('.')[1] || '').length;

(async () => {
  const R = H.reporter('צפיפות – דפי הדפסה');
  let checks = 0;
  const ok = (c, m) => { checks++; R.ok(c, m); };
  for (let t = 0; t < N; t++) {
    // ---- רמה 1 ----
    let X = DNP.gen(1);
    const { g1, g3, fr } = X, at = DNP.at;
    ok(eq(sub(g1.hi, g1.lo), '0.01') && decs(g1.lo) === 2, `ר1: הקטע ${g1.lo}–${g1.hi} לא צמוד במאיות`);
    ok(eq(sub(g3.hi, g3.lo), '0.01') && !String(g3.hi).includes('.'), `ר1: הקטע ${g3.lo}–${g3.hi} לא מסתיים בשלם`);
    for (const i of X.b1) ok(eq(at(g1, i), tick(g1.lo, g1.hi, i, 10)), `ר1: תיבה ${i} = ${at(g1, i)} לא על השנתה`);
    ok(eq(at(g3, X.ptA), tick(g3.lo, g3.hi, X.ptA, 10)) && eq(at(g3, X.mk), tick(g3.lo, g3.hi, X.mk, 10)), 'ר1: נקודה A / הסימון לא על השנתה');
    for (const v of [at(g1, 1), at(g1, 5), at(g1, 99, 2)]) ok(btw(g1.lo, g1.hi, v), `ר1: ${v} לא בין ${g1.lo} ל-${g1.hi}`);
    const ex4 = at(g3, 55, 2); ok(btw(g3.lo, g3.hi, ex4) && decs(ex4) === 4, `ר1: ${ex4} לא מספר עם 4 ספרות בין ${g3.lo} ל-${g3.hi}`);
    ok(eq(DNP.D(g1.k * 10, 3), g1.lo) && decs(DNP.D(g1.k * 10, 3)) <= 3, 'ר1: הוספת אפס שגויה');
    ok(eq([fr.na, fr.L], [fr.a, fr.b]) && eq([fr.nc, fr.L], [fr.c, fr.d]) && fr.nc === fr.na + 1, `ר1: מכנה משותף שגוי ב-${fr.a}/${fr.b}, ${fr.c}/${fr.d}`);
    ok(btw([fr.a, fr.b], [fr.c, fr.d], [fr.na * 2 + 1, fr.L * 2]), 'ר1: השבר שנמצא לא בין השברים');
    ok(btw(g1.lo, g1.hi, X.tfX) && !btw(g1.lo, g1.hi, X.tfOut), 'ר1: נכון/לא נכון שגוי');
    // ---- רמה 2 ----
    X = DNP.gen(2);
    const { g: G, fd, ord, og } = X, F2 = X.fr;
    ok(eq(sub(G.hi, G.lo), '0.001') && decs(G.lo) === 3, `ר2: הקטע ${G.lo}–${G.hi} לא צמוד באלפיות`);
    for (const i of [...X.box, X.ptB]) ok(eq(at(G, i), tick(G.lo, G.hi, i, 10)), `ר2: ${at(G, i)} לא על השנתה`);
    ok(btw(G.lo, G.hi, at(G, 45, 2)), 'ר2: הדוגמה שאינה על שנתה לא בקטע');
    const n4 = F2.n * 4, s = F2.k * 4;
    for (let i = 1; i <= 3; i++) ok(eq([s + i, n4], tick([F2.k, F2.n], [F2.k + 1, F2.n], i, 4)), `ר2: ${s + i}/${n4} לא על השנתה`);
    ok(eq([s + 2, n4], mul(add([F2.k, F2.n], [F2.k + 1, F2.n]), [1, 2])), 'ר2: "בדיוק באמצע" שגוי');
    const fdv = Q(fd.fa, fd.fb), fdA = fd.fa * 100 / fd.fb;
    ok(Number.isInteger(fdA) && eq(DNP.D(fdA, 2), fdv), `ר2: ${fd.fa}/${fd.fb} כעשרוני שגוי`);
    for (const d of [DNP.D(fdA + 1, 2), DNP.D(fdA + 3, 2)]) ok(btw(fdv, DNP.D(fd.dd, 2), d), `ר2: ${d} לא בין ${fd.fa}/${fd.fb} ל-${DNP.D(fd.dd, 2)}`);
    for (let i = 1; i < ord.length; i++) ok(cmp(ord[i - 1], ord[i]) < 0, `ר2: הסידור ${ord.join(' < ')} שגוי`);
    ok(cmp(sub(og.hi, ord[3]), sub(og.hi, ord[2])) < 0, 'ר2: "קרוב יותר" שגוי');
    ok(!eq(ord[ord.length - 1], ord[3]) && cmp(ord[3], og.hi) < 0, 'ר2: המספר הארוך גדול מהקצה');
    // ---- רמה 3 ----
    X = DNP.gen(3);
    const { m1, m2, cond: c, df, cg } = X, F3 = X.fr;
    for (const m of [m1, m2]) ok(eq(at(m, 5), mul(add(m.lo, m.hi), [1, 2])), `ר3: האמצע של ${m.lo}–${m.hi} שגוי`);
    const L3 = F3.b * F3.d / Number(g(BigInt(F3.b), BigInt(F3.d)));
    ok(eq(mul(add([F3.a, F3.b], [F3.c, F3.d]), [1, 2]), [F3.a * L3 / F3.b * 2 + 1, L3 * 2]), 'ר3: השבר באמצע שגוי');
    // תנאי: חיפוש מלא ובלתי תלוי של כל השברים המתאימים
    const allNum = [], allDen = [];
    for (let d = 1; d <= 200; d++) if (btw([c.p1, c.q1], [c.p2, c.q2], [c.num, d])) allNum.push(d);
    for (let n = 1; n < c.den; n++) if (btw([c.p1, c.q1], [c.p2, c.q2], [n, c.den])) allDen.push(n);
    ok(allNum.length > 0 && JSON.stringify(allNum) === JSON.stringify(c.numSol.map(x => x[1])), `ר3: מונה ${c.num} – הפתרונות שגויים`);
    ok(allDen.length > 0 && JSON.stringify(allDen) === JSON.stringify(c.denSol.map(x => x[0])), `ר3: מכנה ${c.den} – הפתרונות שגויים`);
    ok(c.numSol.every(([, d]) => d <= 20) && c.den <= 12, 'ר3: מכנים גדולים מדי לכיתה ו\'');
    const dv = DNP.D(df.dv, 2), fv = Q(df.fn, df.fd), fdec = df.fn * 100 / df.fd;
    ok(Number.isInteger(fdec), `ר3: ${df.fn}/${df.fd} לא עשרוני סופי (אסור ברמה 3)`);
    ok(cmp(dv, fv) < 0, `ר3: ${dv} לא קטן מ-${df.fn}/${df.fd}`);
    for (const v of [DNP.D(df.dv + 1, 2), DNP.D(df.dv * 10 + 35, 3)]) ok(btw(dv, fv, v), `ר3: ${v} לא בין ${dv} ל-${df.fn}/${df.fd}`);
    ok(!btw(dv, fv, DNP.D(fdec + 1, 2)), 'ר3: "טעות נפוצה" היא בעצם תשובה נכונה');
    let cnt = 0; for (let k = 0n; k < 10000n; k++) { const v = Q(k, 1000n); if (btw(cg.lo, cg.hi, v)) cnt++; }
    ok(cnt === 9, `ר3: בין ${cg.lo} ל-${cg.hi} יש ${cnt} מספרים עם 3 ספרות (בדף כתוב 9)`);
    ok(cmp(sub(String(X.W), DNP.D(X.W * 1000 - 1, 3)), sub(String(X.W), DNP.D(X.W * 100 - 1, 2))) < 0, 'ר3: "קרוב יותר לשלם" שגוי');
    ok(btw('0.' + X.H, '0.' + X.H + '1', '0.' + X.H + '01'), 'ר3: הפתרון לטענת נועה שגוי');
    // תצוגה: אין NaN/undefined
    for (const lv of [1, 2, 3]) { const Y = DNP.gen(lv); for (const sol of [false, true]) { const h = DNP.page(lv, sol, Y); ok(!/NaN|undefined|Infinity/.test(h), `ר${lv}: NaN/undefined בדף`); } }
  }
  R.note(`${N} סבבים × 3 רמות – ${checks} בדיקות מתמטיות`);

  // ---- חלק ב': דף ההדפסה בדפדפן ----
  const srv = await H.serve(), b = await H.browser();
  const ctx = await H.context(b, { config: H.EMPTY_CFG, width: 1280, storage: TEACHER });
  const p = await H.page(ctx);
  await p.goto(`${srv.url}/math6.html?grade=6&print#dn`); await p.waitForTimeout(900);
  await p.evaluate(() => { window.print = () => {}; });
  ok(await p.$('#dnpcard:not([hidden]) #dnpGo') != null, 'כיתה ו\': כרטיס הצפיפות לא נפתח מ-#dn');
  await p.emulateMedia({ media: 'print' });
  await p.setViewportSize({ width: 703, height: 1000 });
  let worst = 0, pages = 0;
  for (let t = 0; t < 40; t++) {
    const r = await p.evaluate(async () => {
      document.querySelectorAll('.dnpLv').forEach(x => { x.checked = true; }); document.getElementById('dnpKey').checked = true;
      document.getElementById('dnpGo').click(); await document.fonts.ready;
      const ps = [...document.querySelectorAll('#wsout .dnp-page')];
      return { n: ps.length, over: Math.max(...ps.map(s => { const bd = s.querySelector('.dnp-bd'); return bd.scrollHeight - bd.clientHeight; })), wide: Math.max(...ps.map(s => s.scrollWidth - s.clientWidth)) };
    });
    pages += r.n; worst = Math.max(worst, r.over);
    ok(r.n === 12, `נוצרו ${r.n} עמודים במקום 12 (3 רמות × 2 עמודים + אותו דבר בפתרונות)`);
    ok(r.over <= 0, `סבב ${t}: משימה נחתכת בתחתית העמוד (${r.over}px)`);
    ok(r.wide <= 2, `סבב ${t}: תוכן חורג מרוחב העמוד (${r.wide}px)`);
  }
  // בחירת רמה: רק רמה 2 → 2 עמודי תלמיד + 2 פתרונות; בלי רמה – הודעה ואין דפים חדשים
  const one = await p.evaluate(async () => { document.querySelectorAll('.dnpLv').forEach(x => { x.checked = x.value === '2'; }); document.getElementById('dnpGo').click(); await document.fonts.ready;
    const ps = [...document.querySelectorAll('#wsout .dnp-page')]; return { n: ps.length, lv: ps.every(s => /רמה 2/.test(s.querySelector('.dnp-lv').textContent)) }; });
  ok(one.n === 4 && one.lv, `בחירת רמה 2 בלבד: ${one.n} עמודים / רמה ${one.lv ? 'נכונה' : 'שגויה'}`);
  const none = await p.evaluate(() => { document.querySelectorAll('.dnpLv').forEach(x => { x.checked = false; }); document.getElementById('dnpGo').click(); return document.getElementById('dnpMsg').textContent; });
  ok(/לפחות רמה אחת/.test(none), 'בלי רמה מסומנת – אין הודעה');
  await p.evaluate(async () => { document.querySelectorAll('.dnpLv').forEach(x => { x.checked = true; }); document.getElementById('dnpGo').click(); await document.fonts.ready; });
  const pdf = await p.pdf({ format: 'A4', printBackground: true });
  const txt = pdf.toString('latin1');
  const nPages = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok(nPages === 12, `ה-PDF יצא עם ${nPages} עמודים (צריך 12)`);
  ok(!/\/Subtype\s*\/Type3/.test(txt), 'ב-PDF יש גופן Type 3 (עלול להיראות ריק)');
  ok(p.errors.length === 0, `שגיאות JS: ${p.errors.slice(0, 2).join(' | ')}`);
  R.note(`דפדפן: 40 סבבים, ${pages} עמודים, הגלישה הכי גרועה ${worst}px; PDF = ${nPages} עמודים`);
  // כיתה ה' – אין כרטיס צפיפות
  await p.goto(`${srv.url}/math6.html?grade=5&print`); await p.waitForTimeout(700);
  ok(await p.$('#dnpcard') == null, 'כיתה ה\': כרטיס הצפיפות מופיע (צריך רק בו\')');
  await ctx.close(); await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
