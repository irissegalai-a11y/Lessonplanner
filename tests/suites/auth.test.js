/* הרשאות: הפרדה בין תלמיד / מורה / מנהלת / קוד חוברות, זיוף סימונים, כניסה ישירה בכתובות.
 * הקודים כאן מומצאים לבדיקה בלבד (טביעות האצבע נוצרות בזמן הבדיקה ומוזרקות במקום auth-config.js).
 */
'use strict';
const H = require('../lib/harness');

const CODES = { admin: 'test-admin-code-111', staff: 'test-staff-code-222', book: 'test-book-code-333' };
const CFG = H.testConfig(CODES);
const LEGACY = { 'math-teacher-key': '3d9bf467', 'math-staff-key': '1a9e025e', 'math-book-key': 'e1050f14' }; // סימונים ישנים – כבר היו פומביים, לא קודים

const roleState = () => ({
  admin: typeof irisOk === 'function' ? irisOk() : null, staff: typeof staffOn === 'function' ? staffOn() : null,
  cred: typeof teacherCred === 'function' ? teacherCred() : null, on: typeof teacherOn === 'function' ? teacherOn() : null,
  book: typeof bookOk === 'function' ? bookOk() : null, tchClass: document.documentElement.classList.contains('tch')
});

(async () => {
  const R = H.reporter('הרשאות והפרדת תפקידים');
  const srv = await H.serve(), b = await H.browser();
  // מצב תאימות נבדק עם קובץ הגדרות ריק (בלי קשר למה שמוגדר באתר החי)
  const EMPTY = { v: 1, salt: '', iter: 310000, admin: '', staff: '', book: '' };
  const open = async (url, o = {}) => {
    const ctx = await H.context(b, { config: o.config, storage: { local: Object.assign({ 'math-role': 's' }, o.local || {}), session: { 'math-noname': '1' } } });
    const p = await H.page(ctx);
    await p.goto(srv.url + url);
    await p.waitForFunction(() => window.MIC_AUTH && document.readyState === 'complete', null, { timeout: 20000 });
    await p.waitForTimeout(300);
    return { ctx, p };
  };

  // 1. אחרי הגדרת קודים: סימונים ישנים וזיופים לא נותנים כלום
  for (const [k, v] of Object.entries(LEGACY)) {
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: CFG, local: { [k]: v, 'math-role': 't' } });
    const s = await p.evaluate(roleState);
    R.ok(!s.admin && !s.cred && !s.on, `עם קודים מוגדרים: סימון ישן ${k} עדיין נותן הרשאת מורה/מנהלת`);
    R.ok(k !== 'math-book-key' || !s.book, `עם קודים מוגדרים: סימון החוברות הישן עדיין פותח חוברות`);
    await ctx.close();
  }
  {
    const fake = 'a'.repeat(64);
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: CFG, local: { 'mic-k-admin': fake, 'mic-k-staff': fake, 'mic-k-book': fake, 'math-role': 't' } });
    const s = await p.evaluate(roleState);
    R.ok(!s.admin && !s.cred && !s.book, 'מפתח מזויף ב-localStorage נותן הרשאה');
    await ctx.close();
  }
  // 2. אימות קודים: כל קוד נותן רק את התפקיד שלו
  {
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: CFG });
    const r = await p.evaluate(async C => {
      const out = {};
      const A = window.MIC_AUTH;
      const snap = () => ({ admin: A.isAdmin(), staff: A.isStaff(), cred: A.teacherCred(), book: A.bookOk(), hasBook: A.hasBook() });
      out.wrong = await A.verify('not-a-real-code');
      out.bookRole = await A.verify(C.book); out.afterBook = snap();
      out.bookAsTeacher = await A.verify(C.book, ['staff', 'admin']);
      A.signOut();
      out.staffRole = await A.verify(C.staff); localStorage.setItem('math-role', 't'); A.reset(); out.afterStaff = snap();
      localStorage.setItem('math-role', 's'); A.reset(); out.staffAsStudent = snap();
      A.signOut();
      out.adminRole = await A.verify(C.admin); out.afterAdmin = snap();
      A.signOut(); out.afterOut = snap();
      out.stored = Object.keys(localStorage).filter(k => /mic-k|math-.*-key/.test(k)).map(k => localStorage.getItem(k));
      return out;
    }, CODES);
    R.ok(r.wrong === null, 'קוד שגוי התקבל');
    R.ok(r.bookRole === 'book' && r.afterBook.hasBook && r.afterBook.book, 'קוד החוברות לא פותח חוברות');
    R.ok(!r.afterBook.admin && !r.afterBook.staff && !r.afterBook.cred, 'קוד החוברות נותן הרשאת מורה או מנהלת');
    R.ok(r.bookAsTeacher === null, 'קוד החוברות התקבל בכניסת מורה');
    R.ok(r.staffRole === 'staff' && r.afterStaff.staff && r.afterStaff.cred && !r.afterStaff.admin, 'קוד המורות לא נותן בדיוק הרשאת מורה');
    R.ok(!r.staffAsStudent.cred, 'מורה שבחרה "תלמיד" עדיין במצב מורה');
    R.ok(r.adminRole === 'admin' && r.afterAdmin.admin && !r.afterAdmin.hasBook, 'קוד המנהלת לא נותן בדיוק הרשאת מנהלת');
    R.ok(!r.afterOut.admin && !r.afterOut.cred && !r.afterOut.hasBook, 'יציאה לא מחקה את ההרשאה');
    R.ok(!JSON.stringify(r.stored).includes(CODES.admin) && !JSON.stringify(r.stored).includes(CODES.staff), 'הקוד עצמו נשמר במכשיר');
    await ctx.close();
  }
  // 3. מצב תאימות (לפני שהוגדרו קודים): סימון החוברות הישן כבר לא נותן מנהלת/מורה
  {
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: EMPTY, local: { 'math-book-key': LEGACY['math-book-key'], 'math-role': 't' } });
    const s = await p.evaluate(roleState);
    R.ok(!s.admin && !s.cred && !s.on && !s.tchClass, 'מצב תאימות: סימון החוברות נותן הרשאת מורה/מנהלת');
    R.ok(s.book, 'מצב תאימות: סימון החוברות כבר לא פותח חוברות');
    const sent = ctx.sent.length;
    await p.evaluate(() => track('בדיקה', 'בדיקת מעקב')); await p.waitForTimeout(200);
    R.ok(ctx.sent.length > sent, 'מצב תאימות: מי שיש לו רק קוד חוברות לא נספר בסטטיסטיקה (היה מכבה את הדיווח כמו מנהלת)');
    await ctx.close();
  }
  {
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: EMPTY, local: { 'math-teacher-key': LEGACY['math-teacher-key'] } });
    const s = await p.evaluate(roleState);
    R.ok(s.admin, 'מצב תאימות: הסימון הישן של המנהלת הפסיק לעבוד (צריך לעבוד עד שמגדירים קודים)');
    await ctx.close();
  }
  // 4. אותו מנגנון בכל הדפים
  const pages = [['/coach.html?grade=6', () => C.E.teacher()], ['/geo6.html', () => document.documentElement.className], ['/sudoku.html', () => 1], ['/think.html?grade=6', () => 1], ['/gifted.html?grade=6', () => 1], ['/hanukkah/index.html', () => 1]];
  for (const [url] of pages) {
    const { ctx, p } = await open(url, { config: EMPTY, local: { 'math-book-key': LEGACY['math-book-key'], 'math-role': 't' } });
    const t = await p.evaluate(() => window.MIC_AUTH ? window.MIC_AUTH.teacherOn() : 'אין auth.js');
    R.ok(t === false, `${url}: קוד החוברות נותן מצב מורה (${t})`);
    if (url.startsWith('/coach')) { const ct = await p.evaluate(() => window.COACH && COACH.E ? COACH.E.teacher() : null); R.ok(ct !== true, `${url}: מצב מורה במאמן עם קוד חוברות`); }
    if (url.startsWith('/gifted')) { await p.evaluate(() => GFTAPP.start({ cat: 'q', lv: 1 })); R.ok(!(await p.$('#tSol')), `${url}: קוד החוברות מציג כפתורי פתרון למורה`); }
    if (url.startsWith('/think')) { await p.evaluate(() => THKAPP.start('v', 1)); R.ok(!(await p.$('#tSol')), `${url}: קוד החוברות מציג כפתורי פתרון למורה`); }
    if (url.startsWith('/hanukkah')) R.ok(!(await p.$('[data-sol="1"]')), `${url}: קוד החוברות פותח פתרונות מורה`);
    R.ok(p.errors.length === 0, `${url}: שגיאות JS – ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // 5. כניסה ישירה בכתובות – תלמיד
  const direct = [
    ['/math6.html?grade=6&teacher', async p => (await p.$('#tcode')) !== null, 'אזור "קישור מותאם" (?teacher) נפתח לתלמיד בלי קוד'],
    ['/math6.html?grade=6&lp', async p => !(await p.evaluate(() => /בונים שיעור/.test((document.querySelector('.topbar .title') || {}).textContent || ''))), 'בונה השיעורים (?lp) נפתח לתלמיד בלי קוד'],
    ['/math6.html?grade=6&old', async p => (await p.$('#tchIn')) !== null && !(await p.$('#tchOut')), 'לתלמיד מוצגים כלי מורה בדף הבית'],
    ['/nb6.html?grade=6', async p => { await p.waitForTimeout(1500); return !(await p.evaluate(() => /אזור המורה/.test(document.querySelector('nav, .side, aside') ? document.querySelector('nav, .side, aside').textContent : ''))); }, 'אזור המורה מופיע בתפריט לתלמיד']
  ];
  for (const [url, test, msg] of direct) {
    const { ctx, p } = await open(url, { config: CFG });
    R.ok(await test(p), `${url}: ${msg}`);
    await ctx.close();
  }
  // כתובות שפתוחות לכולם בכוונה (לתיעוד, לא כשל): ?print (שלב 2: רק מאזור המורה), ?exit, ?succ, ?kefel
  R.note('פתוחים בכתובת ישירה גם לתלמיד (בכוונה / בשלב 2): ?print, ?exit, ?succ, ?kefel. אין בהם נתונים או כלי ניהול.');
  // 6. כניסת מורה בממשק: קוד חוברות נדחה, קוד מורות מתקבל, בלי שם חובה
  {
    const { ctx, p } = await open('/math6.html?grade=6&old', { config: CFG });
    await p.click('#tchIn'); await p.fill('#tchCode', CODES.book); await p.click('#tchOk'); await p.waitForTimeout(800);
    R.ok(await p.evaluate(() => !teacherCred()) && (await p.textContent('#tchErr')).includes('לא נכון'), 'כניסת מורה בממשק: קוד החוברות התקבל');
    await p.fill('#tchCode', CODES.staff); await p.click('#tchOk'); await p.waitForTimeout(900);
    R.ok(await p.evaluate(() => staffOn() && teacherOn()), 'כניסת מורה בממשק: קוד המורות (בלי שם) לא התקבל');
    R.ok(await p.$('#tchOut') !== null, 'אין כפתור יציאה למורה');
    await p.click('#tchOut'); await p.waitForTimeout(300);
    R.ok(await p.evaluate(() => !teacherCred()), 'כפתור היציאה לא הוציא את המורה');
    await ctx.close();
  }
  // 7. דף הגדרת הקודים: לא טוען שום דבר חיצוני ומייצר קובץ שעובד
  {
    const ctx = await H.context(b, {}); const p = await H.page(ctx);
    const req = []; p.on('request', r => req.push(r.url()));
    await p.goto(srv.url + '/set-codes.html');
    await p.fill('#admin1', 'aaaa-bbbb-cccc'); await p.fill('#admin2', 'aaaa-bbbb-cccc');
    await p.fill('#staff1', 'dddd-eeee-ffff'); await p.fill('#staff2', 'dddd-eeee-ffff');
    await p.fill('#book1', 'gggg-hhhh-iiii'); await p.fill('#book2', 'gggg-hhhh-iiii');
    await p.click('#make'); await p.waitForSelector('#outBox:not([hidden])', { timeout: 30000 });
    const out = await p.inputValue('#out');
    R.ok(!/aaaa-bbbb|dddd-eeee|gggg-hhhh/.test(out), 'דף הגדרת הקודים כתב את הקוד עצמו לקובץ');
    R.ok(req.every(u => u.startsWith(srv.url)), 'דף הגדרת הקודים פנה לכתובת חיצונית: ' + req.filter(u => !u.startsWith(srv.url)).join(', '));
    // הקובץ שנוצר עובד עם auth.js
    const cfg = Function('window', out + '; return window.MIC_AUTH_CONFIG;')({});
    await ctx.close();
    const o2 = await open('/math6.html?grade=6&old', { config: cfg });
    const role = await o2.p.evaluate(() => MIC_AUTH.verify('dddd-eeee-ffff'));
    R.ok(role === 'staff', `קובץ שנוצר בדף הגדרת הקודים לא עובד באתר (${role})`);
    await o2.ctx.close();
  }
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
