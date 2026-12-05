/* מנוף הספרות – חיבור במאונך במספרים שלמים, כיתות ב'–ה' (node tests/suites/lever-grades.test.js [--quick])
 * 1. מנוע: לכל כיתה ושלב – הסכום מחושב מחדש בנפרד (BigInt), מספר הספרות, תקרת הסכום, מספר ההעברות לפי השלב, מסיחים שונים מהתשובה, בלי טקסט פגום.
 * 2. ממשק: בכיתות ב'–ה' יש כרטיס משחק + כלי המחשה, המשחק משוחק עד הסוף (מחשב וטלפון), הכלי מציג צעד-צעד ופותר; בכיתות א' ו-ו' אין כרטיס מספרים שלמים. */
'use strict';
const H = require('../lib/harness.js');
const DOP = require('../../decops/core.js');
const quick = process.argv.includes('--quick');
const R = H.reporter('מנוף הספרות – מספרים שלמים בכיתות ב\'–ה\'');
const ST = { local: { 'math-role': 's', 'dop-still': '1' }, session: { 'math-noname': '1' } };

// ---- 1. מנוע ----
for (const key of Object.keys(DOP.WSTAGES)) DOP.WSTAGES[key].forEach((st, i) => {
  for (let n = 0; n < (quick ? 150 : 600); n++) {
    const P = DOP.makeW(key, 0, i), nums = [P.a, P.b, P.c].filter(x => x != null);
    const tag = `כיתה ${key} שלב ${i + 1}`;
    if (nums.length !== st.d.length) R.fail(`${tag}: מספר מחוברים`);
    const sum = nums.reduce((x, y) => x + BigInt(y), 0n);
    if (String(sum) !== P.ans) R.fail(`${tag}: סכום שגוי ${nums.join('+')}=${P.ans}`);
    if (sum > BigInt(st.max)) R.fail(`${tag}: מעל התקרה ${P.ans}`);
    nums.forEach((x, j) => { if (x.length !== st.d[j]) R.fail(`${tag}: ${x} לא ${st.d[j]} ספרות`); if (/^0/.test(x)) R.fail(`${tag}: אפס מוביל`); });
    let c = 0, carry = 0; const A = nums.map(x => x.split('').reverse().map(Number)), W = Math.max(...A.map(a => a.length));
    for (let k = 0; k < W; k++) { const t = A.reduce((s, a) => s + (a[k] || 0), 0) + carry; carry = Math.floor(t / 10); if (carry) c++; }
    if (st.carry === 'none' && c) R.fail(`${tag}: יש העברה`);
    if (st.carry === 'some' && c < 1) R.fail(`${tag}: אין העברה`);
    if (st.carry === 'many' && c < 2) R.fail(`${tag}: פחות משתי העברות`);
    (P.mist || []).forEach(m => { if (m.v === P.ans) R.fail(`${tag}: מסיח ששווה לתשובה`); });
    if (!P.way.length || /undefined|NaN/.test(JSON.stringify(P.way) + (P.text || ''))) R.fail(`${tag}: טקסט פגום`);
    if (st.word && !P.text) R.fail(`${tag}: אין סיפור`);
    if (Math.abs(Number(P.est.v) - Number(P.ans)) > Number(P.ans) * 0.12 + 20) R.fail(`${tag}: אומדן רחוק ${P.est.v} מול ${P.ans}`);
  }
});
R.note(`מנוע: ${Object.keys(DOP.WSTAGES).length} כיתות נבדקו`);

async function autoplay(p) {
  await p.evaluate(() => lvGameOpen(''));
  let last = '', stuck = 0;
  for (let it = 0; it < 1500; it++) {
    const st = await p.evaluate(() => {
      const dg = document.getElementById('dg'); if (!dg) return 'gone';
      const clk = s => { const e = dg.querySelector(s); if (e && !e.disabled) { e.click(); return true; } return false; };
      if (dg.querySelector('#dogAgain')) return 'final';
      if (clk('#dogStart') || clk('#dogNext') || clk('#dogNs')) return 'nav';
      const opt = [...dg.querySelectorAll('.dog-opt')].find(o => !o.disabled && !o.classList.contains('ok') && !o.classList.contains('bad'));
      if (opt) { opt.click(); return 'opt'; }
      if (clk('#dogTog')) return 'tog';
      const keys = [...dg.querySelectorAll('.dpad:not(.dec) [data-d]')];
      if (keys.length) { keys[(dg._k = (dg._k || 0) + 1) % keys.length].click(); return 'key'; }
      return 'idle';
    });
    if (st === 'final') return true;
    if (st === 'gone') return false;
    const t = await p.evaluate(() => (document.querySelector('.dog-bub') || {}).textContent || '');
    stuck = t === last && st === 'idle' ? stuck + 1 : 0; last = t;
    if (stuck > 25) { R.fail(`המשחק נתקע: ${t.slice(0, 120)}`); return false; }
    await p.waitForTimeout(st === 'nav' ? 60 : 25);
  }
  R.fail('המשחק לא הגיע לסיום'); return false;
}

