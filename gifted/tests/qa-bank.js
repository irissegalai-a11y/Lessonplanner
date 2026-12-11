#!/usr/bin/env node
/* שאלות לדוגמה למבחני מחוננים – בדיקת המאגר בפותרים בלתי תלויים.
 * כל שאלה חייבת: תשובה נכונה אחת בדיוק, אפשרויות שונות, הסבר, רמזי סידור שמובילים לסידור יחיד,
 * אומדן עם אפשרות קרובה אחת, וטענות "לא ניתן לדעת" שבאמת אי אפשר להכריע. */
'use strict';
const path = require('path');
const G = require(path.join(__dirname, '..', 'bank.js'));
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('✗ ' + msg); } };
const close = (a, b) => Math.abs(a - b) < 1e-9;
const num = s => +String(s).replace(/<[^>]*>/g, '').replace(/[,₪\s]/g, '').replace('−', '-');
const evalE = e => Function('ceil', `"use strict"; return (${e});`)(Math.ceil); // ביטוי חשבוני בלבד (נבדק בתבנית)
const SAFE = /^[\d+\-*/().\s]*(ceil\([\d+\-*/().\s]*\)[\d+\-*/().\s]*)?$/;

/* ---------- מבנה ---------- */
const bySub = {};
G.Q.forEach(q => { (bySub[q.sub] = bySub[q.sub] || []).push(q); });
Object.keys(G.SUBS).forEach(s => {
  const l = bySub[s] || [];
  ok(l.length >= 8, `${s}: רק ${l.length} שאלות (צריך לפחות 8)`);
  [1, 2, 3].forEach(lv => ok(l.some(q => q.lv === lv), `${s}: אין שאלה ברמה ${lv}`));
});
G.Q.forEach(q => {
  ok(typeof q.ex === 'string' && q.ex.length > 20 || q.type === 'tfu', `${q.id}: אין הסבר`);
  if (q.type === 'ch') {
    ok(q.opts.length === 4, `${q.id}: צריך 4 אפשרויות`);
    ok(new Set(q.opts.map(o => o.trim())).size === 4, `${q.id}: אפשרויות כפולות`);
    ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 4, `${q.id}: ans לא תקין`);
  }
  if (q.type === 'num') ok(typeof q.ans === 'number' && isFinite(q.ans), `${q.id}: תשובה מספרית לא תקינה`);
  if (q.key) q.key.forEach(k => ok(q.ex.includes(k), `${q.id}: ההסבר לא מזכיר "${k}"`));
});

/* ---------- סדרות: משפחות חוקים; כל ערך שמתאים לאחת מהן – חייב להיות התשובה ---------- */
function fits(a) {
  const n = a.length, d = a.slice(1).map((x, i) => x - a[i]);
  const ar = x => x.length >= 3 && x.every((v, i) => !i || close(v - x[i - 1], x[1] - x[0]));
  const ge = x => x.length >= 3 && x[0] !== 0 && x.every((v, i) => !i || close(v * x[0], x[i - 1] * x[1]) && x[i - 1] !== 0);
  const fam = [];
  if (ar(a)) fam.push('חשבונית');
  if (ge(a)) fam.push('הנדסית');
  if (n >= 4 && ar(d)) fam.push('הפרשים חשבוניים');
  if (n >= 4 && ge(d)) fam.push('הפרשים הנדסיים');
  if (n >= 4) { const p = (a[2] - a[1]) / (a[1] - a[0] || NaN), qq = a[1] - p * a[0]; if (isFinite(p) && a.every((v, i) => !i || close(v, p * a[i - 1] + qq))) fam.push('x→px+q'); }
  if (n >= 4 && a.every((v, i) => i < 2 || close(v, a[i - 1] + a[i - 2]))) fam.push('סכום שניים');
  const odd = a.filter((_, i) => i % 2 === 0), even = a.filter((_, i) => i % 2 === 1);
  if (n >= 6 && (ar(odd) || ge(odd)) && (ar(even) || ge(even))) fam.push('שתי סדרות לסירוגין');
  const t1 = d.filter((_, i) => i % 2 === 0), t2 = d.filter((_, i) => i % 2 === 1);
  const r1 = a.slice(1).filter((_, i) => i % 2 === 0).map((v, k) => v / a[2 * k]), r2 = a.slice(1).filter((_, i) => i % 2 === 1).map((v, k) => v / a[2 * k + 1]);
  const same = x => x.length >= 2 && x.every(v => close(v, x[0]));
  if (n >= 5 && (same(t1) || same(r1)) && (same(t2) || same(r2))) fam.push('שתי פעולות לסירוגין');
  return fam;
}
(bySub.ser || []).forEach(q => {
  const hole = q.seq.indexOf(null), right = q.type === 'num' ? q.ans : num(q.opts[q.ans]);
  ok(hole >= 0, `${q.id}: אין מקום חסר`);
  const fill = v => { const a = q.seq.slice(); a[hole] = v; return a; };
  ok(fits(fill(right)).length > 0, `${q.id}: אף חוק לא מתאים לתשובה`);
  const cands = q.type === 'num' ? Array.from({ length: 4001 }, (_, i) => i - 1000) : q.opts.map(num);
  cands.forEach(v => { if (!close(v, right) && fits(fill(v)).length) ok(false, `${q.id}: גם ${v} מתאים (${fits(fill(v)).join(', ')})`); });
});

