/* כרטיסי יציאה ומבדקי הצלחה – כל נושא באתר חייב להופיע בשניהם (30.11, איריס: "תמיד צריכים להתעדכן בנושאים החדשים").
 * לכל כיתה: כל נושא בקטגוריות (allCatTopics – אותו מקור כמו מסך הנושאים) מופיע בכפתורי כרטיס היציאה ובתחומי מבדקי ההצלחה (מורה),
 * כרטיס היציאה נבנה (3 שאלות, רמות 1–3), ומבדק "לפי נושא" מייצר דף ודף תשובות בלי NaN/undefined.
 * node tests/suites/exit-succ.test.js */
'use strict';
const H = require('../lib/harness');
const TEACHER = { local: { 'math-role': 't', 'math-teacher-key': '3d9bf467' }, session: { 'math-noname': '1' } };
(async () => {
  const R = H.reporter('כרטיסי יציאה ומבדקי הצלחה – כל הנושאים');
  const s = await H.serve(), b = await H.browser();
  for (const role of ['student', 'teacher']) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, storage: role === 'teacher' ? TEACHER : H.STUDENT });
    const p = await H.page(ctx);
    for (let g = 1; g <= 6; g++) {
      await p.goto(s.url + `/math6.html?grade=${g}&exit`); await p.waitForTimeout(400);
      const r = await p.evaluate(() => {
        const ids = checkTopics().map(t => t.id);
        if (GRADE === 6 && !(ids.includes('divFF') && ids.includes('divMx'))) ids.push('חסר: חילוק שבר בשבר / מעורבים');
        const btn = new Set([...document.querySelectorAll('[data-ext]')].map(x => x.dataset.ext));
        const missExit = ids.filter(id => id === 'seq' ? !['seqI', 'seqF', 'seqD'].some(x => btn.has(x)) : !btn.has(id));
        const bad = [];
        exitIds().forEach(id => { for (let k = 0; k < 6; k++) { try { exitStart(id); if (state.qs.length !== 3 || state.qs.some((q, i) => q.lv !== i + 1 || !q.text)) bad.push(id); } catch (e) { bad.push(id + ': ' + e.message); } } });
        return { n: ids.length, missExit, bad: [...new Set(bad)] };
      });
      R.ok(r.n > 0, `כיתה ${g}: אין נושאים`);
      R.ok(!r.missExit.length, `כיתה ${g} (${role}): חסרים בכרטיס היציאה: ${r.missExit.join(', ')}`);
      R.ok(!r.bad.length, `כיתה ${g}: כרטיס יציאה לא נבנה: ${r.bad.join(', ')}`);
      if (role !== 'teacher') continue;
      await p.goto(s.url + `/math6.html?grade=${g}&old`); await p.waitForTimeout(400);
      const q = await p.evaluate(() => {
        succHome();
        const shown = new Set([...document.querySelectorAll('[data-scd]')].map(x => x.dataset.scd));
        const miss = scSiteTopics().filter(t => { const d = scDomOf(t.id); return !d || !shown.has(d); }).map(t => t.id);
        const bad = [];
        Object.keys(SCD).filter(k => k.startsWith('tp_') && scDomOk(k)).forEach(k => {
          ['1', '2', '3', 'g'].forEach(lv => { for (let n = 0; n < 15; n++) { try {
            const c = { d: k, s: k, p: Object.assign(scDefaults(k, k), { lv }) }, qs = scGen(c);
            if (qs.length < 2 || !qs.every(x => x.site)) bad.push(k + ' מעט שאלות');
            qs.forEach(x => { const pr = scRender(x, 'print'), key = scRender(x, 'key'); if (/NaN|undefined|null/.test(pr + key) || (key.replace(/<[^>]+>/g, '').trim() === '' && !/<svg|<img/.test(key))) bad.push(k + ' תצוגה'); });
            if (new Set(qs.map(x => x.site.text + '|' + correctHTML(x.site))).size < qs.length) bad.push(k + ' שאלה כפולה');
          } catch (e) { bad.push(k + ': ' + e.message); } } });
        });
        // דף להדפסה ומבדק על המסך
        const k0 = Object.keys(SCD).find(k => k.startsWith('tp_') && scDomOk(k));
        if (k0) { scCfg.slots = scCfg.slots.map(() => ({ d: k0, s: k0, p: scDefaults(k0, k0) })); succHome(); if (/NaN|undefined/.test($('wsout').innerHTML) || !document.querySelector('#wsout .sc-site')) bad.push(k0 + ' דף'); succRun(scCfg.slots[0], true); if (!state || !state.list || !state.list.length) bad.push(k0 + ' על המסך'); }
        return { miss, bad: [...new Set(bad)], auto: Object.keys(SCD).filter(k => k.startsWith('tp_') && scDomOk(k)).length };
      });
      R.ok(!q.miss.length, `כיתה ${g}: חסרים במבדקי ההצלחה: ${q.miss.join(', ')}`);
      R.ok(!q.bad.length, `כיתה ${g}: מבדק לפי נושא: ${q.bad.slice(0, 8).join(' | ')}`);
      R.note(`כיתה ${g}: ${q.auto} נושאים במבדק "לפי נושא"`);
    }
    R.ok(!p.errors.length, `${role}: שגיאות JS: ${p.errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); s.close();
  const res = R.done(); process.exit(res.fails ? 1 : 0);
})();
