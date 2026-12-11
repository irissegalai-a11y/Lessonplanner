/* בדיקת עמודים: node hanukkah/tests/qa-pages.js  (Playwright)
   לכל דף ורמה (תלמיד + פתרונות): אין גלישה מעמוד, אין שגיאות JS, כיוון RTL, כל שבר עם קו אופקי,
   כל חנוכייה עם 8 קנים + שמש, ישרי מספרים עם שנתות במרווח שווה. */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); let fails = 0;
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  for (const s of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'board']) for (const bw of ['', '&bw=1']) {
    await p.goto('file://' + path.resolve(__dirname, '../preview.html') + `?s=${s}&lv=1,2,3&sol=both${bw}`);
    await p.waitForSelector('html[data-ready]'); await p.emulateMedia({ media: 'print' });
    const r = await p.evaluate(() => {
      const out = [];
      document.querySelectorAll('.pg').forEach((pg, i) => {
        const b = pg.querySelector('.pg-b');
        if (b.scrollHeight - b.clientHeight > 1) out.push(`page ${i + 1}: overflow ${b.scrollHeight - b.clientHeight}px`);
        if (getComputedStyle(pg).direction !== 'rtl') out.push(`page ${i + 1}: not rtl`);
        pg.querySelectorAll('.task').forEach(t => { const r = t.getBoundingClientRect(), br = b.getBoundingClientRect(); if (r.bottom > br.bottom + 1) out.push(`page ${i + 1}: task cut`); });
      });
      document.querySelectorAll('.fr').forEach(f => { const top = f.firstElementChild; if (!top || parseFloat(getComputedStyle(top).borderBottomWidth) <= 0) out.push('fraction without bar'); if (getComputedStyle(f).flexDirection !== 'column') out.push('fraction not stacked'); });
      document.querySelectorAll('.m, .mx').forEach(e => { if (getComputedStyle(e).direction !== 'ltr') out.push('math not ltr'); });
      document.querySelectorAll('svg[aria-label^="חנוכייה"]').forEach(sv => { const cups = sv.querySelectorAll('rect[width="12"]').length, sh = sv.querySelectorAll('rect[width="14"]').length; if (cups !== 8 || sh !== 1) out.push(`hanukkiya ${cups}+${sh}`); });
      document.querySelectorAll('svg[direction="ltr"]').forEach(sv => { const xs = [...sv.querySelectorAll('line.tk')].map(l => +l.getAttribute('x1')); const d = xs.slice(1).map((x, i) => +(x - xs[i]).toFixed(2)); if (!xs.length) out.push('number line without ticks'); if (d.length && d.some(v => Math.abs(v - d[0]) > .02)) out.push('number line uneven'); });
      return { out, pages: document.querySelectorAll('.pg').length };
    });
    console.log(s + (bw ? ' bw' : ''), r.pages, 'pages', r.out.length ? r.out : 'OK'); fails += r.out.length;
  }
  if (errs.length) { console.log('JS errors', errs); fails++; }
  await b.close(); process.exit(fails ? 1 : 0);
})();