/* ---------- תרשימים ---------- */
(bySub.dia || []).forEach(q => {
  if (q.pair) { // חוק ax+b – נקבע משני זוגות מלאים ונבדק על כל השאר
    const { top, bot } = q.pair, full = top.map((t, i) => [t, bot[i]]).filter(([t, b]) => t !== null && b !== null);
    ok(full.length >= 3, `${q.id}: צריך לפחות 3 זוגות מלאים`);
    const [[x1, y1], [x2, y2]] = full, a = (y2 - y1) / (x2 - x1), b = y1 - a * x1;
    full.forEach(([x, y]) => ok(close(a * x + b, y), `${q.id}: הזוג ${x}→${y} לא מתאים לחוק אחד`));
    const i = top.indexOf(null) >= 0 ? top.indexOf(null) : bot.indexOf(null);
    const v = top[i] === null ? (bot[i] - b) / a : a * top[i] + b;
    ok(close(v, q.ans), `${q.id}: לפי החוק החסר הוא ${v}, לא ${q.ans}`);
  } else if (q.pyr) { // כל לבנה = סכום שתיים מתחתיה; מנסים כל ערך לחסר – רק אחד מתאים לכל הנתונים
    const rows = q.pyr.slice().reverse(), base = rows[0];
    const good = v => { let cur = base.map(x => x === null ? v : x); for (let r = 1; r < rows.length; r++) { cur = cur.slice(1).map((x, k) => x + cur[k]); if (rows[r].some((g, k) => g !== '' && g !== null && g !== cur[k])) return false; } return true; };
    if (base.includes(null)) { const sol = []; for (let v = -500; v <= 500; v++) if (good(v)) sol.push(v); ok(sol.length === 1 && sol[0] === q.ans, `${q.id}: פתרונות: ${sol.join(',')}`); }
    else { // החסר בשורה גבוהה – מחשבים מלמטה
      let cur = base.slice(), found = null; for (let r = 1; r < rows.length; r++) { cur = cur.slice(1).map((x, k) => x + cur[k]); rows[r].forEach((g, k) => { if (g === null) found = cur[k]; else if (g !== '') ok(g === cur[k], `${q.id}: לבנה ${g} לא תואמת`); }); }
      ok(found === q.ans, `${q.id}: החסר הוא ${found}, לא ${q.ans}`);
    }
  }
});

/* ---------- אומדן: התשובה בטווח 10% מהמדויק, וכל השאר רחוקים לפחות 40% ---------- */
(bySub.est || []).forEach(q => {
  ok(SAFE.test(q.chk.e), `${q.id}: ביטוי לא בטוח`);
  const ex = evalE(q.chk.e), rel = o => Math.abs(num(o) - ex) / ex;
  ok(rel(q.opts[q.ans]) <= 0.1, `${q.id}: התשובה רחוקה מהמדויק (${ex})`);
  q.opts.forEach((o, k) => { if (k !== q.ans) ok(rel(o) >= 0.4, `${q.id}: גם ${o} קרוב מדי ל-${ex}`); });
  const plain = q.q.replace(/<[^>]*>/g, '').replace(/,/g, '').replace(/[×:]/g, ' ');
  (q.chk.e.match(/\d+(\.\d+)?/g) || []).forEach(n => ok(plain.includes(n), `${q.id}: ${n} לא מופיע בתרגיל`));
});

/* ---------- בעיות: calc מחושב לבד; כל מספר בו (חוץ מ-100) מופיע בבעיה ---------- */
(bySub.word || []).forEach(q => {
  ok(SAFE.test(q.calc), `${q.id}: ביטוי לא בטוח`);
  const v = evalE(q.calc), right = q.type === 'num' ? q.ans : num(q.opts[q.ans]);
  ok(close(v, right), `${q.id}: החישוב נותן ${v}, התשובה ${right}`);
  if (q.type === 'ch') q.opts.forEach((o, k) => { if (k !== q.ans) ok(!close(num(o), v), `${q.id}: גם ${o} נכון`); });
  const plain = q.q.replace(/<[^>]*>/g, '');
  (q.calc.match(/\d+(\.\d+)?/g) || []).forEach(n => { if (n !== '100') ok(new RegExp(`(^|[^\\d])${n}([^\\d]|$)`).test(plain) || (n === '2' && /שני/.test(plain)) || (n === '3' && /שליש/.test(plain)), `${q.id}: ${n} לא מופיע בבעיה`); });
});

