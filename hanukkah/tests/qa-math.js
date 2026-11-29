/* בדיקה בלתי תלויה של החישובים בדפי הדוגמה (לא קוראת את התוכן – מחשבת מחדש מהנתונים) */
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('✗', msg); } };
const g = (a, b) => b ? g(b, a % b) : a, F = (n, d) => { const k = g(Math.abs(n), Math.abs(d)); return [n / k, d / k]; };
const mul = (a, b) => F(a[0] * b[0], a[1] * b[1]), div = (a, b) => F(a[0] * b[1], a[1] * b[0]), eq = (a, b) => a[0] * b[1] === a[1] * b[0];
// דף 3 – טבלת כמויות
const R = { flour: [3, 4], sugar: [1, 2], water: [3, 2], yeast: [3, 2], eggs: [2, 1], oil: [1, 4], jam: [1, 4], icing: [1, 3] };
const exp = { 12: { flour: [3, 8], sugar: [1, 4], water: [3, 4], eggs: [1, 1], jam: [1, 8], icing: [1, 6], oil: [1, 8] }, 36: { flour: [9, 8], sugar: [3, 4], water: [9, 4], eggs: [3, 1], jam: [3, 8], icing: [1, 2], oil: [3, 8] },
  60: { flour: [15, 8], sugar: [5, 4], water: [15, 4], eggs: [5, 1], jam: [5, 8], icing: [5, 6], oil: [5, 8] }, 72: { flour: [9, 4], sugar: [3, 2], water: [9, 2], eggs: [6, 1], jam: [3, 4], icing: [1, 1], oil: [3, 4] } };
for (const n in exp) for (const k in exp[n]) ok(eq(mul(R[k], F(+n, 24)), exp[n][k]), `s3 ${k} for ${n}`);
// מזווה: כמה מתכונים מכל רכיב, הרכיב המגביל
const P = { flour: [2, 1], sugar: [5, 4], yeast: [4, 1], eggs: [7, 1], jam: [1, 2], icing: [1, 1] };
const t = Object.fromEntries(Object.keys(P).map(k => [k, div(P[k], R[k])]));
const lim = Object.keys(t).sort((a, b) => t[a][0] / t[a][1] - t[b][0] / t[b][1]);
ok(lim[0] === 'jam' && eq(t.jam, [2, 1]) && t[lim[1]][0] / t[lim[1]][1] > 2, 's3 limiting jam = 2 batches, unique');
P.jam = [1, 1]; const t2 = Object.fromEntries(Object.keys(P).map(k => [k, div(P[k], R[k])])); const lim2 = Object.keys(t2).sort((a, b) => t2[a][0] / t2[a][1] - t2[b][0] / t2[b][1]);
ok(lim2[0] === 'sugar' && eq(t2.sugar, [5, 2]) && t2[lim2[1]][0] / t2[lim2[1]][1] > 2.5, 's3 with extra jam: sugar, 2.5 batches (60)');
ok(eq(div([3, 2], [3, 4]), [2, 1]) && eq(div([9, 8], [3, 4]), [3, 2]), 's3 flour → 48 / 36');
ok(eq(F(3, 96), [1, 32]) && eq(mul([1, 32], [90, 1]), [45, 16]) && eq(mul([3, 4], [15, 4]), [45, 16]), 's3 per donut & 90');
ok(eq(mul([11, 2], [3, 4]), [33, 8]) && eq(mul([11, 2], [1, 4]), [11, 8]) && Math.ceil(132 / 8) === 17 && Math.ceil(17 / 2) * 4 <= 45 && 17 * 4 > 45, 's3 party L3');
ok((28 + 30 + 32 + 6) / 24 === 4, 's3 party L2');
// דף 7 – סדר וצפיפות (בשלמים של עשירית-אלפית)
const T = { אורי: 12.5, מאיה: 12.05, נועם: 12.55, שירה: 12.505, איתי: 12.15, תמר: 12.45, יואב: 12.055, גיל: 12.0505 };
const u = v => Math.round(v * 10000), srt = Object.keys(T).sort((a, b) => u(T[a]) - u(T[b]));
ok(srt.join() === 'מאיה,גיל,יואב,איתי,תמר,אורי,שירה,נועם', 's7 order L3');
const diffs = []; for (let i = 1; i < srt.length; i++) diffs.push([u(T[srt[i]]) - u(T[srt[i - 1]]), srt[i - 1] + '-' + srt[i]]);
diffs.sort((a, b) => a[0] - b[0]); ok(diffs[0][1] === 'מאיה-גיל' && diffs[0][0] === 5 && diffs[1][0] > 5, 's7 closest pair unique');
ok(u(12.55) - u(12.505) === 450, 's7 winner margin 0.045');
const trunc = v => Math.floor(u(v) / 100); const seen = {}; Object.keys(T).forEach(k => (seen[trunc(T[k])] = (seen[trunc(T[k])] || []).concat(k)));
ok(Object.values(seen).filter(a => a.length > 1).map(a => a.sort().join()).sort().join('|') === ['אורי,שירה', 'גיל,יואב,מאיה'].join('|'), 's7 old stopwatch ties');
ok(new Set(Object.values(T).map(v => Math.floor(u(v) / 10))).size === 7 && new Set(Object.values(T).map(u)).size === 8, 's7 needs 4 digits');
let cnt = 0, sols = []; for (let k = 125001; k < 125050; k++) { const s = String(k).slice(2); if (s[3] === '0') continue; const d = s.split('').map(Number); if (d.reduce((a, b) => a + b) === 10 && d[2] % 2 === 0) sols.push('12.' + s); }
ok(sols.join() === '12.5005,12.5023,12.5041', 's7 mystery: ' + sols.join());
for (let k = 125001; k < 125100; k++) cnt++; ok(cnt === 99, 's7 up to 4 digits = 99');
// דף 6 – מנסרות
const pr = n => ({ F: n + 2, E: 3 * n, V: 2 * n });
ok(JSON.stringify([3, 4, 5, 6, 8, 10].map(pr)) === JSON.stringify([{ F: 5, E: 9, V: 6 }, { F: 6, E: 12, V: 8 }, { F: 7, E: 15, V: 10 }, { F: 8, E: 18, V: 12 }, { F: 10, E: 24, V: 16 }, { F: 12, E: 30, V: 20 }]), 's6 table');
ok(10 * pr(4).F === 60 && 10 * pr(4).E === 120 && 10 * pr(4).V === 80, 's6 model A totals');
ok((25 - 16) / 9 === 1 && (30 - 19) / 10 === 1.1, 's6 gaps');
const l3 = []; for (let k = 3; k <= 12; k++) for (let b = 3; b <= 30; b++) { const s = 40 - 8 * k - b; if (s >= 3 && new Set([b, k, s]).size === 3) l3.push([b, k, s]); }
ok(l3.length >= 2 && l3.some(x => x.join() === '3,4,5') && l3.some(x => x.join() === '4,3,12'), 's6 L3 challenge solutions exist');
ok(pr(4).V * 1 + 8 * pr(5).V + pr(6).V === 100, 's6 L2 challenge sample');
console.log(fails ? fails + ' FAILED' : 'all math checks passed');
process.exit(fails ? 1 : 0);
