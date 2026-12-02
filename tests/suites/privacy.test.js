/* פרטיות: כל מה שהאתר מנסה לשלוח לטפסים נתפס (ונחסם) ונבדק – בלי שמות, בלי תשובות של תלמידים,
 * בלי נוסח שאלות בכרטיס יציאה, בלי קוד המשך. מריצים את הפונקציות האמיתיות של האתר. */
'use strict';
const H = require('../lib/harness');

const NAME = 'ישראלה ישראלי', FIRST = 'ישראלה', KLASS = 'ו3', SECRET_ANS = '98765', SECRET_Q = 'שאלהסודית';
const decode = b => { try { return decodeURIComponent(String(b).replace(/\+/g, ' ')); } catch (e) { return String(b); } };

(async () => {
  const R = H.reporter('פרטיות ואיסוף נתונים');
  const srv = await H.serve(), b = await H.browser();
  const check = (where, sent, extra = []) => {
    R.ok(sent.length > 0, `${where}: לא נשלח כלום (הבדיקה לא הפעילה את הדיווח)`);
    for (const s of sent) {
      const body = decode(s.body + ' ' + s.url);
      for (const bad of [NAME, FIRST, 'ישראלי', SECRET_ANS, SECRET_Q, 'ענה/תה', ...extra]) R.ok(!body.includes(bad), `${where}: נשלח "${bad}" – ${body.slice(0, 160)}`);
      R.ok(!/[A-Z2-9]{5}-[A-Z2-9]{5}/.test(body), `${where}: נשלח קוד המשך – ${body.slice(0, 120)}`);
    }
  };
  const storage = (extra = {}) => ({ local: Object.assign({ 'math-role': 's', 'math-name': NAME, 'math6-practice-v2': JSON.stringify({ name: NAME }) }, extra), session: { 'math-noname': '1' } });

  // 1. אתר התרגול: כניסה, תרגול, סטטיסטיקה – בלי שם
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/math6.html?grade=5&old'); await p.waitForFunction(() => window.__math6); await p.waitForTimeout(400);
    await p.evaluate(n => { store.name = n; track('תרגול – סיום', 'בדיקה · 3/5'); }, NAME); await p.waitForTimeout(300);
    check('אתר התרגול – דיווח רגיל', ctx.sent);
    // 2. כרטיס יציאה: ציון וסוג שאלה בלבד
    ctx.sent.length = 0;
    await p.evaluate(({ NAME, KLASS, SECRET_ANS, SECRET_Q }) => {
      localStorage.setItem('math-kefel-v1', JSON.stringify({ report: true, name: NAME, klass: KLASS, facts: {} }));
      kfLoad('mul');
      if (!document.querySelector('#app .card')) document.getElementById('app').insertAdjacentHTML('beforeend', '<div class="card">x</div>');
      const id = __math6.TOPICS[0].id;
      exitAfterSummary({ exit: id, results: [{ q: { text: SECRET_Q + ' 12 × 3 = ?', lv: 2 }, a: { raw: SECRET_ANS }, ok: false }, { q: { text: 'ב', lv: 1 }, a: { raw: '1' }, ok: true }] }, 1, 2);
    }, { NAME, KLASS, SECRET_ANS, SECRET_Q });
    await p.waitForTimeout(600);
    check('כרטיס יציאה', ctx.sent, [KLASS]);
    R.ok(ctx.sent.some(s => decode(s.body).includes('1/2') && decode(s.body).includes('רמה 2')), 'כרטיס יציאה: לא נשלחו הציון וסוג השאלה');
    // 3. אימון הכפל + דיווחים ישנים שחיכו בתור (עם שם ותשובות) – נשלחים מנוקים
    ctx.sent.length = 0;
    await p.evaluate(({ NAME, KLASS, SECRET_ANS }) => {
      localStorage.setItem('math-kefel-v1', JSON.stringify({ report: true, name: NAME, klass: KLASS, facts: {}, outbox: [{ name: NAME, klass: KLASS, minutes: '', mastered: 'כרטיס יציאה · x', score: '1/3', mistakes: `שאלה (ענה/תה: ${SECRET_ANS})` }] }));
      kfLoad('mul'); kfReport({ minutes: 3, mastered: '10/36', score: 'אימון יומי: 8/10', mistakes: '6×7, 8×7' });
    }, { NAME, KLASS, SECRET_ANS });
    await p.waitForTimeout(600);
    check('אימון הכפל ותור ישן', ctx.sent, [KLASS]);
    R.ok(ctx.sent.length >= 2, `אימון הכפל: הדיווח הישן מהתור לא נשלח (נשלחו ${ctx.sent.length}: ${ctx.sent.map(s => decode(s.body).slice(0, 80)).join(' // ')})`);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('math-kefel-v1')));
    R.ok(!st.name && !st.klass, 'אימון הכפל: השם/הכיתה נשארו שמורים לשליחה');
    // 4. מורה עם קוד המורים – רק "מורה"
    ctx.sent.length = 0;
    await p.evaluate(() => { localStorage.setItem('math-role', 't'); localStorage.setItem('math-staff-key', '1a9e025e'); MIC_AUTH.reset(); track('בדיקה', 'מורה'); });
    await p.waitForTimeout(300);
    check('מורה עם קוד המורים', ctx.sent);
    R.ok(ctx.sent.some(s => /מורה/.test(decode(s.body))), 'מורה: לא סומן "מורה" בדיווח');
    R.ok(p.errors.length === 0, 'אתר התרגול: שגיאות JS – ' + p.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 5. המאמן (קורסים): שם פרטי לא חובה, לא נשלח, בלי קוד המשך
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/coach.html?grade=6&course=fdiv'); await p.waitForTimeout(1200);
    await p.fill('#nm', NAME); await p.click('#go'); await p.waitForTimeout(800);
    await p.evaluate(() => COACH.E.track('', 'בדיקה', 'x'));
    // מאלצים דיווח של "הפניה למורה" ו"סיכום מפגש" דרך הכפתורים האמיתיים אם קיימים
    const end = await p.$('#endBtn'); if (end && await end.isVisible()) { await end.click(); await p.waitForTimeout(500); }
    await p.waitForTimeout(400);
    check('המאמן', ctx.sent);
    // בלי שם בכלל – אפשר להיכנס
    const ctx2 = await H.context(b, { storage: storage() }); const p2 = await H.page(ctx2);
    await p2.goto(srv.url + '/coach.html?grade=6&course=fdiv'); await p2.waitForTimeout(1200);
    await p2.click('#go'); await p2.waitForTimeout(800);
    R.ok(!(await p2.$('#nm')), 'המאמן: אי אפשר להיכנס בלי שם');
    R.ok(p.errors.length === 0 && p2.errors.length === 0, 'המאמן: שגיאות JS – ' + p.errors.concat(p2.errors).slice(0, 2).join(' | '));
    await ctx.close(); await ctx2.close();
  }
  // 6. גופים (geo6): בלי שם
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/geo6.html'); await p.waitForTimeout(1000);
    // הדפסת דף עבודה של שיעור – מפעילה דיווח "הדפסה" אמיתי
    await p.evaluate(() => { window.print = () => {}; });
    await p.evaluate(() => { const c = document.querySelector('[data-ch]'); if (c) c.click(); });
    await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('[data-print]'); if (b) b.click(); });
    await p.waitForTimeout(500);
    if (ctx.sent.length) check('גופים', ctx.sent); else R.note('גופים: לא הופעל דיווח בבדיקה (נבדק בקוד: עמודת השם ריקה / "מורה")');
    R.ok(p.errors.length === 0, 'גופים: שגיאות JS – ' + p.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 6א. מדידה אנונימית (30.11): מזהה ביקור אקראי ללשונית + סימון "חוזר" – בלי מזהה קבוע
  {
    const devOf = s => (new URLSearchParams(s.body).get('entry.218291459') || '');
    const sessOf = s => (devOf(s).match(/ · s=([a-z0-9]{6}) · r=(new|today|week|month|older)$/) || []);
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/math6.html?grade=6&old'); await p.waitForFunction(() => window.__math6); await p.waitForTimeout(300);
    await p.evaluate(() => { track('בדיקה', 'א'); track('בדיקה', 'ב'); }); await p.waitForTimeout(300);
    const ids = ctx.sent.map(sessOf);
    R.ok(ids.length >= 2 && ids.every(m => m[1]), 'מזהה ביקור: חסר בדיווח – ' + ctx.sent.map(devOf).join(' // '));
    const sid = ids[0] && ids[0][1];
    R.ok(ids.every(m => m[1] === sid && m[2] === 'new'), 'מזהה ביקור: משתנה בתוך אותה לשונית או לא "new" בביקור ראשון');
    const ls = await p.evaluate(() => Object.keys(localStorage).filter(k => /^mic-/.test(k) && !/^mic-k-/.test(k)).map(k => k + '=' + localStorage.getItem(k)));
    R.ok(ls.length === 1 && /^mic-last=\d{4}-\d\d-\d\d$/.test(ls[0]), 'במכשיר נשמר יותר מתאריך הביקור האחרון: ' + ls.join(', '));
    // רענון ומעבר לקורס באותה לשונית – אותו ביקור
    ctx.sent.length = 0;
    await p.reload(); await p.waitForFunction(() => window.__math6); await p.evaluate(() => track('בדיקה', 'ג')); await p.waitForTimeout(300);
    await p.goto(srv.url + '/coach.html?grade=6&course=fdiv'); await p.waitForTimeout(900); await p.evaluate(() => COACH.E.track('', 'בדיקה', 'ד')); await p.waitForTimeout(300);
    R.ok(ctx.sent.length >= 2 && ctx.sent.every(s => sessOf(s)[1] === sid), 'מזהה ביקור: השתנה ברענון או במעבר לקורס – ' + ctx.sent.map(devOf).join(' // '));
    // לשונית חדשה, ביקור קודם לפני 3 ימים – מזהה חדש, "week"
    const d = new Date(Date.now() - 3 * 864e5), old = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const p2 = await H.page(ctx);
    await p2.goto(srv.url + '/math6.html?grade=6&old'); await p2.waitForFunction(() => window.__math6);
    ctx.sent.length = 0;
    await p2.evaluate(o => { sessionStorage.clear(); localStorage.setItem('mic-last', o); track('בדיקה', 'ה'); }, old); await p2.waitForTimeout(300);
    const m2 = ctx.sent.map(sessOf)[0] || [];
    R.ok(m2[1] && m2[1] !== sid && m2[2] === 'week', 'לשונית חדשה: מזהה לא התחדש או סימון "חוזר" שגוי – ' + ctx.sent.map(devOf).join(' // '));
    R.ok(p.errors.length === 0 && p2.errors.length === 0, 'מדידה אנונימית: שגיאות JS – ' + p.errors.concat(p2.errors).slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 6ב. סודוקו (30.11): כניסה, התחלת לוח, סיום לוח – בלי שם, עם מזהה ביקור
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/sudoku.html?grade=4'); await p.waitForTimeout(800);
    await p.evaluate(() => SDKAPP.newGame('4', 1)); await p.waitForFunction(() => SDKAPP.G && document.querySelector('.game .cl, .game [data-i]'), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(300);
    await p.evaluate(() => { const G = SDKAPP.G, i = G.puz.givens.findIndex((x, k) => !x); G.grid = G.puz.solution.slice(); G.grid[i] = 0; G.sel = i; document.dispatchEvent(new KeyboardEvent('keydown', { key: String(G.puz.solution[i]), bubbles: true })); });
    await p.waitForTimeout(500);
    check('סודוקו', ctx.sent);
    const acts = ctx.sent.map(s => decode(s.body));
    for (const a of ['סודוקו: כניסה', 'סודוקו: התחלת לוח', 'סודוקו: סיום לוח']) R.ok(acts.some(x => x.includes(a)), `סודוקו: לא נשלח "${a}" – ${acts.map(x => x.slice(0, 90)).join(' // ')}`);
    R.ok(ctx.sent.every(s => / · s=[a-z0-9]{6} · r=\w+$/.test(new URLSearchParams(s.body).get('entry.218291459') || '')), 'סודוקו: חסר מזהה ביקור');
    R.ok(p.errors.length === 0, 'סודוקו: שגיאות JS – ' + p.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 6ג. אתגרי חשיבה (2.12): כניסה וסיום סבב – בלי שם, בלי תשובות ובלי נוסח שאלה, עם מזהה ביקור
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/think.html?grade=6'); await p.waitForTimeout(600);
    await p.evaluate(() => THKAPP.start('v', 1));
    for (let i = 0; i < 12 && await p.$('.opt'); i++) { await p.click('.opt'); await p.click('#nxt'); }
    await p.waitForTimeout(400);
    check('אתגרי חשיבה', ctx.sent);
    const acts = ctx.sent.map(s => decode(s.body));
    for (const a of ['אתגרי חשיבה: כניסה', 'אתגרי חשיבה: סיום סבב']) R.ok(acts.some(x => x.includes(a)), `אתגרי חשיבה: לא נשלח "${a}" – ${acts.map(x => x.slice(0, 90)).join(' // ')}`);
    const qs = await p.evaluate(() => THK.Q.map(q => String(q.q || '').replace(/<[^>]*>/g, '').slice(0, 20)).filter(t => t.length > 8));
    R.ok(!acts.some(x => qs.some(t => x.includes(t))), 'אתגרי חשיבה: נוסח שאלה נשלח לטופס');
    R.ok(ctx.sent.every(s => / · s=[a-z0-9]{6} · r=\w+$/.test(new URLSearchParams(s.body).get('entry.218291459') || '')), 'אתגרי חשיבה: חסר מזהה ביקור');
    R.ok(p.errors.length === 0, 'אתגרי חשיבה: שגיאות JS – ' + p.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 6ד. שאלות לדוגמה למבחני מחוננים (2.12): כניסה וסיום סבב – בלי שם, בלי תשובות ובלי נוסח שאלה, עם מזהה ביקור
  {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + '/gifted.html?grade=6'); await p.waitForTimeout(600);
    await p.evaluate(() => GFTAPP.start({ cat: 'l', lv: 1 }));
    for (let i = 0; i < 12 && await p.$('.qcard'); i++) { await p.evaluate(() => GFTAPP.answer(null, true)); await p.click('#nxt'); }
    await p.evaluate(() => GFTAPP.start({ cat: 'v', lv: 2 }));
    for (let i = 0; i < 12 && await p.$('.opt'); i++) { await p.click('.opt'); await p.click('#nxt'); }
    await p.waitForTimeout(400);
    check('שאלות מחוננים', ctx.sent);
    const acts = ctx.sent.map(s => decode(s.body));
    for (const a of ['שאלות מחוננים: כניסה', 'שאלות מחוננים: סיום סבב']) R.ok(acts.some(x => x.includes(a)), `שאלות מחוננים: לא נשלח "${a}" – ${acts.map(x => x.slice(0, 90)).join(' // ')}`);
    const qs = await p.evaluate(() => GFT.Q.map(q => String(q.q || '').replace(/<[^>]*>/g, '').slice(0, 20)).filter(t => t.length > 8));
    R.ok(!acts.some(x => qs.some(t => x.includes(t))), 'שאלות מחוננים: נוסח שאלה נשלח לטופס');
    R.ok(ctx.sent.every(s => / · s=[a-z0-9]{6} · r=\w+$/.test(new URLSearchParams(s.body).get('entry.218291459') || '')), 'שאלות מחוננים: חסר מזהה ביקור');
    R.ok(p.errors.length === 0, 'שאלות מחוננים: שגיאות JS – ' + p.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 7. אין שדה "שם מלא" באף דף
  for (const url of ['/math.html?role', '/math6.html?grade=4&old', '/coach.html?grade=6&course=fmul', '/geo6.html']) {
    const ctx = await H.context(b, { storage: storage() }); const p = await H.page(ctx);
    await p.goto(srv.url + url); await p.waitForTimeout(900);
    const html = await p.content();
    R.ok(!/שם מלא|שם משפחה/.test(html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')), `${url}: עדיין מבקשים שם מלא / שם משפחה`);
    await ctx.close();
  }
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
