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
// דף 1 – נרות
const tri = n => n * (n + 1) / 2, withSh = n => tri(n) + n;
ok(withSh(8) === 44 && withSh(10) === 65 && withSh(12) === 90 && withSh(16) === 152 && withSh(13) === 104, 's1 totals');
ok(![...Array(40).keys()].some(n => withSh(n) === 100), 's1 no holiday of 100');
let best = [1e9]; const need = 38 * 44; for (let b = 0; b <= 20; b++) { const a = Math.max(0, Math.ceil((need - 100 * b) / 44)); const c = 25 * b + 12 * a; if (c < best[0]) best = [c, b, a]; }
ok(best.join() === '423,15,4', 's1 cheapest purchase ' + best.join());
const cumH = [], cumS = []; for (let k = 1, h = 0, sh = 0; k <= 8; k++) { h += k; sh += 9 - k; cumH.push(h); cumS.push(sh); }
ok(cumH.findIndex(x => x > 18) === 5 && cumS.findIndex(x => x > 18) === 2 && cumS.join() === '8,15,21,26,30,33,35,36', 's1 Hillel/Shammai');
// דף 2 – שמן (בשברים)
const add2 = (a, b) => F(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
ok(eq(mul([44, 1], [1, 20]), [11, 5]) && eq(div([3, 2], [1, 20]), [30, 1]) && eq(mul([44, 1], [1, 40]), [11, 10]), 's2 totals');
const nightsFor = (cups, perNight) => { let n = 0, used = 0; while (used + perNight(n + 1) <= cups) { n++; used += perNight(n); } return [n, cups - used]; };
ok(nightsFor(30, n => n + 1).join() === '6,3' && nightsFor(60, n => 2 * (n + 1)).join() === '6,6' && nightsFor(24, n => n + 1).join() === '5,4' && nightsFor(12, n => n + 1).join() === '3,3', 's2 nights');
ok(eq(add2(mul([3, 1], [3, 4]), [-11, 5]), [1, 20]) && eq(add2([3, 4], [-1, 2]), [1, 4]) && eq(mul([7, 1], [3, 4]), [21, 4]), 's2 jugs/left/miracle');
ok(eq(div(div([3, 2], [44, 1]), [1, 40]), [15, 11]) && Math.round(15 / 11 * 30) === 41, 's2 burn time');
// דף 4 – יריד (באגורות)
ok(12 * 420 === 5040 && 5 * 890 - 4000 === 450 && 5000 - (990 * 2 + 1500) === 1520, 's4 L1');
ok(30 * 600 - 5 * 2400 === 6000 && 6 * 350 === 2100 && 9 * 280 === 2520, 's4 L2');
ok([...Array(30).keys()].find(n => n * 200 >= 2750) === 14, 's4 break-even 14');
ok([...Array(30).keys()].find(n => n * 420 > 5200) === 13, 's4 pack from 13');
ok(12000 + 3000 + 4000 + 990 <= 20000, 's4 budget sample');
// דף 5 – סביבון (חצי במספר אי-זוגי: לוקחים את החצי הקטן)
const spin = (pot, seq) => seq.reduce((p, c) => c === 'ה' ? p - Math.floor(p / 2) : c === 'פ' ? p + 1 : c === 'ג' ? 0 : p, pot);
ok(spin(20, ['ה', 'פ', 'פ', 'ה']) === 6, 's5 pot 6');
const seqs = []; for (const a of 'הפ') for (const b of 'הפ') for (const c of 'הפ') seqs.push([a + b + c, spin(24, [a, b, c])]);
seqs.sort((x, y) => x[1] - y[1]); ok(seqs[0].join() === 'ההה,3' && seqs[7].join() === 'פפפ,27' && seqs[1][1] > 3 && seqs[6][1] < 27, 's5 extremes unique');
const gm = { נ: 50, ס: 60, ג: 3, ד: 4, ו: 6, ל: 30, ה: 5, י: 10, פ: 80, ש: 300, מ: 40, ם: 40, ח: 8, כ: 20, ר: 200 };
const gem = w => [...w.replace(/ /g, '')].reduce((a, c) => a + gm[c], 0);
ok(gem('נגהפ') === 138 && gem('נגהש') === 358 && gem('נס גדול היה פה') === 258 && gem('נס גדול היה שם') === 513, 's5 gematria');
ok(12 + 14 + 17 + 17 === 60 && 60 / 5 === 12, 's5 missing data');
// דף 8 – חידות: חיפוש מלא
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x, ...p]));
const c4 = perms(['W', 'B', 'R', 'Y']).filter(p => p[0] === 'W' && p[3] === 'Y' && p.indexOf('B') < p.indexOf('R'));
ok(c4.length === 1 && c4[0].join('') === 'WBRY', 's8 4 candles unique');
const c8 = new Set(perms(['B', 'B', 'R', 'R', 'W', 'W', 'Y', 'Y']).map(p => p.join(''))); const ok8 = [...c8].filter(p => {
  const b = [...p].map((c, i) => c === 'B' ? i : -1).filter(i => i >= 0), r = [...p].map((c, i) => c === 'R' ? i : -1).filter(i => i >= 0);
  return b[1] - b[0] === 1 && p[0] === 'Y' && p[3] === 'W' && p[7] === 'W' && r[1] - r[0] === 5; });
