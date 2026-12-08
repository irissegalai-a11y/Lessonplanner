/* אתגר המוח – לוגיקה טהורה (בלי DOM; עובדת גם ב-node לבדיקות).
   לוח עגול 600×600: הספרה 1 במרכז, 2..60 על ארבעה מעגלים קונצנטריים, בכל משחק בסדר אחר. */
(function (root) {
  'use strict';
  const SIZE = 600, CX = 300, CY = 300;
  const NODE_R = 26;          // רדיוס עיגול מספר
  const CENTER_R = 30;        // רדיוס עיגול ה-1
  // כמות המספרים לבחירה (המספר האחרון): פחות מספרים = פחות מעגלים ועיגולים גדולים יותר
  const CONFIGS = {
    20: { nodeR: 32, rings: [{ r: 110, n: 7 }, { r: 220, n: 12 }] },                                   // 19
    30: { nodeR: 30, rings: [{ r: 90, n: 6 }, { r: 170, n: 10 }, { r: 250, n: 13 }] },                  // 29
    40: { nodeR: 28, rings: [{ r: 100, n: 9 }, { r: 180, n: 14 }, { r: 260, n: 16 }] },                 // 39
    60: { nodeR: 26, rings: [{ r: 80, n: 7 }, { r: 140, n: 12 }, { r: 200, n: 17 }, { r: 260, n: 23 }] } // 59
  };
  const COUNTS = [20, 30, 40, 60];
  const RINGS = CONFIGS[60].rings;
  const LAST = 60;
  const cfg = last => CONFIGS[last] || CONFIGS[60];

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // מחזיר [{n, x, y, ring}] ל-2..60 + המרכז. rnd = פונקציה ב-[0,1) (לבדיקות עם זרע קבוע)
  function make(rnd, last) {
    rnd = rnd || Math.random; last = CONFIGS[last] ? last : LAST;
    const nums = []; for (let i = 2; i <= last; i++) nums.push(i);
    shuffle(nums, rnd);
    const nodes = []; let k = 0;
    CONFIGS[last].rings.forEach((ring, ri) => {
      const off = rnd() * 2 * Math.PI; // כל מעגל מסתובב אחרת – גם המיקומים עצמם משתנים
      for (let j = 0; j < ring.n; j++) {
        const a = off + (2 * Math.PI * j) / ring.n;
        nodes.push({ n: nums[k++], x: +(CX + ring.r * Math.cos(a)).toFixed(2), y: +(CY + ring.r * Math.sin(a)).toFixed(2), ring: ri });
      }
    });
    return nodes;
  }
  root.BRAIN = { SIZE, CX, CY, NODE_R, CENTER_R, RINGS, LAST, CONFIGS, COUNTS, cfg, make, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BRAIN;
})(typeof window !== 'undefined' ? window : globalThis);
