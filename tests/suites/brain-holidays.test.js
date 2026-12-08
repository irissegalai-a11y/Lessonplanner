/* אתגר המוח (כיתות ג'–ו' בלבד, אריח אחד, נפתח עם ?grade=) ומדף "חגים" בספרייה (כיתה ו': חגים ← מחברת חנוכה, בלי כפילות).
 * node tests/suites/brain-holidays.test.js */
'use strict';
const H = require('../lib/harness');
(async () => {
  const R = H.reporter('אתגר המוח וחגים');
  const s = await H.serve(), b = await H.browser();
  for (let g = 1; g <= 6; g++) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, storage: H.STUDENT });
    const p = await H.page(ctx);
    await p.goto(s.url + `/nb6.html?grade=${g}`); await p.waitForSelector('.books > *', { timeout: 20000 }).catch(() => {});
    // ספרייה: מחברת חנוכה לא עומדת לבד; "חגים" רק בכיתה ו'
    const lib = await p.evaluate(() => ({ hk: document.querySelectorAll('.books [data-hk]').length, hol: document.querySelectorAll('.books [data-hol]').length }));
    R.ok(lib.hk === 0, `כיתה ${g}: מחברת חנוכה עדיין בספרייה הראשית`);
    R.ok(lib.hol === (g === 6 ? 1 : 0), `כיתה ${g}: כריכת "חגים" – ${lib.hol}`);
    // מצוינות
    const exc = p.locator('.nbook').filter({ hasText: /^\s*מצוינות/ }).first();
    if (await exc.count()) {
      await exc.click(); await p.waitForTimeout(600);
      const n = await p.locator('button,a').filter({ hasText: 'אתגר המוח' }).count();
      R.ok(n === (g >= 3 ? 1 : 0), `כיתה ${g}: אריחי אתגר המוח – ${n}`);
      if (n === 1) {
        await p.locator('button,a').filter({ hasText: 'אתגר המוח' }).first().click(); await p.waitForTimeout(1200);
        const fr = p.frames().find(f => /brain\.html/.test(f.url()));
        R.ok(fr && fr.url().includes(`brain.html?grade=${g}`), `כיתה ${g}: המשחק לא נפתח עם grade (${fr && fr.url()})`);
      }
    } else R.ok(g < 4, `כיתה ${g}: אין כריכת מצוינות`);
    if (g === 6) {
      await p.goto(s.url + '/nb6.html?grade=6'); await p.waitForSelector('[data-hol]', { timeout: 15000 });
      await p.click('[data-hol]'); await p.waitForTimeout(500);
      R.ok(await p.$$eval('.books [data-hk]', a => a.length) === 1, 'חגים: חייבת להיות בדיוק מחברת חנוכה אחת');
      R.ok(/#holidays$/.test(p.url()), 'חגים: הכתובת לא #holidays');
      await p.reload(); await p.waitForSelector('.books [data-hk]', { timeout: 15000 }).catch(() => {});
      R.ok(await p.$$eval('.books [data-hk]', a => a.length) === 1, 'חגים: #holidays לא נפתח ישירות');
      await p.click('[data-hk]'); await p.waitForURL(/hanukkah\/index\.html/, { timeout: 8000 }).catch(() => {});
      R.ok(/hanukkah\/index\.html/.test(p.url()), 'חגים: מחברת חנוכה לא נפתחה');
      await p.waitForSelector('.hub-top a', { timeout: 8000 });
      R.ok((await p.$eval('.hub-top a', a => a.getAttribute('href'))).endsWith('nb6.html?grade=6#holidays'), 'חנוכה: "חזרה לאתר" לא חוזר לחגים');
      await p.goto(s.url + '/hanukkah/index.html'); // קישור ישיר ישן
      R.ok(await p.$$eval('[data-s]', a => a.length) > 0, 'חנוכה: קישור ישיר לא נטען');
    }
    R.ok(!p.errors.length, `כיתה ${g}: שגיאות JS: ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); s.close();
  const res = R.done(); process.exit(res.fails ? 1 : 0);
})();
