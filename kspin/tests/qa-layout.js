// בדיקת כפולות במעגלים: לכל לוח (2..10) ורמה – המספרים 1..N בדיוק פעם אחת, המטרות = כל הכפולות בטווח (חישוב בלתי תלוי),
// בלי חפיפה ובתוך הלוח בכל זווית סיבוב (דגימה של זמנים רבים), ובכל משחק סידור אחר.
const K = require('../layout.js');
let bad = 0; const fail = m => { bad++; if (bad < 12) console.log('✗', m); };
let seed = 987654; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const N_RUNS = +(process.argv[2] || 300);
const exp = (t, lv) => { const top = lv === 'practice' ? 10 * t : 60, a = []; for (let i = 1; i <= top; i++) if (i % t === 0) a.push(i); return a; }; // בלי להשתמש במחולל
for (const lv of ['practice', 'extended']) for (const t of K.TABLES) {
  let prev = '', same = 0, minD = 1e9, R0 = 0;
  for (let g = 0; g < N_RUNS; g++) {
    const G = K.make(t, lv, rnd), top = lv === 'practice' ? 10 * t : 60;
    R0 = G.R;
    const ex = exp(t, lv), want = Math.min(top, Math.max(lv === 'practice' ? 30 : 36, ex.length + 6)); // תקרה לפי החלטת איריס 8.12
    if (G.N !== want || G.nodes.length !== want) fail(`${t}/${lv}: כמות ${G.nodes.length} במקום ${want}`);
    const seen = new Set(G.nodes.map(n => n.n));
    if (seen.size !== want) fail(`${t}/${lv}: כפילות`);
    for (const n of seen) if (n < 1 || n > top) fail(`${t}/${lv}: ${n} מחוץ לטווח`);
    for (const m of ex) if (!seen.has(m)) fail(`${t}/${lv}: חסרה כפולה ${m}`);
    if (seen.size - ex.length < Math.min(6, top - ex.length)) fail(`${t}/${lv}: מעט מסיחים`);
    if (G.nodes.some(n => !seen.has(n.n))) fail('צומת לא תקין');
    if (JSON.stringify(G.targets) !== JSON.stringify(exp(t, lv))) fail(`${t}/${lv}: מטרות ${G.targets} ≠ ${exp(t, lv)}`);
    if (lv === 'practice' && G.targets.length !== 10) fail(`${t}/${lv}: ${G.targets.length} מטרות במקום 10`);
    if (lv === 'practice' && G.targets[G.targets.length - 1] !== 10 * t) fail(`${t}: המטרה האחרונה`);
    if (G.R < 20) fail(`${t}/${lv}: עיגול קטן מדי R=${G.R}`);
    // כל מעגל מסתובב בכיוון הפוך מהסמוך אליו
    G.rings.forEach((r, i) => { if (i && Math.sign(r.omega) === Math.sign(G.rings[i - 1].omega)) fail('כיוון זהה במעגלים סמוכים'); if (!r.omega) fail('מעגל עומד'); });
    for (const tm of [0, 1.7, 9.3, 17, 31.4, 45, 59.9, 77, 120.5, 211, 333]) {
      const P = G.nodes.map(n => ({ n: n.n, ...K.at(n, G.rings[n.ring], tm) }));
      for (let i = 0; i < P.length; i++) {
        const a = P[i];
        if (a.x - G.R < 0 || a.x + G.R > K.SIZE || a.y - G.R < 0 || a.y + G.R > K.SIZE) fail(`${t}/${lv}: מחוץ ללוח ${a.n}`);
        for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(a.x - P[j].x, a.y - P[j].y); minD = Math.min(minD, d - 2 * G.R); if (d < 2 * G.R + 4) fail(`${t}/${lv}: חפיפה ${a.n}/${P[j].n} d=${d.toFixed(1)} t=${tm}`); }
      }
    }
    const sig = G.nodes.map(n => n.n).join(','); if (sig === prev) same++; prev = sig;
  }
  if (same) fail(`${t}/${lv}: אותו סידור פעמיים ברצף`);
  console.log(`  לוח ${t} ${lv}: R=${R0}, מרווח מינימלי בין עיגולים ${minD.toFixed(1)}`);
}
console.log(bad ? `כפולות במעגלים: ${bad} כשלים` : 'כפולות במעגלים: 9 לוחות × 2 רמות – מספרים, מטרות, בלי חפיפה בשום זווית ✓');
process.exit(bad ? 1 : 0);
