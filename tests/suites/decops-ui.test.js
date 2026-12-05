/* פעולות בשברים עשרוניים – בדיקת ממשק בדפדפן (node tests/suites/decops-ui.test.js [--quick])
 * 1. שישה נושאים בכיתה ו' (SIDE_TOPICS, קטגוריית העשרוניים), כל שאלה שנוצרת נבדקת ב-check() של האתר עם התשובה שלה, בלי "undefined".
 * 2. כל כרטיסיות השיעורים נפתחות, ונגן ההדגמה מתקדם בלי שגיאות.
 * 3. כל אחד מ-6 המשחקים משוחק אוטומטית עד מסך הסיום (במחשב ובטלפון), בלי שגיאות ובלי להיתקע.
 * 4. דפי ההדפסה: כל מיומנות × דף ממוקד ברמות 1–3 / חוברת × תשובות / דרך – בלי גלישה מהעמוד ובלי עמוד ריק.
 * 5. כיתות אחרות לא רואות את הנושאים. */
'use strict';
const H = require('../lib/harness.js');
const quick = process.argv.includes('--quick');
const R = H.reporter('פעולות בעשרוניים – ממשק, משחקים והדפסה');
const ST = { local: { 'math-role': 's', 'dop-still': '1' }, session: { 'math-noname': '1' } };

async function autoplay(p, sk) {
  await p.evaluate(k => dopGameOpen(k, ''), sk);
  let last = '', stuck = 0;
  for (let it = 0; it < 1200; it++) {
    const st = await p.evaluate(() => {
      const dg = document.getElementById('dg'); if (!dg) return 'gone';
      const P = dg.dopP, clk = s => { const e = dg.querySelector(s); if (e && !e.disabled) { e.click(); return true; } return false; };
      if (dg.querySelector('#dogAgain')) return 'final';
      if (clk('#dogStart') || clk('#dogNext') || clk('#dogNs') || clk('#dogPl')) return 'nav';
      const inp = dg.querySelector('#dogIn');
      if (inp && !inp.disabled) {
        const lbl = inp.getAttribute('aria-label');
        inp.value = lbl === 'מספר משבצות' ? String(Math.round(Number(P.a) * 10) * Math.round(Number(P.b) * 10)) : lbl === 'מכפלה בלי נקודה' ? P.int.prod : P.ans;
        clk('#dogCk'); return 'in';
      }
      const gaps = [...dg.querySelectorAll('.dpt [data-g]')];
      if (gaps.length && !dg.querySelector('.dpt-hop')) { gaps[(dg._g = (dg._g || 0) + 1) % gaps.length].click(); return 'gap'; }
      const opt = [...dg.querySelectorAll('.dog-opt')].find(o => !o.disabled && !o.classList.contains('ok') && !o.classList.contains('bad'));
      if (opt) { opt.click(); return 'opt'; }
      const card = dg.querySelector('.dog-card');
      if (card) { card.click(); dg.querySelectorAll('.bin')[(dg._b = (dg._b || 0) + 1) % 2].click(); return 'bin'; }
      if (clk('#dogTog')) return 'tog';
      const keys = [...dg.querySelectorAll('.dpad:not(.dec) [data-d]')];
      if (keys.length) { keys[(dg._k = (dg._k || 0) + 1) % keys.length].click(); return 'key'; }
      return 'idle';
    });
    if (st === 'final') return true;
    if (st === 'gone') return false;
    const t = await p.evaluate(() => (document.querySelector('.dog-bub') || {}).textContent || '');
    stuck = t === last && st === 'idle' ? stuck + 1 : 0; last = t;
    if (stuck > 20) { R.fail(`משחק ${sk} נתקע: ${t.slice(0, 120)}`); return false; }
    await p.waitForTimeout(st === 'nav' ? 80 : 30);
  }
  R.fail(`משחק ${sk} לא הגיע לסיום`); return false;
}

