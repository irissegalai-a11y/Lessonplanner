/* אתגר המוח – לוגיקה טהורה (בלי DOM; עובדת גם ב-node לבדיקות).
   לוח עגול 600×600: הספרה 1 במרכז, 2..60 על ארבעה מעגלים קונצנטריים, בכל משחק בסדר אחר. */
(function (root) {
  'use strict';
  const SIZE = 600, CX = 300, CY = 300;
  const NODE_R = 26;          // רדיוס עיגול מספר
  const CENTER_R = 30;        // רדיוס עיגול ה-1
  const RINGS = [{ r: 80, n: 7 }, { r: 140, n: 12 }, { r: 200, n: 17 }, { r: 260, n: 23 }]; // 59 מקומות
  const LAST = 60;

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // מחזיר [{n, x, y, ring}] ל-2..60 + המרכז. rnd = פונקציה ב-[0,1) (לבדיקות עם זרע קבוע)
  function make(rnd) {
    rnd = rnd || Math.random;
    const nums = []; for (let i = 2; i <= LAST; i++) nums.push(i);
    shuffle(nums, rnd);
    const nodes = []; let k = 0;
    RINGS.forEach((ring, ri) => {
      const off = rnd() * 2 * Math.PI; // כל מעגל מסתובב אחרת – גם המיקומים עצמם משתנים
      for (let j = 0; j < ring.n; j++) {
        const a = off + (2 * Math.PI * j) / ring.n;
        nodes.push({ n: nums[k++], x: +(CX + ring.r * Math.cos(a)).toFixed(2), y: +(CY + ring.r * Math.sin(a)).toFixed(2), ring: ri });
      }
    });
    return nodes;
  }
  root.BRAIN = { SIZE, CX, CY, NODE_R, CENTER_R, RINGS, LAST, make, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BRAIN;
})(typeof window !== 'undefined' ? window : globalThis);