ok(ok8.length === 1 && ok8[0] === 'YRYWBBRW', 's8 8 candles unique ' + ok8.join());
const K = ['נועה', 'איתי', 'שירה', 'דן'], GF = ['סביבון', 'מטבעות', 'סופגניות', 'חנוכייה'];
const lg = []; for (const gp of perms([0, 1, 2, 3])) for (const np of perms([1, 2, 3, 4])) {
  const gi = k => GF[gp[K.indexOf(k)]], ni = k => np[K.indexOf(k)], who = g => K[gp.indexOf(GF.indexOf(g))];
  if (ni('נועה') !== ni(who('חנוכייה')) + 1) continue; if (['סביבון', 'מטבעות'].includes(gi('דן'))) continue; if (ni(who('סופגניות')) !== 4) continue;
  if (ni('איתי') !== 1) continue; if (!(ni('דן') < ni('שירה'))) continue; if (gi('נועה') === 'מטבעות') continue; lg.push(K.map(k => gi(k) + ni(k)).join()); }
ok(lg.length === 1 && lg[0] === 'סביבון3,מטבעות1,סופגניות4,חנוכייה2', 's8 logic grid unique ' + lg.join('|'));
let st = [8, 0, 0]; const cap = [8, 5, 3]; const pour = (s, a, b) => { const x = s.slice(), q = Math.min(x[a], cap[b] - x[b]); x[a] -= q; x[b] += q; return x; };
[[0, 1], [1, 2], [2, 0], [1, 2], [0, 1], [1, 2], [2, 0]].forEach(([a, b]) => (st = pour(st, a, b))); ok(st.join() === '4,4,0', 's8 jugs 7 steps');
let ways = 0; for (let a = 2; a <= 12; a++) for (let b = 2; b <= a; b++) { const c = 12 - a - b; if (c >= 2 && c <= b) ways++; } ok(ways === 7, 's8 coin ways 7');
ok(20 + 30 + 60 === 110 && 30 === 20 + 10 && 60 === 20 + 30 + 10, 's8 money');
ok(44 / 4 + 110 / 2 === 66 && (110 * 2 + 44) / 4 === 66 && 8 * 88 / (8 + 8) === 44 && 44 / 4 + 110 === 121, 's8 expressions');
ok(gem('חנוכה'.replace('ו', 'ו')) === 89 && gem('נר') === 250 && gem('נס') === 110, 's8 gematria');
// לוח הבחירה – תשובות המרכז
ok([4, 11, 45, 10, 8, 8, 250, 24].reduce((a, b) => a + b) === 360 && 44 / 4 === 11 && 4 * 2.5 === 10 && 40 / 5 === 8, 'board answers sum 360');
console.log(fails ? fails + ' FAILED' : 'all math checks passed');
process.exit(fails ? 1 : 0);
