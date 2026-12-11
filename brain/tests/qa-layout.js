// בדיקת אתגר המוח: כל המספרים 2..60 בדיוק פעם אחת, בלי חפיפה, בתוך הלוח, ובכל משחק סידור אחר.
const B = require('../layout.js');
let bad = 0; const fail = m => { bad++; if (bad < 10) console.log('✗', m); };
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
for (const LAST of B.COUNTS) {
const N = 2000; let prev = '', same = 0, firstPos = new Map();
for (let g = 0; g < N; g++) {
  const nodes = B.make(rnd, LAST);
  if (nodes.length !== LAST - 1) fail('כמות ' + nodes.length);
  const seen = new Set(nodes.map(n => n.n));
  for (let i = 2; i <= LAST; i++) if (!seen.has(i)) fail('חסר ' + i);
  if (seen.size !== LAST - 1) fail('כפילות');
  const all = [...nodes, { n: 1, x: B.CX, y: B.CY, c: 1 }];
  for (let i = 0; i < all.length; i++) {
    const a = all[i], ra = a.c ? B.CENTER_R : B.cfg(LAST).nodeR;
    if (a.x - ra < 0 || a.x + ra > B.SIZE || a.y - ra < 0 || a.y + ra > B.SIZE) fail('מחוץ ללוח ' + a.n);
    for (let j = i + 1; j < all.length; j++) {
      const b = all[j], rb = b.c ? B.CENTER_R : B.cfg(LAST).nodeR;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < ra + rb + 6) fail(`חפיפה ${a.n}/${b.n} d=${d.toFixed(1)}`);
    }
  }
  const sig = nodes.map(n => n.n).join(',');
  if (sig === prev) same++; prev = sig;
  const p = nodes.find(n => n.n === 2); firstPos.set(Math.round(p.x / 40) + ',' + Math.round(p.y / 40), 1);
}
if (same) fail('אותו סידור פעמיים ברצף: ' + same);
if (firstPos.size < (LAST < 30 ? 15 : 30)) fail('המספר 2 כמעט תמיד באותו מקום: ' + firstPos.size);
console.log('  עד ' + LAST + ': ' + N + ' לוחות נבדקו');
}
console.log(bad ? `אתגר המוח: ${bad} כשלים` : 'אתגר המוח: 4 כמויות – כל המספרים, בלי חפיפה, בתוך הלוח ✓');
process.exit(bad ? 1 : 0);
