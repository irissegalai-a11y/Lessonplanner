/* תקינות טכנית, ניווט ותצוגה: כל הדפים, כל הכיתות, תלמיד ומורה, מחשב (1280) וטלפון (390).
 * בכל מסך: בלי שגיאות JS, בלי גלילה לרוחב, כיוון RTL. ניווט: כל קטגוריה, כל נושא → תרגול → תשובה נכונה מתקבלת.
 * הרצה: node tests/suites/tech.test.js [--grades=1,6] [--quick]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v == null ? true : v]));
const GRADES = String(ARG.grades || '1,2,3,4,5,6').split(',').map(Number);
const TEACHER = { local: { 'math-role': 't', 'math-teacher-key': '3d9bf467' }, session: { 'math-noname': '1' } }; // סימון מנהלת במצב תאימות (לפני הגדרת קודים)

const overflow = () => { const w = document.documentElement.scrollWidth - window.innerWidth; return w > 2 ? w : 0; };
const rtl = () => (document.documentElement.getAttribute('dir') || getComputedStyle(document.documentElement).direction) === 'rtl';

(async () => {
  const R = H.reporter('תקינות טכנית, ניווט ותצוגה (מחשב וטלפון, תלמיד ומורה)');
  const srv = await H.serve(), b = await H.browser();
  // 0. קבצים
  const v2 = fs.readFileSync(path.join(H.ROOT, 'math6-v2.html')), v1 = fs.readFileSync(path.join(H.ROOT, 'math6.html'));
  R.ok(v1.equals(v2), 'math6.html שונה מ-math6-v2.html (צריך cp)');
  R.ok(/גרסה 12\.10 [א-ת]+/.test(v2.toString()), 'אין חותמת גרסה באתר');
  // 1. כל הדפים: שגיאות, גלילה לרוחב, RTL, קישורים פנימיים
  const PAGES = ['/index.html', '/math.html?choose', '/privacy.html', '/set-codes.html', '/coach.html?grade=6', '/geo6.html', '/sudoku.html?grade=4', '/think.html?grade=6', '/gifted.html?grade=6', '/brain.html?grade=4', '/kspin.html?grade=4', '/euler.html', '/groups.html', '/print6.html', '/hanukkah/index.html', ...GRADES.map(g => `/nb6.html?grade=${g}`), ...GRADES.map(g => `/math6.html?grade=${g}&old`), ...GRADES.map(g => `/math6.html?grade=${g}&print`)];
  const links = new Set();
  for (const role of ['student', 'teacher']) for (const width of [1280, 390]) {
    for (const url of PAGES) {
      if (role === 'teacher' && /privacy|set-codes|index/.test(url)) continue;
      const ctx = await H.context(b, { config: H.EMPTY_CFG, width, mobile: width < 500, touch: width < 500, storage: role === 'teacher' ? TEACHER : H.STUDENT });
      const p = await H.page(ctx);
      try { await p.goto(srv.url + url, { waitUntil: 'load', timeout: 30000 }); } catch (e) { R.fail(`${url}: לא נטען – ${e.message}`); await ctx.close(); continue; }
      await p.waitForTimeout(/nb6/.test(url) ? 2200 : 900);
      const where = `${url} · ${role === 'teacher' ? 'מורה' : 'תלמיד'} · ${width}px`;
      R.ok(p.errors.length === 0, `${where}: שגיאות JS – ${p.errors.slice(0, 2).join(' | ')}`);
      const ov = await p.evaluate(overflow); R.ok(!ov, `${where}: גלילה לרוחב (${ov}px)`, `${url}|${width}|ov`);
      if (!/index/.test(url)) R.ok(await p.evaluate(rtl), `${where}: הדף לא מימין לשמאל`);
      if (role === 'student' && width === 1280) (await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))).forEach(h => links.add(!h || /^(https?:|mailto:|tel:|#|javascript:|data:|\/\/)/.test(h) ? h : path.posix.join(path.posix.dirname(url.split('?')[0]), h)));
      await ctx.close();
    }
  }
  for (const h of links) {
    if (!h || /^(https?:|mailto:|tel:|#|javascript:|data:)/.test(h)) continue;
    const f = h.split('#')[0].split('?')[0]; if (!f || f.endsWith('/')) continue;
    R.ok(fs.existsSync(path.join(H.ROOT, f)), `קישור לקובץ שלא קיים: ${h}`);
  }
  // 2. ניווט באתר: כל קטגוריה, כל נושא → תרגול → תשובה נכונה מתקבלת (תלמיד, מחשב + טלפון)
  for (const g of GRADES) for (const width of ARG.quick ? [1280] : [1280, 390]) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, width, mobile: width < 500, touch: width < 500, storage: H.STUDENT });
    const p = await H.page(ctx);
    await p.goto(`${srv.url}/math6.html?grade=${g}&old`); await p.waitForFunction(() => window.__math6);
    const W = `כיתה ${g} · ${width}px`;
    const cats = await p.evaluate(() => [...document.querySelectorAll('.tcat-one[data-cat]')].map(x => x.dataset.cat));
    R.ok(cats.length >= 4, `${W}: רק ${cats.length} קטגוריות בדף הבית`);
    for (const c of cats) {
      await p.evaluate(c => catShow(c), c); await p.waitForTimeout(80);
      const n = await p.evaluate(() => { const o = document.querySelector('.tcat-one:not([hidden])'); return o ? o.querySelectorAll('button, a').length : 0; });
      R.ok(n > 1, `${W}: קטגוריה ${c} ריקה`);
      const ov = await p.evaluate(overflow); R.ok(!ov, `${W}: גלילה לרוחב בקטגוריה ${c} (${ov}px)`, `${W}|cat|ov`);
    }
    // רק נושאים שמופיעים במסך הנושאים (TOPICS + מצוינות); TOPIC מכיל גם נושאים פנימיים של משחקים
    const ids = await p.evaluate(() => TOPICS.concat(typeof XTOPICS !== 'undefined' ? XTOPICS : []).map(t => t.id).filter(id => TOPIC[id] && TOPIC[id].levels && TOPIC[id].levels[1] && TOPIC[id].levels[1].length));
    let okN = 0;
    for (const id of ids) {
      const r = await p.evaluate(async id => {
        try {
          topicHome(id);
          const pick = document.querySelector('[data-pick="1"]'); if (!pick) return { err: 'אין כפתור רמה 1' };
          pick.click();
          await new Promise(r => setTimeout(r, 30));
          if (typeof state === 'undefined' || !state || !state.qs) return { skip: 'לא תרגול רגיל' };
          const q = state.qs[state.i]; if (!q) return { err: 'אין שאלה' };
          if (typeof q.check === 'function' || typeof q.checkF === 'function') return { skip: 'תשובה פתוחה' };
          if (q.type === 'num') { const a = document.getElementById('ans'); if (!a) return { skip: 'אין שדה' }; a.value = String(q.ans).replace('.', '.'); }
          else if (q.type === 'choice') { const bs = document.querySelectorAll('.choices button, .choices .choice'); if (!bs[q.ans]) return { skip: 'אין אפשרויות' }; bs[q.ans].click(); }
          else if (q.type === 'frac') {
            const g = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x || 1; };
            let n = q.ans.n, d = q.ans.d; if (q.form === 'simplest' || q.form === 'mixed') { const k = g(n, d); n /= k; d /= k; }
            const fw = document.getElementById('fw'), fn = document.getElementById('fn'), fd = document.getElementById('fd');
            if (!fn || !fd) return { skip: 'אין שדות שבר' };
            if (q.form === 'mixed' && n > d && fw) { fw.value = Math.floor(n / d); n = n % d; }
            if (n === 0) { fn.value = ''; fd.value = ''; } else { fn.value = n; fd.value = d; }
          } else return { skip: q.type };
          const go = document.getElementById('go'); if (!go) return { skip: 'אין כפתור בדיקה' };
          go.click(); await new Promise(r => setTimeout(r, 30));
          const fb = document.getElementById('fb');
          return { ok: fb && /\bok\b/.test(fb.className), fb: fb ? fb.className + ' ' + fb.textContent.slice(0, 80) : 'אין משוב', text: (q.text || '').replace(/<[^>]+>/g, ' ').slice(0, 60) };
        } catch (e) { return { err: e.message }; }
      }, id);
      if (r.err) R.fail(`${W}: נושא ${id} – ${r.err}`);
      else if (!r.skip) { R.ok(r.ok, `${W}: נושא ${id} – תשובה נכונה לא התקבלה כנכונה (${r.fb}) «${r.text}»`); okN++; }
      if (width === 390 && !r.err) { const ov = await p.evaluate(overflow); R.ok(!ov, `${W}: גלילה לרוחב בשאלה בנושא ${id} (${ov}px)`, `${W}|q|ov`); }
    }
    R.note(`${W}: ${okN} נושאים נבדקו מקצה לקצה (בחירת רמה → שאלה → תשובה נכונה → משוב)`);
    // שיעורים (כרטיסיות)
    const lessons = await p.evaluate(() => LESSON_ORDER.slice());
    for (const l of lessons) {
      const e = await p.evaluate(l => { try { startLesson(l); return document.getElementById('app').textContent.trim().length > 20 ? '' : 'מסך ריק'; } catch (x) { return x.message; } }, l);
      R.ok(!e, `${W}: שיעור ${l} – ${e}`);
    }
    R.ok(p.errors.length === 0, `${W}: שגיאות JS בניווט – ${p.errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // 3. המעטפת (nb6): ספרייה → מחברת → חזרה; תלמיד ומורה
  for (const role of ['student', 'teacher']) for (const g of [GRADES[0], GRADES[GRADES.length - 1]]) for (const width of [1280, 390]) {
    const ctx = await H.context(b, { config: H.EMPTY_CFG, width, mobile: width < 500, touch: width < 500, storage: role === 'teacher' ? TEACHER : H.STUDENT });
    const p = await H.page(ctx);
    await p.goto(`${srv.url}/nb6.html?grade=${g}`); await p.waitForTimeout(2500);
    const W = `מחברות כיתה ${g} · ${role === 'teacher' ? 'מורה' : 'תלמיד'} · ${width}px`;
    const n = await p.$$eval('.nbook', x => x.length).catch(() => 0);
    R.ok(n >= 3, `${W}: רק ${n} מחברות בספרייה`);
    const first = await p.$('button.nbook'); if (first) { await first.click(); await p.waitForTimeout(900); }
    const ov = await p.evaluate(overflow); R.ok(!ov, `${W}: גלילה לרוחב במחברת (${ov}px)`);
    // בטלפון אזור המורה בתפריט המקופל – בודקים שהוא קיים בדף (לא רק גלוי)
    const tchArea = await p.evaluate(() => /אזור המורה|מרחב המורים/.test(document.body.textContent));
    if (role === 'teacher') R.ok(tchArea, `${W}: אין אזור מורה למורה`);
    R.ok(p.errors.length === 0, `${W}: שגיאות JS – ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
