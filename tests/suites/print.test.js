/* הדפסה: בכל כיתה, כל נושא לבד → דף תרגול נוצר, יש פתרונות, תרגילים משמאל לימין בתוך דף מימין לשמאל,
 * בלי שגיאות JS, ובמצב הדפסה הדף לא רחב מ-A4. בנוסף: PDF אמיתי של דף משולב – נספרים העמודים.
 * הרצה: node tests/suites/print.test.js [--grades=1,6]
 */
'use strict';
const H = require('../lib/harness');
const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v == null ? true : v]));
const GRADES = String(ARG.grades || '1,2,3,4,5,6').split(',').map(Number);
const TEACHER = { local: { 'math-role': 't', 'math-teacher-key': '3d9bf467' }, session: { 'math-noname': '1' } };

(async () => {
  const R = H.reporter('הדפסת דפי עבודה (כל הכיתות, כל נושא)');
  const srv = await H.serve(), b = await H.browser();
  for (const g of GRADES) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, width: 1280, storage: TEACHER });
    const p = await H.page(ctx);
    await p.goto(`${srv.url}/math6.html?grade=${g}&print`); await p.waitForTimeout(900);
    await p.evaluate(() => { window.print = () => {}; });
    const topics = await p.$$eval('.wstopics:not(.drtopics) input[type=checkbox]', xs => xs.map(x => x.value));
    R.ok(topics.length >= 3, `כיתה ${g}: רק ${topics.length} נושאים בבונה דפי העבודה`);
    let okN = 0;
    for (const t of topics) {
      const r = await p.evaluate(async t => {
        document.querySelectorAll('.wstopics:not(.drtopics) input[type=checkbox]').forEach(x => { if (x.checked !== (x.value === t)) { x.checked = x.value === t; x.dispatchEvent(new Event('change')); } });
        const key = document.getElementById('wkey'); if (key && !key.checked) key.checked = true;
        document.getElementById('wsout').innerHTML = ''; document.getElementById('wmsg') && (document.getElementById('wmsg').textContent = '');
        document.getElementById('wgo').click();
        await new Promise(r => setTimeout(r, 120));
        const out = document.getElementById('wsout'), pages = out.querySelectorAll('.ws-page');
        const msg = (document.getElementById('wmsg') || {}).textContent || '';
        // המרת יחידות עם שמות יחידה בעברית מסומנת במכוון direction:rtl – לא נחשבת תקלה
        const ltrBad = [...out.querySelectorAll('.m')].filter(m => !/direction:\s*rtl/.test(m.getAttribute('style') || '') && getComputedStyle(m).direction !== 'ltr').length;
        const items = out.querySelectorAll('.ws-page:not(.wskey) li, .ws-page:not(.wskey) .pp-it, .ws-page:not(.wskey) .ws-q').length;
        const txt = out.textContent;
        return { pages: pages.length, key: out.querySelectorAll('.wskey').length, msg, ltrBad, items, empty: txt.trim().length < 40, nan: /NaN|undefined|\[object/.test(txt), rtl: getComputedStyle(out).direction === 'rtl' };
      }, t);
      const W = `כיתה ${g} · ${t}`;
      if (r.msg && !r.pages) { R.note(`${W}: לא נוצר דף – "${r.msg.slice(0, 80)}"`); continue; }
      R.ok(r.pages > 0 && !r.empty, `${W}: לא נוצר דף עבודה`);
      R.ok(r.key > 0, `${W}: אין דף פתרונות`);
      R.ok(!r.nan, `${W}: בדף מופיע NaN / undefined`);
      R.ok(r.ltrBad === 0, `${W}: ${r.ltrBad} תרגילים לא משמאל לימין`);
      R.ok(r.rtl, `${W}: הדף לא מימין לשמאל`);
      okN++;
    }
    // מצב הדפסה: רוחב הדף לא חורג מ-A4 (210 מ"מ פחות שוליים ≈ 700px), ו-PDF אמיתי
    await p.evaluate(() => { const xs = [...document.querySelectorAll('.wstopics:not(.drtopics) input[type=checkbox]')]; xs.forEach((x, i) => { x.checked = i < 3; x.dispatchEvent(new Event('change')); }); document.getElementById('wgo').click(); });
    await p.waitForTimeout(300);
    await p.emulateMedia({ media: 'print' });
    await p.setViewportSize({ width: 703, height: 1000 }); // רוחב A4 פחות שוליים 12 מ"מ
    await p.waitForTimeout(200);
    const wide = await p.evaluate(() => [...document.querySelectorAll('#wsout .ws-page')].map(s => s.scrollWidth - s.clientWidth).filter(w => w > 2));
    R.ok(!wide.length, `כיתה ${g}: בהדפסה תוכן חורג מרוחב עמוד A4 (${wide.slice(0, 3).join(', ')}px)`);
    const pdf = await p.pdf({ format: 'A4', printBackground: true });
    const nPages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    R.ok(nPages >= 2, `כיתה ${g}: ה-PDF יצא עם ${nPages} עמודים בלבד`);
    R.note(`כיתה ${g}: ${okN} נושאים הודפסו בהצלחה; PDF של 3 נושאים = ${nPages} עמודים`);
    R.ok(p.errors.length === 0, `כיתה ${g}: שגיאות JS בהדפסה – ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
