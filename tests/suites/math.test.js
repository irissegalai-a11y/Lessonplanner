/* בדיקות תוכן מתמטי: נכונות (בודק בלתי תלוי), התאמה לכיתה ולרמה, תקינות מחוללים, ומניעת רגרסיה.
 * הרצה: node tests/suites/math.test.js [--n=40] [--grades=1,2,6] [--update-baseline]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const O = require('../lib/oracle');

const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v == null ? true : v]));
const N = Number(ARG.n || 40);
const GRADES = String(ARG.grades || '1,2,3,4,5,6').split(',').map(Number);
const BASE = path.join(__dirname, '..', 'baseline', 'generators.json');

// רץ בתוך הדף: מייצר שאלות מכל מחולל בכל נושא ורמה, עם מספרים אקראיים קבועים (זרע)
function collect({ N }) {
  const mul = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R0 = Math.random;
  const plainQ = q => ({ type: q.type, text: String(q.text || ''), ans: q.ans, choices: Array.isArray(q.choices) ? q.choices.map(String) : null, form: q.form || null, hasCheck: typeof q.check === 'function' || typeof q.checkF === 'function' });
  const key = q => JSON.stringify([q.text, q.ans, q.choices]);
  const fracIn = (q) => {
    const a = q.ans; if (!a || !a.d) return null;
    let n = a.n, d = a.d;
    const g = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x || 1; };
    if (q.form === 'simplest' || q.form === 'mixed') { const k = g(n, d); n /= k; d /= k; }
    if (q.form === 'mixed' && n > d) return { w: Math.floor(n / d), n: n % d || null, d: n % d ? d : null };
    if (d === 1 && q.form !== 'improper') return { w: n, n: null, d: null };
    return { w: null, n, d };
  };
  const selfCheck = q => {
    try {
      const chk = window.__math6.check;
      if (q.type === 'num') { if (q.ans == null) return null; return !!chk(q, { raw: String(q.ans), val: q.ans }).ok; }
      if (q.type === 'choice') return !!chk(q, { val: q.ans }).ok;
      if (q.type === 'frac') { const v = fracIn(q); if (!v) return null; return !!chk(q, { val: v }).ok; }
    } catch (e) { return 'שגיאה: ' + e.message; }
    return null;
  };
  const out = [], base = {}, determ = [];
  const ids = Object.keys(TOPIC);
  const inTopics = new Set(window.__math6.TOPICS.map(t => t.id));
  for (const id of ids) {
    const t = TOPIC[id]; if (!t || !t.levels) continue;
    const cat = typeof catOf === 'function' ? catOf(id) : '';
    for (const lv of [1, 2, 3]) {
      const gens = t.levels[lv] || [];
      gens.forEach((g, gi) => {
        const gname = g.name || ('#' + gi);
        // רגרסיה + דטרמיניזם: 3 שאלות מזרע קבוע, פעמיים
        const seed = 1000 + gi * 7 + lv * 101 + id.length * 13;
        const run = () => { Math.random = mul(seed); const r = []; try { for (let i = 0; i < 3; i++) r.push(key(g())); } catch (e) { r.push('ERR ' + e.message); } Math.random = R0; return r; };
        const a = run(), b = run();
        base[`${id}|${lv}|${gi}`] = a.join('\n');
        if (a.join() !== b.join()) determ.push(`${id} ר${lv} ${gname}`);
        Math.random = mul(seed * 31 + 7);
        for (let i = 0; i < N; i++) {
          let q, err = null;
          try { q = g(); } catch (e) { err = String(e && e.message || e); }
          if (err || !q) { out.push({ id, cat, lv, gi, gname, err: err || 'החזיר ריק' }); continue; }
          let corr = null; try { corr = window.__math6.correctHTML ? String(window.__math6.correctHTML(q) || '') : null; } catch (e) { corr = 'ERR ' + e.message; }
          out.push({ id, cat, lv, gi, gname, inTopics: inTopics.has(id), ...plainQ(q), self: selfCheck(q), corr: corr && corr.startsWith('ERR') ? corr : null });
        }
        Math.random = R0;
      });
    }
  }
  return { out, base, determ };
}

const BAD_TXT = /undefined|NaN|\[object|Infinity|\bnull\b/;
const DEC = /(^|[^\d.,])\d+\.\d+(?!\.)/; // מספר עשרוני בנוסח

(async () => {
  const R = H.reporter('מתמטיקה (בודק בלתי תלוי, כיתה ורמה, מחוללים, רגרסיה)');
  // בדיקת הבודק: טעויות שתולות חייבות להיתפס, ותשובות נכונות חייבות לעבור
  const PLANT = [
    ['פתרו: <span class="m">29 × 6 =</span>', 'num', 174, true], ['פתרו: <span class="m">29 × 6 =</span>', 'num', 175, false],
    ['פתרו: 7 + 3 × 2 =', 'num', 13, true], ['פתרו: 7 + 3 × 2 =', 'num', 20, false],
    ['השלימו: 13 × <span class="box">?</span> = 663', 'num', 52, false],
    ['פתרו: <span class="m">5 × <span class="fr"><span>1</span><span>5</span></span> =</span>', 'frac', { n: 6, d: 5 }, false],
    ['העובדה: 3 × 8 = 25 · פתרו בעזרתה: 3 × 7 =', 'num', 21, false],
    ['עגלו את המספר 835 לעשרות הקרובות.', 'num', 830, false],
    ['מה הערך של הספרה 5 במספר 5,825?', 'num', 5000, false],
    ['לפניכם סדרת כפל.<br>7 ,  21 ,  63 ,  189 ,  <span class="box">?</span>', 'num', 560, false],
    ['כתבו את המספר החסר: 3 ק"מ ו-295 מ\' = <span class="box">?</span> מ\'', 'num', 3295, true],
    ['כתבו את המספר החסר: 3 ק"מ ו-295 מ\' = <span class="box">?</span> מ\'', 'num', 3290, false]
  ];
  PLANT.forEach(([text, type, ans, good]) => { const v = O.verify({ text, type, ans }); R.ok(v && v.ok === good, `הבודק עצמו: «${O.plain(text)}» = ${JSON.stringify(ans)} היה צריך ${good ? 'לעבור' : 'להיכשל'} (${v ? v.kind + ' ' + v.ok : 'לא זוהה'})`); });
  const srv = await H.serve(), b = await H.browser();
  const baseOld = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
  const baseNew = {};
  const cov = {};
  let total = 0;
  for (const g of GRADES) {
    const ctx = await H.context(b, { storage: H.STUDENT });
    const p = await H.page(ctx);
    await p.goto(`${srv.url}/math6.html?grade=${g}&old`);
    await p.waitForFunction(() => window.__math6 && typeof TOPIC === 'object', null, { timeout: 30000 });
    const { out, base, determ } = await p.evaluate(collect, { N });
    baseNew[g] = base;
    determ.forEach(x => R.fail(`כיתה ${g}: מחולל לא דטרמיניסטי (משתמש במשהו חוץ מ-Math.random) – ${x}`));
    const c = cov[g] = { total: 0, verified: 0, kinds: {}, unverified: {} };
    const seenPerGen = {};
    for (const q of out) {
      total++; c.total++;
      const where = `כיתה ${g} · ${q.id} ר${q.lv} ${q.gname}`;
      if (q.err) { R.fail(`${where}: המחולל נכשל – ${q.err}`, where + '|err'); continue; }
      const sk = `${q.id}|${q.lv}|${q.gi}`;
      (seenPerGen[sk] = seenPerGen[sk] || new Set()).add(q.text + '|' + JSON.stringify(q.ans));
      // תקינות כללית
      R.ok(!BAD_TXT.test(q.text.replace(/<[^>]+>/g, ' ')), `${where}: טקסט פגום – ${O.plain(q.text).slice(0, 80)}`, where + '|bad');
      if (q.type === 'num') R.ok(q.hasCheck || (typeof q.ans === 'number' && isFinite(q.ans)), `${where}: תשובה לא מספרית (${q.ans})`);
      if (q.type === 'choice') {
        R.ok(Array.isArray(q.choices) && q.choices.length >= 2 && Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.choices.length, `${where}: תשובה לא בין האפשרויות`);
        if (q.choices) {
          const pl = q.choices.map(x => O.plain(x));
          R.ok(new Set(pl).size === pl.length || pl.some(x => /⟨ציור⟩/.test(x)), `${where}: אפשרויות כפולות – ${pl.join(' | ').slice(0, 100)}`, where + '|dup');
          const vals = q.choices.map(O.choiceVal);
          if (vals.every(Boolean)) R.ok(vals.filter(v => v.eq(vals[q.ans])).length === 1, `${where}: שתי אפשרויות שוות בערכן לתשובה – ${pl.join(' | ').slice(0, 100)}`, where + '|dupv');
          q.choices.forEach(x => R.ok(!BAD_TXT.test(O.plain(x)), `${where}: אפשרות פגומה – ${O.plain(x)}`));
        }
      }
      if (q.type === 'frac') R.ok(q.hasCheck || (q.ans && Number.isInteger(q.ans.n) && Number.isInteger(q.ans.d) && q.ans.d > 0), `${where}: תשובת שבר פגומה ${JSON.stringify(q.ans)}`);
      if (q.self === false) R.fail(`${where}: בודק התשובות של האתר לא מקבל את התשובה השמורה (${JSON.stringify(q.ans)}) – ${O.plain(q.text).slice(0, 70)}`, where + '|self');
      else if (typeof q.self === 'string') R.fail(`${where}: ${q.self}`);
      if (q.corr) R.fail(`${where}: הצגת התשובה הנכונה נכשלה – ${q.corr}`);
      // נכונות – בודק בלתי תלוי
      let v = null; try { v = O.verify(q); } catch (e) { v = null; }
      if (v) { c.verified++; c.kinds[v.kind] = (c.kinds[v.kind] || 0) + 1; R.ok(v.ok, `${where}: ${v.why} · «${O.plain(q.text).slice(0, 90)}»`, `${where}|${v.kind}`); }
      else { const k = q.id; c.unverified[k] = (c.unverified[k] || 0) + 1; }
      // ניסוח (עברית): "1 עוגיות", "ה זוגי", שם של ילד/ה עם "/ה"
      const pt = O.plain(q.text);
      R.ok(!/(^|[^\d.,])1 (?!מ|ס"|ק"|גר|ליטר|%)[א-ת]{2,}(ים|ות)(?![א-ת])/.test(pt), `${where}: ניסוח "1 + רבים" – «${pt.slice(0, 80)}»`, where + '|one');
      R.ok(!/ה זוגי|ה אי-זוגי| ה ראשוני/.test(pt), `${where}: ניסוח "ה זוגי" – «${pt.slice(0, 80)}»`, where + '|he');
      R.ok(!/(^|[\s.,])([א-ת]{3,})\s+[א-ת]+\/ה(?![א-ת])/.test(pt.replace(/(את|אתה|את\/ה|כל אחד|התלמיד|תלמיד|מי|לך|הילד)\s+[א-ת]+\/ה/g, '')) || !/(דני|נועה|מאיה|שירה|נועם|יואב|רוני|דנה|רון|תמר|אורי|עומר|יעל|איתי|ליה|גיא|הילה|מיכל|אביב|נוי|עידו|אלה|אדם|שקד)\s+[א-ת]+\/ה/.test(pt), `${where}: שם של ילד/ה עם "/ה" – «${pt.slice(0, 80)}»`, where + '|nm');
      // התאמה לכיתה (כללי תכנית הלימודים)
      const txt = O.plain(q.text) + ' ' + (q.choices || []).map(O.plain).join(' ') + ' ' + (typeof q.ans === 'number' ? q.ans : '');
      if (g <= 4) R.ok(!DEC.test(txt), `${where}: מספר עשרוני בכיתה ${g} – «${O.plain(q.text).slice(0, 80)}»`, where + '|dec');
      if (g === 5 && DEC.test(txt) && !['dec', 'pct', 'exc'].includes(q.cat)) R.note(`כיתה ה' – עשרוני מחוץ לקטגוריית העשרוניים: ${q.id} ${q.gname}`);
      if (g <= 4) R.ok(!/ראשוני|פריק/.test(txt), `${where}: ראשוניים בכיתה ${g}`);
      if (g <= 5) R.ok(!/⟧\s*[:÷]\s*(⟦|\d)|\d\s*[:÷]\s*⟦/.test(O.plain(q.text)), `${where}: חילוק שברים בכיתה ${g} – «${O.plain(q.text).slice(0, 60)}»`, where + '|fdiv');
      if (typeof q.ans === 'number' && q.type === 'num') R.ok(q.ans >= 0 || /מינוס|−\d|-\d|מתחת לאפס|טמפרטור/.test(txt), `${where}: תשובה שלילית (${q.ans})`, where + '|neg');
      if (g === 1 && typeof q.ans === 'number') R.ok(q.ans <= 100, `${where}: תשובה ${q.ans} גדולה מ-100 בכיתה א'`, where + '|g1');
    }
    // גיוון: מחולל שחוזר על עצמו
    for (const [k, set] of Object.entries(seenPerGen)) if (N >= 20 && set.size < 3) R.note(`כיתה ${g}: מחולל ${k} נתן רק ${set.size} שאלות שונות מתוך ${N}`);
    R.ok(p.errors.length === 0, `כיתה ${g}: שגיאות JS בזמן היצירה – ${p.errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // רגרסיה
  if (ARG['update-baseline'] || !baseOld) {
    fs.mkdirSync(path.dirname(BASE), { recursive: true });
    const merged = Object.assign({}, baseOld || {}, baseNew);
    fs.writeFileSync(BASE, JSON.stringify(merged, null, 0));
    R.note(`נשמר בסיס רגרסיה חדש (${Object.keys(baseNew).length} כיתות) – ${path.relative(H.ROOT, BASE)}`);
  } else {
    let changed = 0; const ex = [];
    for (const g of Object.keys(baseNew)) for (const [k, v] of Object.entries(baseNew[g])) {
      const o = baseOld[g] && baseOld[g][k];
      if (o == null) { R.note(`כיתה ${g}: מחולל חדש ${k}`); continue; }
      if (o !== v) { changed++; if (ex.length < 12) ex.push(`כיתה ${g} ${k}`); }
    }
    for (const g of Object.keys(baseNew)) for (const k of Object.keys(baseOld[g] || {})) if (!(k in baseNew[g])) { changed++; if (ex.length < 12) ex.push(`כיתה ${g} ${k} (נעלם)`); }
    R.ok(changed === 0, `רגרסיה: ${changed} מחוללים מייצרים שאלות אחרות מהבסיס (${ex.join(', ')}). אם השינוי מכוון: --update-baseline`);
  }
  for (const g of GRADES) { const c = cov[g]; R.note(`כיסוי כיתה ${g}: ${c.verified}/${c.total} שאלות נבדקו בבודק הבלתי תלוי (${Math.round(100 * c.verified / Math.max(1, c.total))}%) · ${Object.entries(c.kinds).map(([k, n]) => k + ' ' + n).join(', ')}`); }
  fs.mkdirSync(path.join(__dirname, '..', 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'out', 'math-coverage.json'), JSON.stringify(cov, null, 1));
  R.note(`סה"כ ${total} שאלות`);
  await b.close(); srv.close();
  const r = R.done();
  if (require.main === module) process.exit(r.fails ? 1 : 0);
})();
