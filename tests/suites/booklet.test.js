/* עימוד החוברות ודפי העבודה (דיווח של איריס 3.12: בטלפון – עמוד כמעט ריק, ואחריו 3 שאלות בשליש העליון).
 * בכל כיתה, חוברות בקודים קבועים (כל הנושאים / נושא אחד / כמויות שונות) ודף עבודה רגיל:
 *  - העימוד במחשב (1280) ובטלפון (390) זהה לגמרי – אותן שאלות באותם עמודים (העמודים נמדדים בפריסת ההדפסה, לא בפריסת המסך)
 *  - השער הוא עמוד אחד; אין עמוד שגולש מגובה A4; כותרת פרק לא נשארת לבד בתחתית עמוד
 *  - אין עמוד דל באמצע (פחות מ-40% מהגובה), חוץ מהעמוד האחרון של כל חלק
 *  - PDF אמיתי (גם כשהחוברת נוצרה בטלפון): מספר העמודים ב-PDF = מספר העמודים שחושב, כלומר שום עמוד לא נשבר בהדפסה
 * הרצה: node tests/suites/booklet.test.js [--grades=1,6]
 */
'use strict';
const H = require('../lib/harness');
const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v == null ? true : v]));
const GRADES = String(ARG.grades || '1,2,3,4,5,6').split(',').map(Number);
const TEACHER = { local: { 'math-role': 't', 'math-teacher-key': '3d9bf467' }, session: { 'math-noname': '1' } };
const MM = 96 / 25.4;

async function open(b, srv, g, phone) {
  const ctx = await H.context(b, { config: H.EMPTY_CFG, width: phone ? 390 : 1280, height: phone ? 844 : 900, mobile: phone, touch: phone, storage: TEACHER });
  const p = await H.page(ctx);
  await p.goto(`${srv.url}/math6.html?grade=${g}&print&old`); await p.waitForTimeout(900);
  await p.evaluate(() => { window.print = () => {}; });
  return { ctx, p };
}
// בונה חוברת לפי קוד (או דף עבודה) ומחזיר את מבנה העמודים
function layout(p, what) {
  return p.evaluate(async what => {
    const out = document.getElementById('wsout');
    out.innerHTML = '';
    if (what.code) { document.getElementById('bkcode').value = what.code; document.getElementById('bkfrom').click(); }
    else {
      const xs = [...document.querySelectorAll('.wstopics:not(.drtopics) input[type=checkbox]')];
      xs.forEach((x, i) => { x.checked = what.topics.includes(i); x.dispatchEvent(new Event('change')); });
      const st = document.getElementById('wstyle'); if (st && what.style) { st.value = what.style; st.dispatchEvent(new Event('change')); }
      const seedOrig = Math.random; let a = 12345; Math.random = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
      try { document.getElementById('wgo').click(); } finally { Math.random = seedOrig; }
    }
    await new Promise(r => setTimeout(r, 400));
    out.classList.add('measure');
    const secs = [...out.querySelectorAll('.ws-page')].map(sec => ({
      cls: sec.className,
      pages: [...sec.querySelectorAll('.ws-pg')].map(pg => {
        const last = [...pg.children].pop();
        return {
          h: pg.getBoundingClientRect().height,
          qs: [...pg.querySelectorAll('.wsnum, .ex-num')].map(n => n.textContent.trim()).join(','),
          heads: pg.querySelectorAll('.bk-chhead').length,
          orphan: !!(last && last.classList.contains('bk-chhead'))
        };
      })
    }));
    out.classList.remove('measure');
    return { secs, n: out.querySelectorAll('.ws-pg').length, msg: (document.getElementById('bkmsg') || {}).textContent || '' };
  }, what);
}
const sig = L => L.secs.map(s => s.pages.map(pg => pg.qs + '|' + pg.heads).join(' / ')).join(' // ');

(async () => {
  const R = H.reporter('עימוד חוברות ודפי עבודה (מחשב = טלפון, בלי עמודים ריקים)');
  const srv = await H.serve(), b = await H.browser();
  for (const g of GRADES) {
    const D = await open(b, srv, g, false), P = await open(b, srv, g, true);
    const nT = await D.p.evaluate(() => TOPICS.length);
    const codes = [
      `${g}-${'3'.repeat(nT)}-K7QPM`, // כל הנושאים, 8 שאלות
      `${g}-${Array.from({ length: nT }, (_, i) => '1357'[i % 4]).join('')}-B4NXA`, // כמויות שונות (4/8/12/20)
      `${g}-1${'0'.repeat(nT - 1)}-Z2Z2Z` // נושא אחד, 4 שאלות
    ];
    const jobs = codes.map(code => ({ code, name: `חוברת ${code}` })).concat(
      [{ topics: [0, 1, 2], style: 'pastel' }, { topics: [0, 1, 2], style: 'note' }, { topics: [0, 1, 2], style: 'exam' }].map(w => ({ ...w, name: `דף עבודה (${w.style})` })));
    for (const job of jobs) {
      const W = `כיתה ${g} · ${job.name}`;
      const a = await layout(D.p, job), c = await layout(P.p, job);
      if (!a.n) { R.note(`${W}: לא נוצר (${a.msg.slice(0, 60)})`); continue; }
      R.ok(sig(a) === sig(c), `${W}: העימוד בטלפון שונה מהמחשב (${a.n} מול ${c.n} עמודים)`);
      const cover = a.secs.find(s => /bk-cover/.test(s.cls));
      if (job.code) R.ok(cover && cover.pages.length === 1, `${W}: השער גולש ל-${cover && cover.pages.length} עמודים`);
      a.secs.forEach(s => s.pages.forEach((pg, i) => {
        R.ok(pg.h <= 270 * MM + 1, `${W}: עמוד גבוה מ-A4 (${Math.round(pg.h / MM)} מ"מ)`);
        R.ok(!pg.orphan, `${W}: כותרת פרק לבד בתחתית עמוד`);
        if (i < s.pages.length - 1 && !/bk-cover|wskey/.test(s.cls)) R.ok(pg.h >= 0.4 * 270 * MM, `${W}: עמוד דל באמצע (${Math.round(pg.h / (2.7 * MM))}% מהגובה)`);
      }));
      // PDF אמיתי מהטלפון ומהמחשב: אין עמודים נוספים שנוצרו מגלישה בהדפסה
      if (job.code === codes[0] || job.style === 'exam') {
        for (const [X, L] of [[D, a], [P, c]]) {
          await X.p.emulateMedia({ media: 'print' });
          const pdf = await X.p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
          await X.p.emulateMedia({ media: 'screen' });
          const nPdf = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
          R.ok(nPdf === L.n, `${W} (${X === D ? 'מחשב' : 'טלפון'}): ב-PDF ${nPdf} עמודים, צפוי ${L.n}`);
        }
      }
      if (job.code === codes[0]) R.note(`כיתה ${g}: חוברת כל הנושאים = ${a.n} עמודים (גם בטלפון ${c.n})`);
    }
    R.ok(!D.p.errors.length && !P.p.errors.length, `כיתה ${g}: שגיאות JS – ${D.p.errors.concat(P.p.errors).slice(0, 2).join(' | ')}`);
    await D.ctx.close(); await P.ctx.close();
  }
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