(async () => {
  const srv = await H.serve(), b = await H.browser();
  for (const W of quick ? [1280] : [1280, 390]) {
    const ctx = await H.context(b, { width: W, height: W > 500 ? 900 : 844, mobile: W < 500, touch: W < 500, storage: ST });
    const p = await H.page(ctx);
    await p.goto(srv.url + '/math6.html?grade=6&old'); await p.waitForTimeout(700);
    const r = await p.evaluate(n => {
      const out = { ids: Object.keys(DOP_SK), cat: Object.keys(DOP_SK).every(id => CAT_OF[id] === 'dec' && SIDE_TOPICS.some(t => t.id === id) && catTopics('dec').some(t => t.id === id)), exit: typeof allCatTopics === 'function' ? Object.keys(DOP_SK).every(id => allCatTopics().some(t => t.id === id)) : true, bad: [] };
      for (const id of out.ids) for (const lv of [1, 2, 3]) for (let i = 0; i < n; i++) {
        let q; try { q = pick(TOPIC[id].levels[lv])(); } catch (e) { out.bad.push(`${id} ר${lv}: שגיאה ${e.message}`); continue; }
        try { const ok = check(q, q.type === 'choice' ? q.ans : String(q.ans)); if (!ok || ok.ok === false) out.bad.push(`${id} ר${lv}: התשובה לא מתקבלת – ${(q.text || '').replace(/<[^>]+>/g, '').slice(0, 60)}`); } catch (e) { out.bad.push(`${id}: check ${e.message}`); }
        if (/undefined|NaN|\[object/.test((q.text || '') + (q.fig || '') + (q.exp || '') + (q.hint || '') + JSON.stringify(q.choices || ''))) out.bad.push(`${id} ר${lv}: טקסט פגום`);
        if (q.type === 'num' && (q.traps || []).some(t => Math.abs(t.v - q.ans) < 1e-9)) out.bad.push(`${id} ר${lv}: מסיח ששווה לתשובה`);
      }
      for (const id of out.ids) for (const lv of [1, 2, 3]) { try { const q = TOPIC[id].concept(lv); if (!q || !q.text) out.bad.push(`${id}: שאלת הבנה ריקה`); } catch (e) { out.bad.push(`${id}: שאלת הבנה ${e.message}`); } }
      return out;
    }, quick ? 25 : 120);
    if (W > 500) {
      R.ok(r.ids.length === 6, `צריכים להיות 6 נושאים, יש ${r.ids.length}`);
      R.ok(r.cat, 'הנושאים לא בקטגוריית העשרוניים');
      R.ok(r.exit, 'הנושאים לא בכרטיס היציאה / מבדקי ההצלחה (allCatTopics)');
      r.bad.forEach(m => R.fail(m, m.split(':')[0]));
      R.note(`שאלות: ${r.ids.length * 3 * (quick ? 25 : 120)} נבדקו ב-check() של האתר`);
    }
    for (const id of r.ids) {
      await p.evaluate(i => topicHome(i), id);
      R.ok(!!(await p.$('#tpDopGame')), `${id}: אין כפתור משחק בדף הנושא`);
      const n = await p.evaluate(i => LESSONS[i].cards.length, id);
      for (let k = 0; k < n; k++) {
        await p.evaluate(([i, k]) => startLesson(i, k), [id, k]);
        for (let c = 0; c < 3; c++) { const nx = await p.$('.dpl-next:not([disabled])'); if (nx) { await nx.click(); await p.waitForTimeout(60); } }
      }
    }
    const games = quick ? ['addV', 'conv'] : ['addV', 'subV', 'addH', 'subH', 'mul', 'conv'];
    if (W > 500) { // פריטה: כל עמודה שנפרטה מראה את ה-10 (גם כשהאפס הושלם בעצמו) וכל עמודת ביניים מראה 9
      const bad = await p.evaluate(async n => {
        const out = []; const div = document.createElement('div'); document.body.appendChild(div);
        const run = async (nums, tag) => {
          const B = DOPU.board(div, nums, '-', { mode: 'solve' });
          for (let g = 0; g < 40 && !B.state().done; g++) await B.help();
          const L = DOP.vlay(nums, '-'), want = L.ten.filter(Boolean).length, got = div.querySelectorAll('.c.chg i').length;
          if (want !== got) out.push(`${tag} ${nums.join(' − ')}: ${want} פריטות, מוצגות ${got}`);
          div.querySelectorAll('.c.chg').forEach(c => { if (/NaN|undefined/.test(c.textContent)) out.push(`${tag} ${nums.join(' − ')}: טקסט פגום`); });
          const T = B.state().top; // כל ספרה שהשתנתה בפריטה: מחוקה + הערך החדש (10 בעמודה שפרטה, 9 בעמודות הביניים)
          div.querySelectorAll('.c.chg').forEach(c => { const k = Number(c.dataset.top), got = c.querySelector('b').textContent, exp = B.state().ten[k] ? '1' + (T[k] - 10) : String(T[k]); if (!c.querySelector('s') || got !== exp) out.push(`${tag} ${nums.join(' − ')} עמודה ${k}: מוצג "${got}" במקום "${exp}"`); });
        };
        await run(['28.8', '15.94'], 'מקרה איריס');
        for (const [a, b] of [['3', '0.45'], ['5.2', '1.375'], ['40', '12.5'], ['6.007', '2.9'], ['10', '0.001']]) await run([a, b], 'אפסים');
        for (let i = 0; i < n; i++) for (const lv of [1, 2, 3]) { const P = DOP.make('subV', lv); await run([P.a, P.b], 'מחולל ר' + lv); }
        return out;
      }, quick ? 20 : 80);
      bad.slice(0, 8).forEach(m => R.fail(`פריטה: ${m}`));
      R.ok(!bad.length, 'הצגת הפריטה');
    }
    if (W > 500) { // רכבת התחנות, "משלם שלם": קופצים אחורה (−1) ואז קדימה; ולמורה – דילוג על שלב/משימה והצגת פתרון
      await p.evaluate(() => { window.teacherOn = () => true; dopGameOpen('subH', ''); });
      await p.click('#dogStart'); await p.waitForTimeout(100);
      R.ok(!!(await p.$('#dogTStage')), 'אין כפתורי מורה (דילוג) במשחק');
      await p.click('#dogTStage'); await p.waitForTimeout(300);
      const fam = await p.evaluate(() => document.getElementById('dg').dopP.fam);
      R.ok(fam === 'wholeMinus', `אחרי דילוג על שלב צריך להגיע לשלב 2 (משלם שלם), התקבל ${fam}`);
      await p.click('#dogTSol'); R.ok(/הפתרון/.test(await p.$eval('.dog-bub', e => e.textContent)), 'הצגת הפתרון (מורה) לא עובדת');
      for (let i = 0; i < 6 && !(await p.$('.dog-opt.ok')); i++) { const o = await p.$('.dog-opt:not(.bad):not(.ok):not([disabled])'); if (o) await o.click(); await p.waitForTimeout(40); }
      await p.waitForTimeout(2500);
      const svg = await p.$eval('.dog-line', e => e.textContent);
      R.ok(/[−-]\s?1/.test(svg), `בשלב "משלם שלם" לא מוצגת קפיצה אחורה של 1: ${svg.slice(0, 100)}`);
      await p.click('#dogTSkip'); await p.waitForTimeout(200);
      await p.evaluate(() => { delete window.teacherOn; });
    }
    for (const sk of games) R.ok(await autoplay(p, sk), `משחק ${sk} (${W}px) לא הסתיים`);
    await p.evaluate(() => dopHub('games'));
    R.ok((await p.$$('.dog-hc')).length === 6, 'מרכז המשחקים: לא 6 כרטיסים');
    R.ok(!p.errors.length, `שגיאות בדף (${W}px): ${p.errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // הדפסה
  {
    const ctx = await H.context(b, { width: 1280, storage: { local: { 'math-role': 's' }, session: { 'math-noname': '1', 'math-pk': 'dopcard' } } });
    const p = await H.page(ctx);
    await p.goto(srv.url + '/math6.html?print&grade=6#dop'); await p.waitForTimeout(900);
    R.ok(!!(await p.$('#dppGo')), 'כרטיס ההדפסה של פעולות בעשרוניים לא נפתח');
    const bad = await p.evaluate(q => {
      const out = document.getElementById('wsout'), bad = [];
      for (const sk of DOP.ORDER) for (const cfg of [{ product: 'sheet', lv: 1 }, { product: 'sheet', lv: 2 }, { product: 'sheet', lv: 3 }, { product: 'booklet' }]) for (const key of q ? ['steps'] : ['ans', 'steps', 'none']) for (const n of q ? [12] : [6, 12, 24]) {
        DOPP.build(out, Object.assign({ skills: [sk], n, key, bw: key === 'none' }, cfg));
        const tag = `${sk} ${cfg.product}${cfg.lv || ''} ${key} ${n}`;
        out.querySelectorAll('.dpp-bd').forEach(bd => { if (bd.scrollHeight > bd.clientHeight + 1) bad.push(`${tag}: גולש מהעמוד`); if (!bd.children.length) bad.push(`${tag}: עמוד ריק`); });
        if (/undefined|NaN|\[object/.test(out.innerText)) bad.push(`${tag}: טקסט פגום`);
        const nIt = out.querySelectorAll('.dpp-page:not(.dpp-sol) .it').length; if (nIt < n * 0.9) bad.push(`${tag}: רק ${nIt} תרגילים`);
        if (key !== 'none' && out.querySelectorAll('.dpp-sol .dpp-k').length !== nIt) bad.push(`${tag}: דף התשובות לא תואם`);
      }
      DOPP.build(out, { skills: ['addV', 'mul', 'conv'], product: 'booklet', n: 18, key: 'steps', bw: true });
      out.querySelectorAll('.dpp-bd').forEach(bd => { if (bd.scrollHeight > bd.clientHeight + 1) bad.push('חוברת משולבת: גולש'); });
      return bad;
    }, quick);
    bad.forEach(m => R.fail(m, m.split(':')[1]));
    R.ok(!p.errors.length, `שגיאות בדף ההדפסה: ${p.errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // כיתות אחרות – בלי הנושאים
  {
    const ctx = await H.context(b, { storage: ST }); const p = await H.page(ctx);
    await p.goto(srv.url + '/math6.html?grade=5&old'); await p.waitForTimeout(500);
    R.ok(await p.evaluate(() => !SIDE_TOPICS.some(t => /^dop/.test(t.id)) && !Object.keys(DOP_SK).length), 'בכיתה ה\' מופיעים נושאי פעולות בעשרוניים');
    await ctx.close();
  }
  await b.close(); srv.close();
  const res = R.done();
  process.exit(res.fails ? 1 : 0);
})();
