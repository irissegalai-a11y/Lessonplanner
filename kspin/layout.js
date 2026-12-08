/* כפולות במעגלים – לוגיקה טהורה (בלי DOM; עובדת גם ב-node לבדיקות).
   לוח עגול 600×600 עם מעגלים קונצנטריים. המספרים 1..N מפוזרים על המעגלים בערבוב חדש בכל משחק.
   כל מעגל מסתובב כיחידה, ולכן המרחק בין מספרים באותו מעגל לא משתנה; המרווח בין מעגלים (≥ 2R+GAP_R)
   מבטיח שמספרים ממעגלים שונים לא נוגעים זה בזה בשום זווית – בלי חפיפה בזמן הסיבוב. */
(function (root) {
  'use strict';
  const SIZE = 600, CX = 300, CY = 300;
  const EDGE = 8;        // שוליים בין העיגול החיצוני לשפת הלוח
  const GAP_IN = 8;      // מרווח מינימלי בין שני מספרים סמוכים על אותו מעגל
  const GAP_R = 8;       // מרווח מינימלי בין שני מעגלים
  const R_MAX = 40, R_MIN = 16;
  const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const LEVELS = {
    practice: { id: 'practice', name: 'תרגול לוח הכפל', top: t => t * 10 },   // 1 עד המכפלה העשירית
    extended: { id: 'extended', name: 'אתגר מורחב עד 60', top: () => 60 }     // 1 עד 60
  };
  const TIMES = [30, 60, 90];
  const BOARD_MAX = 30;  // כמה מספרים לכל היותר על הלוח (איריס 8.12: בלוח 8 עם 80 מספרים קשה למצוא)
  const EXT_MAX = 36;    // באתגר המורחב – מעט יותר, כי ללוח 2 יש 30 כפולות
  const MIN_DISTRACT = 6;
  // כמה מספרים על הלוח: כל הכפולות + מסיחים מהטווח, בלי לעבור את התקרה (ובלי יותר מהטווח עצמו)
  const countOf = (table, level) => {
    const top = rangeTop(table, level), tg = Math.floor(top / table);
    const cap = level === 'extended' ? EXT_MAX : BOARD_MAX;
    return Math.min(top, Math.max(cap, tg + MIN_DISTRACT));
  };

  // האחרון הוא המספר הגדול ביותר בלוח
  const rangeTop = (table, level) => LEVELS[level].top(table);
  // כל הכפולות החיוביות של table בטווח 1..top (t, 2t, 3t…)
  function targetsOf(table, level) {
    const top = rangeTop(table, level), out = [];
    for (let m = table; m <= top; m += table) out.push(m);
    return out;
  }

  // מעגלים לפי רדיוס עיגול R: מהחיצוני פנימה; כל מעגל עם תפוסה מרבית (מספרים ברווח ≥ GAP_IN)
  function ringsFor(R) {
    const rmax = SIZE / 2 - R - EDGE, step = 2 * R + GAP_R, rings = [];
    for (let r = rmax; r > 0; r -= step) {
      const s = (R + GAP_IN / 2) / r;
      if (s >= 1) break;
      const cap = Math.floor(Math.PI / Math.asin(s) + 1e-9);
      if (cap >= 3) rings.push({ r: +r.toFixed(2), cap });
    }
    return rings;
  }
  // הגדול ביותר R שעדיין מכיל N מספרים
  function configFor(N) {
    for (let R = R_MAX; R >= R_MIN; R--) {
      const rings = ringsFor(R), total = rings.reduce((a, x) => a + x.cap, 0);
      if (total >= N) return { R, rings, total };
    }
    throw new Error('לוח צפוף מדי: ' + N);
  }
  // פיזור N מספרים על המעגלים לפי התפוסה (צפיפות אחידה), בלי לעבור את התפוסה
  function distribute(N, rings) {
    const total = rings.reduce((a, x) => a + x.cap, 0);
    const n = rings.map(x => Math.floor(N * x.cap / total));
    let left = N - n.reduce((a, b) => a + b, 0);
    const order = rings.map((x, i) => ({ i, f: N * x.cap / total - n[i] })).sort((a, b) => b.f - a.f);
    for (let k = 0; left > 0 && k < 10 * rings.length; k++) { const i = order[k % order.length].i; if (n[i] < rings[i].cap) { n[i]++; left--; } }
    if (left) throw new Error('פיזור נכשל');
    return n;
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // כיוון ומהירות זוויתית (מעלות לשנייה) לכל מעגל: לסירוגין, בקצב רגוע שמשתנה בין מעגלים
  const OMEGA = [6, 8, 5, 7, 9, 6];
  const omegaOf = ri => (ri % 2 ? -1 : 1) * OMEGA[ri % OMEGA.length];

  // מחזיר {N, R, rings:[{r, n, omega}], nodes:[{n, ring, a0, r, x, y}], targets}
  function make(table, level, rnd) {
    rnd = rnd || Math.random;
    if (!TABLES.includes(table)) throw new Error('לוח כפל לא נתמך: ' + table);
    if (!LEVELS[level]) throw new Error('רמה לא נתמכת: ' + level);
    const N = countOf(table, level), cfg = configFor(N), cnt = distribute(N, cfg.rings);
    const used = [];
    cfg.rings.forEach((rg, i) => { if (cnt[i] > 0) used.push({ r: rg.r, n: cnt[i], omega: 0 }); });
    used.forEach((rg, i) => { rg.omega = omegaOf(i); });
    // כל הכפולות + מסיחים אקראיים (לא כפולות) מהטווח 1..top, בערבוב חדש בכל משחק
    const tg = targetsOf(table, level), top = rangeTop(table, level), pool = [];
    for (let i = 1; i <= top; i++) if (i % table) pool.push(i);
    const nums = tg.concat(shuffle(pool, rnd).slice(0, N - tg.length));
    shuffle(nums, rnd);
    const nodes = []; let k = 0;
    used.forEach((rg, ri) => {
      const off = rnd() * 2 * Math.PI;
      for (let j = 0; j < rg.n; j++) {
        const a0 = off + (2 * Math.PI * j) / rg.n;
        nodes.push({ n: nums[k++], ring: ri, a0, r: rg.r, x: CX + rg.r * Math.cos(a0), y: CY + rg.r * Math.sin(a0) });
      }
    });
    return { N, R: cfg.R, rings: used, nodes, table, level, targets: targetsOf(table, level) };
  }
  // מיקום של צומת אחרי t שניות של סיבוב
  function at(node, ringInfo, t) {
    const a = node.a0 + ringInfo.omega * t * Math.PI / 180;
    return { x: CX + node.r * Math.cos(a), y: CY + node.r * Math.sin(a) };
  }
  root.KSPIN = { SIZE, CX, CY, EDGE, GAP_IN, GAP_R, TABLES, LEVELS, TIMES, targetsOf, rangeTop, countOf, configFor, ringsFor, make, at, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.KSPIN;
})(typeof window !== 'undefined' ? window : globalThis);
