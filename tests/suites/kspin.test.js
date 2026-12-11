/* כפולות במעגלים: כניסה אחת בלבד (אימון כפל, כיתות ג'–ו'), ניווט פנימה וחזרה, מסך בחירה, משחק עד הסוף (ניצחון והפסד),
 * בלי חפיפה בזמן הסיבוב, ספרות ישרות, בלי הפחתת זמן בלחיצה שגויה, בלי שמירה ובלי רשת. מחשב וטלפון.
 * node tests/suites/kspin.test.js [--shots=/path] */
'use strict';
const H = require('../lib/harness');
const SHOTS = (process.argv.find(a => a.startsWith('--shots=')) || '').slice(8);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function nodesInfo(p) { return p.evaluate(() => [...document.querySelectorAll('#board .node')].map(g => { const c = g.querySelector('circle'), t = g.querySelector('text'); return { n: +g.dataset.n, x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), r: +c.getAttribute('r'), tr: t.getAttribute('transform') || '', cls: g.getAttribute('class') }; })); }
async function clickNode(p, n) { const bb = await p.locator(`#board .node[data-n="${n}"] circle`).boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); }

(async () => {
  const R = H.reporter('כפולות במעגלים');
  const s = await H.serve(), b = await H.browser();

  // 1. כניסה אחת, בכל הכיתות (אימון כפל, ג'–ו') – ספריית המחברות והאתר הישן
  for (let g = 1; g <= 6; g++) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, storage: H.STUDENT });
    const p = await H.page(ctx);
    await p.goto(s.url + `/math6.html?grade=${g}&old`); await p.waitForSelector('#app', { timeout: 20000 });
    await p.waitForTimeout(800);
    const old = await p.evaluate(() => document.querySelectorAll('#kspGoHome').length);
    R.ok(old === (g >= 3 ? 1 : 0), `כיתה ${g}: כפתורי "כפולות במעגלים" באתר – ${old}`);
    await p.goto(s.url + `/nb6.html?grade=${g}#g-games`); await p.waitForTimeout(2500);
    const n = await p.locator('button,a').filter({ hasText: 'כפולות במעגלים' }).count();
    R.ok(n === (g >= 3 ? 1 : 0), `כיתה ${g}: אריחי "כפולות במעגלים" במחברת – ${n}`);
    const allKsp = await p.locator('button,a').filter({ hasText: 'כפולות במעגלים' }).count();
    if (g >= 3 && n === 1) {
      await p.locator('button,a').filter({ hasText: 'כפולות במעגלים' }).first().click(); await p.waitForTimeout(1500);
      const fr = p.frames().find(f => /kspin\.html/.test(f.url()));
      R.ok(fr && fr.url().includes(`kspin.html?grade=${g}`), `כיתה ${g}: המשחק לא נפתח עם grade (${fr && fr.url()})`);
      const back = p.locator('#stBack'); R.ok(await back.count() === 1, `כיתה ${g}: אין כפתור חזרה של המחברת`);
      if (await back.count()) { await back.click(); await p.waitForTimeout(1200); R.ok(await p.locator('.gapp').count() >= 3, `כיתה ${g}: החזרה לא מגיעה למשחקים`); }
    }
    R.ok(p.errors.length === 0, `כיתה ${g}: שגיאות JS ${p.errors.join(' | ')}`);
    await ctx.close();
  }

  // 2. המשחק עצמו – מחשב וטלפון
  for (const dev of [{ name: 'desk', w: 1280, h: 900 }, { name: 'phone', w: 390, h: 800, m: 1 }]) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, storage: H.STUDENT, width: dev.w, height: dev.h, mobile: !!dev.m, touch: !!dev.m });
    const p = await H.page(ctx);
    await p.goto(s.url + '/kspin.html?grade=4'); await p.waitForSelector('#tblChips input', { timeout: 10000 });
    const tag = dev.name + ': ';
    R.ok(await p.locator('#tblChips input').count() === 9, tag + 'צריך 9 לוחות (2..10)');
    R.ok(await p.locator('#tblChips input:checked').count() === 0, tag + 'לוח נבחר מראש');
    R.ok(await p.locator('#bStart').isDisabled(), tag + 'כפתור התחלה פעיל בלי לוח');
    R.ok(await p.locator('input[name="secs"]').evaluateAll(a => a.map(x => x.value + (x.checked ? '*' : '')).join()) === '30,60*,90', tag + 'זמנים/ברירת מחדל');
    R.ok(await p.locator('input[name="lv"]:checked').getAttribute('value') === 'practice', tag + 'רמת ברירת מחדל');
    // תיאור הרמה לפי הלוח
    await p.locator('#tblChips label').nth(5).click(); // לוח 7
    R.ok(await p.locator('#lvDescP').innerText().then(t => /1 עד 70/.test(t) && /7, 14, 21/.test(t) && /70/.test(t)), tag + 'תיאור תרגול לוח 7');
    R.ok(await p.locator('#lvDescE').innerText().then(t => /1 עד 60/.test(t) && /8 כפולות/.test(t) && /56/.test(t)), tag + 'תיאור מורחב לוח 7');
    R.ok(!(await p.locator('#bStart').isDisabled()), tag + 'כפתור התחלה לא נפתח');
    if (SHOTS && dev.name) await p.screenshot({ path: `${SHOTS}/setup-${dev.name}.png` });
    await p.locator('input[name="secs"][value="30"]').check({ force: true });
    await p.click('#bStart');
    await p.waitForSelector('#board .node', { timeout: 5000 });
    R.ok(await p.locator('#board.cd').count() === 1, tag + 'אין ספירה לאחור');
    await p.waitForFunction(() => KSPINAPP.info().state === 'run', null, { timeout: 8000 });
    let info = await p.evaluate(() => { const i = KSPINAPP.info(); return { N: i.G.N, tg: i.G.targets }; });
    R.ok(info.N === 30 && info.tg.length === 10 && info.tg[0] === 7 && info.tg[9] === 70, tag + `לוח 7 תרגול: N=${info.N}, מטרות ${info.tg}`);
    // סיבוב: המיקומים משתנים, בלי חפיפה, הספרות ישרות (בלי transform), בתוך הלוח
    const a1 = await nodesInfo(p); await sleep(1500); const a2 = await nodesInfo(p);
    const moved = a1.filter((n, i) => Math.hypot(n.x - a2[i].x, n.y - a2[i].y) > 0.8).length;
    R.ok(moved > a1.length * 0.9, tag + `המעגלים לא מסתובבים (${moved}/${a1.length})`);
    R.ok(a2.every(n => !n.tr && n.n > 0 && n.n <= 70), tag + 'ספרה מסובבת או מספר לא תקין');
    let ov = 0, out = 0; for (let i = 0; i < a2.length; i++) { const A = a2[i]; if (A.x - A.r < 0 || A.x + A.r > 600 || A.y - A.r < 0 || A.y + A.r > 600) out++; for (let j = i + 1; j < a2.length; j++) if (Math.hypot(A.x - a2[j].x, A.y - a2[j].y) < A.r + a2[j].r + 2) ov++; }
    R.ok(ov === 0 && out === 0, tag + `חפיפות ${ov}, מחוץ ללוח ${out}`);
    // עצירת סיבוב
    await p.click('#bSpin'); const b1 = await nodesInfo(p); await sleep(500); const b2 = await nodesInfo(p);
    R.ok(b1.every((n, i) => n.x === b2[i].x && n.y === b2[i].y), tag + 'העצירה לא עצרה');
    R.ok(await p.locator('#bSpin').getAttribute('aria-pressed') === 'true', tag + 'aria-pressed אחרי עצירה');
    // לחיצה שגויה: בלי הפחתת זמן ובלי סימון נמצא
    const tBefore = +(await p.locator('#time').innerText());
    await clickNode(p, await p.evaluate(() => KSPINAPP.info().G.nodes.find(n => n.n % 7).n)); await p.waitForTimeout(100);
    const afterW = await p.evaluate(() => KSPINAPP.info());
    R.ok(afterW.found.length === 0 && afterW.wrong === 1 && afterW.state === 'run', tag + 'לחיצה שגויה טופלה לא נכון');
    R.ok(+(await p.locator('#time').innerText()) >= tBefore - 1, tag + 'זמן הופחת בלחיצה שגויה');
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/play-${dev.name}.png` });
    // כפולה שאינה הבאה בסדר (21 לפני 7) = שגויה, בלי הפחתת זמן; הבאה מוצגת בכותרת
    R.ok(/הבאה: 7/.test(await p.locator('#goal').innerText()), tag + 'הכותרת לא מציגה את הכפולה הבאה');
    await clickNode(p, 21); await p.waitForTimeout(100);
    const afterO = await p.evaluate(() => KSPINAPP.info());
    R.ok(afterO.found.length === 0 && afterO.wrong === 2, tag + 'כפולה שלא לפי הסדר נספרה כנכונה');
    // כל הכפולות לפי הסדר → ניצחון
    const order = info.tg.slice().sort((x, y) => x - y);
    for (const v of order.slice(0, 4)) await clickNode(p, v);
    R.ok((await p.evaluate(() => KSPINAPP.info())).found.length === 4, tag + 'כפולות לא נספרו');
    R.ok(await p.locator('#progBar').evaluate(e => e.style.transform) === 'scaleX(0.4)', tag + 'פס התקדמות');
    for (const v of order.slice(4)) await clickNode(p, v);
    await p.waitForTimeout(300);
    R.ok((await p.evaluate(() => KSPINAPP.info().state)) === 'won', tag + 'לא הגיע לניצחון');
    R.ok(await p.locator('#summary .mlist li.ok').count() === 10 && await p.locator('#summary .mlist li.no').count() === 0, tag + 'סיכום ניצחון');
    R.ok(/2 לחיצות|לחיצות[^<]*: 2/.test(await p.locator('#summary').innerText()), tag + 'הסיכום לא מציין לחיצה שגויה');
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/won-${dev.name}.png`, fullPage: true });
    // משחק נוסף – אותו לוח, ערבוב חדש; לוח אחר – חוזר לבחירה
    const sig1 = (await nodesInfo(p)).map(n => n.n).join();
    await p.click('#bAgain'); await p.waitForFunction(() => KSPINAPP.info().state === 'run', null, { timeout: 8000 });
    R.ok((await nodesInfo(p)).map(n => n.n).join() !== sig1, tag + 'משחק נוסף בלי ערבוב');
    R.ok((await p.evaluate(() => KSPINAPP.info().G.table)) === 7, tag + 'משחק נוסף שינה לוח');
    // אתגר מורחב עד 60, לוח 9: מטרות 9..54 (6), טווח 1..60; הפסד בסוף הזמן
    await p.evaluate(() => KSPINAPP.backToSetup());
    R.ok(await p.locator('#tblChips input:checked').getAttribute('value') === '7', tag + 'הבחירה לא נשמרה בחזרה');
    await p.locator('#tblChips label').nth(7).click(); // 9
    await p.locator('input[name="lv"][value="extended"]').check({ force: true });
    await p.click('#bStart'); await p.waitForFunction(() => KSPINAPP.info().state === 'run', null, { timeout: 8000 });
    info = await p.evaluate(() => { const i = KSPINAPP.info(); return { N: i.G.N, tg: i.G.targets }; });
    R.ok(info.N === 36 && info.tg.join() === '9,18,27,36,45,54', tag + `מורחב לוח 9: N=${info.N} מטרות ${info.tg}`);
    await clickNode(p, 9); await clickNode(p, 18);
    await p.evaluate(() => KSPINAPP.finish(false)); await p.waitForTimeout(200);
    R.ok((await p.evaluate(() => KSPINAPP.info().state)) === 'lost', tag + 'מצב הפסד');
    const miss = await p.locator('#board .node.missed').count();
    R.ok(miss === 4, tag + `מטרות חסרות מסומנות: ${miss}`);
    R.ok(/2 מתוך 6/.test(await p.locator('#summary').innerText()), tag + 'סיכום הפסד');
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/lost-${dev.name}.png`, fullPage: true });
    // גלילה לרוחב ו-RTL
    R.ok(await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 2), tag + 'גלילה לרוחב');
    R.ok(await p.evaluate(() => getComputedStyle(document.documentElement).direction === 'rtl'), tag + 'לא RTL');
    // פרטיות: שום דבר לא נשלח ולא נשמר
    R.ok(ctx.sent.length === 0, tag + 'נשלחה בקשה: ' + ctx.sent.map(x => x.url).join());
    const store = await p.evaluate(() => Object.keys(localStorage).filter(k => !/^math-role$/.test(k)).concat(Object.keys(sessionStorage).filter(k => !/^(math-noname|__t_init)$/.test(k))));
    R.ok(store.length === 0, tag + 'נשמר משהו: ' + store);
    R.ok(p.errors.length === 0, tag + 'שגיאות JS: ' + p.errors.join(' | '));
    await ctx.close();
  }
  // 3. מקלדת: חצים ו-Enter
  { const ctx = await H.context(b, { config: H.EMPTY_CFG, storage: H.STUDENT }); const p = await H.page(ctx);
    await p.goto(s.url + '/kspin.html?grade=3'); await p.waitForSelector('#tblChips input');
    await p.locator('#tblChips label').nth(0).click(); await p.click('#bStart'); await p.waitForFunction(() => KSPINAPP.info().state === 'run', null, { timeout: 8000 });
    await p.click('#bSpin');
    const n = await p.evaluate(() => { const g = document.querySelector('#board .node[tabindex="0"]'); g.focus(); return +g.dataset.n; });
    await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    const i = await p.evaluate(() => KSPINAPP.info());
    R.ok((n === 2) === (i.found.length === 1) && (n === 2 || i.wrong === 1), 'מקלדת: Enter על ' + n + ' לא טופל נכון');
    await ctx.close(); }
  await b.close(); s.close();
  const r = R.done(); process.exit(r.fails ? 1 : 0);
})();