(async () => {
  const srv = await H.serve(), b = await H.browser();
  const cases = [[2, ''], [3, '&sem=1'], [3, '&sem=2'], [4, ''], [5, '']].slice(quick ? 1 : 0, quick ? 3 : 5);
  for (const W of quick ? [1280] : [1280, 390]) for (const [g, q] of cases) {
    const ctx = await H.context(b, { width: W, height: W > 500 ? 900 : 844, mobile: W < 500, touch: W < 500, storage: ST });
    const p = await H.page(ctx), tag = `כיתה ${g}${q} (${W}px)`;
    await p.goto(`${srv.url}/math6.html?grade=${g}${q}&old`); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { try { homeTab = 'games'; home(); } catch (e) { /* */ } return { card: !!document.getElementById('lvGameG'), tool: TOOL_CARDS.some(c => c.id === 'lvToolGo' && c.on), word: document.body.textContent.includes('מנוף הספרות') }; });
    R.ok(r.card, `${tag}: אין כרטיס משחק בלשונית המשחקים`);
    R.ok(r.tool, `${tag}: אין כלי המחשה`);
    R.ok(await autoplay(p), `${tag}: המשחק לא הסתיים`);
    // כלי ההמחשה
    await p.evaluate(() => lvToolOpen(String(DOP.wkey(GRADE, g3big() ? 2 : 1))));
    await p.fill('#lvA', '4738'); await p.fill('#lvB', '965'); await p.click('#lvShow'); await p.waitForTimeout(200);
    let steps = 0;
    for (let i = 0; i < 30 && !(await p.$eval('#lvNext', e => e.disabled)); i++) { await p.click('#lvNext'); await p.waitForTimeout(40); steps++; }
    R.ok(steps >= 4, `${tag}: הכלי הציג רק ${steps} צעדים`);
    const say = await p.$eval('#lvSay', e => e.textContent);
    R.ok(/5,?703/.test(say), `${tag}: הצעד האחרון לא מציג את התשובה 5703: ${say.slice(0, 80)}`);
    // חיסור במאונך (מכרה הפריטה) – פריטה מוצגת
    await p.click('input[name=lvop][value="-"]'); await p.fill('#lvA', '305'); await p.fill('#lvB', '128'); await p.click('#lvShow'); await p.click('#lvAll'); await p.waitForTimeout(300);
    const sub = await p.evaluate(() => ({ say: document.getElementById('lvSay').textContent, chg: document.querySelectorAll('.lvt .c.chg i').length, d: [...document.querySelectorAll('.lvt .c.chg')].map(c => c.textContent) }));
    R.ok(/177/.test(sub.say) && sub.chg >= 1, `${tag}: חיסור 305 − 128 – פריטה לא מוצגת או תשובה שגויה (${sub.say.slice(0, 60)} | ${sub.d})`);
    await p.click('input[name=lvop][value="+"]'); await p.fill('#lvA', '4738'); await p.fill('#lvB', '965'); await p.click('#lvShow'); await p.click('#lvAll'); await p.waitForTimeout(200);
    await p.click('#lvPrev'); await p.waitForTimeout(100);
    await p.click('#lvSolve'); await p.waitForTimeout(100);
    R.ok(!!(await p.$('#lvPad .dpad')), `${tag}: אין מקלדת בפתרון הכיתתי`);
    R.ok(!!(await p.$('.dog-boardw.sq')), `${tag}: אין דף משבצות`);
    if (g === 2 || g === 3) { await p.evaluate(() => topicHome('addsub')); R.ok(!!(await p.$('#tpLvGame')), `${tag}: אין כפתור משחק בדף הנושא`); }
    R.ok(!p.errors.length, `${tag}: שגיאות בדף: ${p.errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  for (const g of [1, 6]) {
    const ctx = await H.context(b, { width: 1280, height: 900, storage: ST }), p = await H.page(ctx);
    await p.goto(`${srv.url}/math6.html?grade=${g}&old`); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { try { homeTab = 'games'; home(); } catch (e) { /* */ } return { card: !!document.getElementById('lvGameG'), on: LV_ON }; });
    R.ok(!r.card && !r.on, `כיתה ${g}: לא אמור להיות מנוף ספרות של שלמים`);
    await ctx.close();
  }
  await b.close(); srv.close(); const res = R.done(); process.exit(res.fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