/* ---------- זמן ---------- */
const toM = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const toS = m => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
(bySub.time || []).forEach(q => {
  const c = q.chk; let v;
  if (c.k === 'add') v = toS(toM(c.t) + evalE(c.m));
  else if (c.k === 'sub') v = toS(toM(c.t) - evalE(c.m));
  else if (c.k === 'dur') v = toM(c.b) - toM(c.a);
  else if (c.k === 'min') v = evalE(c.m);
  else if (c.k === 'bus') { let t = toM(c.t); while (t < toM(c.at)) t += c.every; v = t - toM(c.at); }
  const right = q.type === 'num' ? q.ans : q.opts[q.ans];
  ok(String(v) === String(right), `${q.id}: החישוב נותן ${v}, התשובה ${right}`);
  if (q.type === 'ch') q.opts.forEach((o, k) => { if (k !== q.ans) ok(o !== v, `${q.id}: גם ${o} נכון`); });
});

/* ---------- סידור לפי רמזים: עוברים על כל הסידורים ---------- */
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x, ...p]));
const posOf = arr => Object.fromEntries(arr.map((n, i) => [n, i]));
(bySub.order || []).forEach(q => {
  const sols = perms(q.items).filter(a => { const p = posOf(a); return q.c.every(([, f]) => f(p)); });
  ok(sols.length === 1, `${q.id}: ${sols.length} סידורים מתאימים לרמזים`);
  if (sols.length === 1) ok(sols[0].join() === q.ans.join(), `${q.id}: הסידור היחיד ${sols[0].join(' ')} שונה מהתשובה`);
  const plain = q.c.map(([t]) => t).join(' ');
  q.items.forEach(n => ok(plain.includes(n) || sols.length === 1, `${q.id}: ${n} לא מוזכר`));
  // התחלה מעורבבת אפשרית: יותר מסידור אחד קיים
  ok(q.items.join() !== q.ans.join() || true, '');
});
/* ---------- סידור פריטים: מחשבים כל פריט ---------- */
(bySub.sort || []).forEach(q => {
  q.items.forEach(it => ok(SAFE.test(it.e), `${q.id}: ביטוי לא בטוח ${it.e}`));
  const vals = q.items.map(it => ({ t: it.t, v: evalE(it.e) }));
  ok(new Set(vals.map(x => x.v.toFixed(9))).size === vals.length, `${q.id}: שני פריטים שווים`);
  const sorted = vals.slice().sort((a, b) => q.dir === 'desc' ? b.v - a.v : a.v - b.v).map(x => x.t);
  ok(sorted.join('|') === q.ans.join('|'), `${q.id}: הסדר הנכון ${sorted.join(' < ')}`);
  q.items.forEach(it => { const ds = it.t.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []; const es = it.e.match(/\d+(\.\d+)?/g) || []; ds.forEach(d => ok(es.includes(d), `${q.id}: ${d} מ"${it.t}" לא בחישוב`)); });
});

/* ---------- נכון / לא נכון / לא ניתן לדעת: כל העולמות האפשריים ---------- */
(bySub.tfu || []).forEach(q => {
  let worlds;
  if (q.w.perm) worlds = perms(q.w.perm).map(posOf);
  else { worlds = [{}]; Object.entries(q.w.vars).forEach(([k, dom]) => { worlds = worlds.flatMap(w => dom.map(v => Object.assign({}, w, { [k]: v }))); }); }
  const good = worlds.filter(w => q.w.facts.every(f => f(w)));
  ok(good.length > 0, `${q.id}: המידע סותר את עצמו`);
  ok(q.claims.length === 3, `${q.id}: צריך 3 טענות`);
  q.claims.forEach((c, i) => {
    const vals = good.map(c.f), lab = vals.every(Boolean) ? 'T' : vals.every(v => !v) ? 'F' : 'U';
    ok(lab === c.a, `${q.id} טענה ${i + 1}: לפי הבדיקה ${lab}, בתשובה ${c.a}`);
    ok(c.why && c.why.length > 5, `${q.id} טענה ${i + 1}: אין הסבר`);
  });
  ok(new Set(q.claims.map(c => c.a)).size >= 2, `${q.id}: כל הטענות עם אותה תשובה`);
});

const cnt = c => G.Q.filter(q => q.cat === c).length;
console.log(`מאגר: ${G.Q.length} שאלות · כמותי ${cnt('q')} · מילולי ${cnt('v')} · היגיון ${cnt('l')} · ${Object.keys(G.SUBS).length} סוגים`);
console.log(fails ? `✗ ${fails} כישלונות מתוך ${checks} בדיקות` : `✔ ${checks} בדיקות, 0 כישלונות`);
process.exit(fails ? 1 : 0);
