/* מסלולי כניסה: כל כתובת (ראשית, שער, קישורים וסימניות ישנים) מגיעה לגרסת המחברות הנכונה,
 * קישורים ישירים לפעילות (משחק, הדפסה, #…) נשארים באתר התרגול, ונתונים שמורים לא נמחקים.
 * בנוסף: חותמת הגרסה מוצגת בספרייה, וכל קובצי המחברות נטענים עם אותו מספר גרסה (?v=). */
'use strict';
const fs = require('fs'), path = require('path');
const H = require('../lib/harness');

(async () => {
  const R = H.reporter('מסלולי כניסה וגרסה');
  const srv = await H.serve(), b = await H.browser();
  const rel = u => u.replace(srv.url, '');
  const PROG = JSON.stringify({ stars: 7, done: ['test'] });
  const go = async (url, local, o = {}) => {
    const ctx = await H.context(b, Object.assign({ storage: local ? { local, session: { 'math-noname': '1' } } : undefined }, o));
    const p = await H.page(ctx);
    await p.goto(srv.url + url); await p.waitForTimeout(1200);
    return { ctx, p };
  };
  const OLD = { 'math-grade': '4', 'math-role': 's', 'math6-practice-v2': PROG };

  // 1. משתמש חדש
  for (const [url, want] of [['/', '/math.html?choose'], ['/index.html', '/math.html?choose'], ['/nb6.html', '/math.html?choose'], ['/nbchoose.html', '/math.html?choose']]) {
    const { ctx, p } = await go(url);
    R.ok(rel(p.url()) === want, `משתמש חדש ${url} → ${rel(p.url())} (צפוי ${want})`);
    if (want.includes('choose')) R.ok(await p.$$eval('[data-g]', a => a.length) === 6, `${url}: שער הכניסה בלי 6 כיתות`);
    await ctx.close();
  }
  // 2. שער: כל כיתה, מחשב וטלפון → מחברות, ספרייה + חותמת גרסה
  const siteVer = (fs.readFileSync(path.join(H.ROOT, 'math6.html'), 'utf8').match(/גרסה 12\.10 [א-ת]+/) || [''])[0];
  for (const mobile of [false, true]) for (const g of ['1', '2', '3', '4', '5', '6']) {
    const { ctx, p } = await go('/math.html?choose', null, mobile ? { width: 390, height: 844, mobile: true, touch: true } : {});
    R.ok(await p.$eval(`[data-g="${g}"]`, a => a.getAttribute('href')) === `nb6.html?grade=${g}`, `שער: הקישור של כיתה ${g} לא למחברות`);
    await p.click(`[data-g="${g}"]`); await p.waitForURL(/nb6\.html/, { timeout: 8000 }).catch(() => {});
    R.ok(rel(p.url()) === `/nb6.html?grade=${g}`, `שער${mobile ? ' (טלפון)' : ''}: כיתה ${g} → ${rel(p.url())}`);
    await p.waitForSelector('.books .book, .books > *', { timeout: 15000 }).catch(() => {});
    R.ok(await p.$$eval('.books > *', x => x.length) > 0, `כיתה ${g}${mobile ? ' (טלפון)' : ''}: ספריית המחברות לא נטענה`);
    const v = await p.$eval('.verline', e => e.textContent.trim()).catch(() => '');
    R.ok(siteVer && v === siteVer, `כיתה ${g}: חותמת גרסה בספרייה "${v}" (צפוי "${siteVer}")`);
    R.ok(p.errors.length === 0, `כיתה ${g}${mobile ? ' (טלפון)' : ''}: שגיאות – ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // 3. קישורים וסימניות ישנים → מחברות של אותה כיתה, בלי למחוק נתונים
  const OLDLINKS = [['/math6.html', '6'], ['/kita-a.html', '1'], ['/kita-b.html', '2'], ['/kita-g.html', '3'], ['/kita-d.html', '4'], ['/kita-h.html', '5'], ['/kita-v.html', '6'],
    ...['1', '2', '3', '4', '5', '6'].map(g => [`/math6.html?grade=${g}`, g])];
  for (const [url, g] of OLDLINKS) for (const local of [null, OLD]) {
    const { ctx, p } = await go(url, local);
    R.ok(rel(p.url()) === `/nb6.html?grade=${g}`, `קישור ישן ${url}${local ? ' (משתמש ותיק)' : ''} → ${rel(p.url())} (צפוי /nb6.html?grade=${g})`);
    if (local) R.ok(await p.evaluate(() => localStorage.getItem('math6-practice-v2')) === local['math6-practice-v2'], `${url}: נתוני ההתקדמות השתנו/נמחקו`);
    await ctx.close();
  }
  // 4. משתמש ותיק בכתובת הראשית ובשער
  for (const [url, want] of [['/math.html', '/nb6.html?grade=4'], ['/', '/math.html?choose'], ['/nb6.html', '/nb6.html?grade=4']]) {
    const { ctx, p } = await go(url, OLD);
    R.ok(rel(p.url()) === want, `משתמש ותיק ${url} → ${rel(p.url())} (צפוי ${want})`);
    await ctx.close();
  }
  // 5. קישורים ישירים לפעילות – נשארים באתר התרגול (לא נשברים)
  for (const [url, want] of [['/math6.html?grade=3&print', /^\/math6\.html\?grade=3&print/], ['/math6.html?grade=6#games', /^\/math6\.html\?grade=6#games/], ['/kita-a.html?topic=sim', /^\/math6\.html\?topic=sim&grade=1/],
    ['/math6.html?grade=6&teacher', /^\/math6\.html\?grade=6&teacher/], ['/math.html?topic=frac', /^\/math6\.html\?topic=frac/]]) {
    const { ctx, p } = await go(url, OLD);
    R.ok(want.test(rel(p.url())), `קישור ישיר ${url} → ${rel(p.url())}`);
    await ctx.close();
  }
  // 5ב. אתר שנפתח לבד מקישור ישיר – כשחוזרים ממנו לדף הבית/לאזור עוברים למחברות (ולא לאתר הישן)
  for (const [url, tab, want] of [['/math6.html?grade=6&topic=frac', null, '/nb6.html?grade=6'], ['/math6.html?grade=6&cg=hk', 'teach', '/nb6.html?grade=6#g-teach'],
    ['/math6.html?grade=3&go=cub', 'games', '/nb6.html?grade=3#g-games'], ['/math6.html?grade=6&old', null, '/math6.html?grade=6&old'], ['/math6.html?grade=6&cg=hk', 'sub:games', '/nb6.html?grade=6#g-games']]) {
    const { ctx, p } = await go(url, OLD); await p.waitForTimeout(900);
    await p.evaluate(t => { if (t && t.startsWith('sub:')) return classSub(t.slice(4)); if (t) homeTab = t; home(); }, tab).catch(() => {});
    await p.waitForTimeout(1200);
    R.ok(rel(p.url()) === want, `חזרה לדף הבית מ-${url}${tab ? ' (' + tab + ')' : ''} → ${rel(p.url())} (צפוי ${want})`);
    await ctx.close();
  }
  // 5ג. כניסת מורה מספריית המחברות: כפתור למי שאינו מחובר → חלון הכניסה בשער, בלי לעבור לאתר הישן
  {
    const { ctx, p } = await go('/nb6.html?grade=4', OLD); await p.waitForSelector('[data-pop="name"]', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500); await p.click('[data-pop="name"]').catch(() => {}); await p.waitForSelector('#tLogin', { timeout: 5000 }).catch(() => {});
    R.ok(await p.$eval('#tLogin', a => a.getAttribute('href')).catch(() => '') === 'math.html?choose&tlogin=4', 'אין "מורה – כניסה עם קוד" בחלון האיש בספריית המחברות');
    await p.click('#tLogin').catch(() => {}); await p.waitForTimeout(1200);
    R.ok(/\/math\.html\?choose&tlogin=4$/.test(rel(p.url())), `כניסת מורה → ${rel(p.url())}`);
    R.ok(await p.$('#tCode') !== null, 'כניסת מורה: חלון הקוד לא נפתח');
    await p.click('#tBack').catch(() => {}); await p.click('[data-g="5"]').catch(() => {}); await p.waitForTimeout(1200);
    R.ok(rel(p.url()) === '/nb6.html?grade=5', `אחרי ביטול כניסת מורה, בחירת כיתה → ${rel(p.url())}`);
    await ctx.close();
  }
  // 6. בתוך המחברות אתר התרגול נטען במסגרת ולא מפנה החוצה
  {
    const { ctx, p } = await go('/nb6.html?grade=5', OLD); await p.waitForTimeout(1500);
    const src = await p.$eval('#site', f => f.contentWindow.location.pathname + f.contentWindow.location.search).catch(() => '');
    R.ok(/\/math6\.html\?grade=5/.test(src) && rel(p.url()) === '/nb6.html?grade=5', `מסגרת המחברת: ${src} / ${rel(p.url())}`);
    await ctx.close();
  }
  // 7. מספר גרסה אחיד לכל קובצי המחברות (כדי שעדכון ייטען בלי ניקוי מטמון)
  {
    const html = fs.readFileSync(path.join(H.ROOT, 'nb6.html'), 'utf8'), shell = fs.readFileSync(path.join(H.ROOT, 'nb/shell.js'), 'utf8');
    const sk = (shell.match(/SKIN_V = '([^']+)'/) || [])[1];
    const local = [...html.matchAll(/(?:src|href)="((?!https?:)[^"]+\.(?:js|css)[^"]*)"/g)].map(m => m[1]);
    R.ok(local.length > 5, 'nb6.html: לא נמצאו קבצים');
    for (const u of local) R.ok(u.endsWith('?v=' + sk), `nb6.html: ${u} בלי ?v=${sk} (SKIN_V)`, 'ver:' + u);
  }
  // 8. auth-config.js / auth.js נטענים בכל הדפים עם מספר גרסה (אחרת דפדפן עם עותק ישן במטמון לא מקבל את הקודים החדשים)
  for (const f of ['math.html', 'math6.html', 'math6-v2.html', 'nb6.html', 'coach.html', 'geo6.html', 'sudoku.html', 'think.html', 'gifted.html', 'print6.html', 'hanukkah/index.html']) {
    const h = fs.readFileSync(path.join(H.ROOT, f), 'utf8');
    for (const n of ['auth-config.js', 'auth.js']) R.ok(new RegExp('src="(\\.\\./)?' + n.replace('.', '\\.') + '\\?v=[0-9a-z]+"').test(h), `${f}: ${n} בלי ?v=`, 'av:' + f + n);
  }
  await b.close(); srv.close();
  const r = R.done(); process.exit(r.fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
