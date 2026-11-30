/* בודק מתמטי בלתי תלוי: לא משתמש בשום קוד של האתר.
 * מקבל את נוסח השאלה (HTML) ואת התשובה השמורה, מחלץ מהנוסח מה שאפשר לחשב בעצמו
 * (תרגילים, משוואה עם נעלם, סדרות, ערך ספרה, עיגול, זוגי/אי-זוגי, הגדול/הקטן ביותר, השוואה, ממוצע),
 * מחשב בשברים מדויקים (BigInt) ומשווה. מה שאינו מזוהה – "לא נבדק" (נספר בדוח הכיסוי).
 */
'use strict';

/* ---------- שברים מדויקים ---------- */
const babs = x => (x < 0n ? -x : x);
function bgcd(a, b) { a = babs(a); b = babs(b); while (b) { [a, b] = [b, a % b]; } return a || 1n; }
class Q {
  constructor(n, d = 1n) { if (d === 0n) throw new Error('חלוקה ב-0'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d); this.n = n / g; this.d = d / g; }
  static of(x) {
    if (x instanceof Q) return x;
    if (typeof x === 'bigint') return new Q(x);
    const s = String(x).trim();
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
    if (!m) throw new Error('לא מספר: ' + s);
    const frac = m[3] || '';
    const n = BigInt(m[2] + frac) * (m[1] ? -1n : 1n);
    return new Q(n, 10n ** BigInt(frac.length));
  }
  add(o) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Q(this.n * o.n, this.d * o.d); }
  div(o) { return new Q(this.n * o.d, this.d * o.n); }
  cmp(o) { const x = this.n * o.d - o.n * this.d; return x > 0n ? 1 : x < 0n ? -1 : 0; }
  eq(o) { return this.cmp(o) === 0; }
  num() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
}
// מספר JS (תשובה שמורה) → שבר; עשרוני עד 9 ספרות אחרי הנקודה
function fromNum(v) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  const s = Number(v.toFixed(9)).toString();
  if (/e/.test(s)) return null;
  return Q.of(s);
}

/* ---------- מ-HTML לטקסט מתמטי ---------- */
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&times;': '×', '&minus;': '−', '&divide;': '÷' };
function plain(html) {
  let s = String(html == null ? '' : html);
  s = s.replace(/<svg[\s\S]*?<\/svg>/g, ' ⟨ציור⟩ ');
  s = s.replace(/<span class="box[^"]*">[^<]*<\/span>/g, '?');
  // מספר מעורב: שלם צמוד לשבר
  s = s.replace(/(\d+)\s*<span class="fr"><span>\s*(\d+|\?)\s*<\/span><span>\s*(\d+|\?)\s*<\/span><\/span>/g, ' ⟦$1 $2/$3⟧ ');
  s = s.replace(/<span class="fr"><span>\s*([^<]*?)\s*<\/span><span>\s*([^<]*?)\s*<\/span><\/span>/g, ' ⟦$1/$2⟧ ');
  s = s.replace(/\?/g, ' ? ').replace(/⟦ \? \//g, '⟦?/').replace(/\/ \? ⟧/g, '/?⟧');
  s = s.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '');
  s = s.replace(/&[a-z#0-9]+;/g, e => ENT[e] || ' ');
  s = s.replace(/[‎‏⁦-⁩]/g, '');
  // מקף אחרי אות עברית ("ל-10") הוא לא מינוס; נקודתיים צמודות למילה/מספר הן פיסוק (סימן החילוק באתר תמיד עם רווחים)
  s = s.replace(/([א-ת"'])-(?=\d)/g, '$1 ').replace(/([^\s:]):(?=\s|$)/g, '$1 ¶');
  // מפרידי אלפים
  let prev; do { prev = s; s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2'); } while (s !== prev);
  return s.replace(/[ \t]+/g, ' ').trim();
}

/* ---------- מנתח ביטויים ---------- */
const OPS = { '+': '+', '−': '-', '-': '-', '×': '*', '·': '*', '*': '*', ':': '/', '÷': '/' };
function tokenize(expr) {
  const t = []; let i = 0;
  const s = expr;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '⟦') {
      const j = s.indexOf('⟧', i); if (j < 0) return null;
      const body = s.slice(i + 1, j).trim(); const m = /^(?:(\d+) )?(\d+|\?)\/(\d+|\?)$/.exec(body); if (!m) return null;
      if (m[2] === '?' || m[3] === '?') t.push({ k: 'fx', w: m[1] ? Q.of(m[1]) : new Q(0n), n: m[2], d: m[3] }); // שבר עם מונה/מכנה חסר
      else { let v = new Q(BigInt(m[2]), BigInt(m[3])); if (m[1]) v = v.add(Q.of(m[1])); t.push({ k: 'n', v }); }
      i = j + 1; continue;
    }
    if (/\d/.test(c)) { const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); t.push({ k: 'n', v: Q.of(m[0]) }); i += m[0].length; continue; }
    if (c in OPS) { t.push({ k: 'o', v: OPS[c] }); i++; continue; }
    if (c === '(' || c === ')') { t.push({ k: c }); i++; continue; }
    if (c === '?') { t.push({ k: 'x' }); i++; continue; }
    return null;
  }
  return t;
}
// חישוב לפי סדר פעולות; x = ערך הנעלם (אם יש)
function evaluate(tokens, x) {
  let p = 0;
  const peek = () => tokens[p];
  function atom() {
    const tk = tokens[p];
    if (!tk) throw new Error('סוף מוקדם');
    if (tk.k === 'n') { p++; return tk.v; }
    if (tk.k === 'x') { p++; if (!x) throw new Error('נעלם'); return x; }
    if (tk.k === 'fx') { p++; if (!x) throw new Error('נעלם'); const n = tk.n === '?' ? x : Q.of(tk.n), d = tk.d === '?' ? x : Q.of(tk.d); return tk.w.add(n.div(d)); }
    if (tk.k === '(') { p++; const v = sum(); if (!tokens[p] || tokens[p].k !== ')') throw new Error('סוגריים'); p++; return v; }
    if (tk.k === 'o' && tk.v === '-') { p++; return new Q(0n).sub(atom()); }
    throw new Error('אסימון לא צפוי');
  }
  function prod() { let v = atom(); while (peek() && peek().k === 'o' && (peek().v === '*' || peek().v === '/')) { const o = tokens[p++].v; const r = atom(); v = o === '*' ? v.mul(r) : v.div(r); } return v; }
  function sum() { let v = prod(); while (peek() && peek().k === 'o' && (peek().v === '+' || peek().v === '-')) { const o = tokens[p++].v; const r = prod(); v = o === '+' ? v.add(r) : v.sub(r); } return v; }
  const v = sum();
  if (p !== tokens.length) throw new Error('נשאר טקסט');
  return v;
}
const hasOp = tk => tk.some(t => t.k === 'o');

// ערך של אפשרות בחירה (מספר / שבר / מעורב) או null
function choiceVal(html) {
  const s = plain(html).trim();
  if (!/^[−-]?[\d.⟦⟧\/ ]+$/.test(s)) return null; // רק אפשרות שהיא מספר בלבד (בלי יחידות או מילים)
  const tk = tokenize(s);
  if (!tk || !tk.length || tk.length > 2) return null;
  try { return evaluate(tk); } catch (e) { return null; }
}
function answerVal(q) {
  if (q.type === 'num') return fromNum(q.ans);
  if (q.type === 'frac' && q.ans && q.ans.d) return new Q(BigInt(Math.round(q.ans.n)), BigInt(Math.round(q.ans.d)));
  if (q.type === 'choice' && Array.isArray(q.choices)) return choiceVal(q.choices[q.ans]);
  return null;
}

/* ---------- זיהוי דגמי שאלות ---------- */
const CLAIM = /צדק|טעה|טעות|נכון|טען|טוענ|כתב|אמת|שקר|האם/;
// ריצות מתמטיות: רצף של תווים מתמטיים בלבד
function mathRuns(t) {
  const out = [];
  const re = /[0-9⟦⟧\/ .()+\-−×·:÷=?]+/g; let m;
  while ((m = re.exec(t))) {
    // מקצצים סימנים בקצוות ("פתרו: 3 + 4 =" → "3 + 4 =")
    const r = m[0].replace(/^[^0-9⟦(?−-]+/, '').replace(/^[−-](?=\s)/, '').replace(/[.\s+\-−×·:÷]+$/, '').trim();
    if (/\d/.test(r) && /[=+\-−×·:÷]/.test(r)) out.push(r);
  }
  return out;
}
const PLACES = { 'יחידות': 1, 'עשרות': 10, 'מאות': 100, 'אלפים': 1000, 'עשרות אלפים': 10000, 'מאות אלפים': 100000, 'מיליונים': 1000000, 'עשרות הקרובות': 10, 'מאות הקרובות': 100, 'אלפים הקרובים': 1000 };

function verify(q) {
  const t = plain(q.text);
  const A = answerVal(q);
  const res = (kind, ok, why) => ({ kind, ok, why: ok ? '' : why });
  if (q.type === 'choice' && Array.isArray(q.choices)) {
    const vals = q.choices.map(choiceVal);
    const allNum = vals.every(v => v);
    // הגדול / הקטן ביותר
    const big = /הגדול ביותר|הכי גדול|גדול יותר/.test(t), small = /הקטן ביותר|הכי קטן|קטן יותר/.test(t);
    if (allNum && vals.length >= 2 && (big ^ small) && /איזה (מספר|שבר|מהמספרים|מהשברים)|מי (גדול|קטן)/.test(t) && !/לא |אינו|איננו|יכול|עוגל|היה/.test(t)) {
      const best = vals.reduce((b, v) => (big ? v.cmp(b) > 0 : v.cmp(b) < 0) ? v : b, vals[0]);
      const nBest = vals.filter(v => v.eq(best)).length;
      return res('קיצון', nBest === 1 && vals[q.ans].eq(best), nBest !== 1 ? `${nBest} אפשרויות שוות לערך ${big ? 'הגדול' : 'הקטן'}` : `התשובה ${vals[q.ans]} אינה ${big ? 'הגדולה' : 'הקטנה'} (${best})`);
    }
    // זוגי / אי-זוגי
    const odd = /אי[-־ ]?זוגי/.test(t), even = !odd && /זוגי/.test(t);
    if (allNum && (odd || even) && /איזה מספר|איזה מהמספרים/.test(t) && !/לא |אינו/.test(t)) {
      const good = vals.map(v => v.d === 1n && ((v.n % 2n === 0n) === even));
      const n = good.filter(Boolean).length;
      return res('זוגיות', n === 1 && good[q.ans], n !== 1 ? `${n} אפשרויות מתאימות` : 'התשובה לא מתאימה');
    }
    // ערך ספרה כאפשרות: "מה הערך של הספרה 9 במספר 64.963?" → "9 עשיריות"
    let dm = /הערך\s+של הספרה\s+(\d)\s+במספר\s+(\d+(?:\.\d+)?)/.exec(t);
    if (dm) {
      const PN = { 'יחידות': 0, 'עשרות': 1, 'מאות': 2, 'אלפים': 3, 'עשיריות': -1, 'מאיות': -2, 'אלפיות': -3 };
      const [ , dg, N] = dm, [ip, fp = ''] = N.split('.'), pos = [];
      [...ip].forEach((c, i) => { if (c === dg) pos.push(ip.length - 1 - i); });
      [...fp].forEach((c, i) => { if (c === dg) pos.push(-(i + 1)); });
      const cp = q.choices.map(c => { const x = /^(\d)\s+(\S+)$/.exec(plain(c)); return x && x[1] === dg && x[2] in PN ? PN[x[2]] : null; });
      if (cp.every(v => v !== null)) {
        if (pos.length !== 1) return res('ערך ספרה', false, `הספרה ${dg} מופיעה ${pos.length} פעמים ב-${N}`);
        return res('ערך ספרה', cp[q.ans] === pos[0] && cp.filter(v => v === pos[0]).length === 1, `התשובה הנכונה היא מקום ${pos[0]}`);
      }
    }
    // ראשוני / פריק
    const comp = /פריק/.test(t), prime = !comp && /ראשוני/.test(t);
    if (allNum && (comp || prime) && /איזה מספר|איזה מהמספרים/.test(t) && vals.every(v => v.d === 1n && v.n > 1n)) {
      const isP = v => { const n = Number(v.n); for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return n > 1; };
      const good = vals.map(v => isP(v) === prime);
      const n = good.filter(Boolean).length;
      return res('ראשוניים', n === 1 && good[q.ans], n !== 1 ? `${n} אפשרויות מתאימות` : 'התשובה לא מתאימה');
    }
    // סימן השוואה: a ? b עם אפשרויות < > =
    const signs = q.choices.map(c => plain(c).trim());
    if (signs.every(c => ['<', '>', '='].includes(c))) {
      const m = /([0-9⟦⟧\/ .+\-−×·:÷()]+?)\s*\?\s*([0-9⟦⟧\/ .+\-−×·:÷()]+)\s*$/.exec(t.split('\n').pop());
      if (m) {
        const L = tokenize(m[1]), R = tokenize(m[2]);
        try { const c = evaluate(L).cmp(evaluate(R)); const want = c > 0 ? '>' : c < 0 ? '<' : '='; return res('השוואה', signs[q.ans] === want, `הסימן הנכון ${want}, נשמר ${signs[q.ans]}`); } catch (e) { /* לא מזוהה */ }
      }
    }
  }
  if (!A) return null;
  // ערך הספרה
  let m = /הערך\s+של הספרה\s+(\d)\s+במספר\s+(\d+(?:\.\d+)?)/.exec(t);
  if (m && q.type === 'num') {
    const [ , dg, N] = m; const [ip, fp = ''] = N.split('.');
    const opts = [];
    [...ip].forEach((c, i) => { if (c === dg) opts.push(Q.of(dg).mul(Q.of(String(10n ** BigInt(ip.length - 1 - i))))); });
    [...fp].forEach((c, i) => { if (c === dg) opts.push(Q.of(dg).div(Q.of(String(10n ** BigInt(i + 1))))); });
    if (!opts.length) return res('ערך ספרה', false, `הספרה ${dg} לא מופיעה במספר ${N}`);
    if (opts.length > 1) return res('ערך ספרה', false, `הספרה ${dg} מופיעה ${opts.length} פעמים ב-${N} – השאלה דו-משמעית`);
    return res('ערך ספרה', opts[0].eq(A), `צפוי ${opts[0]}, נשמר ${A}`);
  }
  // עיגול
  m = /עגלו את המספר\s+(\d+(?:\.\d+)?)\s+ל(עשרות|מאות|אלפים|עשרות אלפים|מאות אלפים)/.exec(t);
  if (m && q.type === 'num') {
    const N = Q.of(m[1]), u = Q.of(String(PLACES[m[2]]));
    const k = N.div(u); const fl = k.n / k.d; const r = k.sub(new Q(fl)).cmp(new Q(1n, 2n)) >= 0 ? fl + 1n : fl;
    const want = new Q(r).mul(u);
    return res('עיגול', want.eq(A), `צפוי ${want}, נשמר ${A}`);
  }
  // סדרה בקפיצות שוות / סדרת כפל: "a , b , c , ?"
  m = /((?:(?:[\d.]+|⟦[^⟧]+⟧)\s*,\s*){3,}(?:[\d.]+|⟦[^⟧]+⟧))\s*,\s*\?\s*$/.exec(t.replace(/\n/g, ' '));
  if (m && /סדר/.test(t)) {
    const xs = m[1].split(',').map(x => evaluate(tokenize(x.trim())));
    const ds = xs.slice(1).map((x, i) => x.sub(xs[i]));
    if (ds.every(d => d.eq(ds[0]))) { const want = xs[xs.length - 1].add(ds[0]); return res('סדרה חיבורית', want.eq(A), `צפוי ${want}, נשמר ${A}`); }
    if (xs.every(x => x.n !== 0n)) { const rs = xs.slice(1).map((x, i) => x.div(xs[i])); if (rs.every(r => r.eq(rs[0]))) { const want = xs[xs.length - 1].mul(rs[0]); return res('סדרת כפל', want.eq(A), `צפוי ${want}, נשמר ${A}`); } }
    // סדרה בכלל אחר (למשל קפיצות שגדלות) – לא נבדקת כאן
  }
  // חילוק עם שארית: "a : b = q ושארית ?"
  m = /(\d+)\s*[:÷]\s*(\d+)\s*=\s*(\d+)\s*ושארית\s*\?/.exec(t);
  if (m && q.type === 'num') {
    const [a, d, k] = [m[1], m[2], m[3]].map(BigInt), r = a - d * k;
    return res('שארית', r >= 0n && r < d && new Q(r).eq(A), `צפוי ${r}${r < 0n || r >= d ? ' (המנה בנוסח לא נכונה)' : ''}, נשמר ${A}`);
  }
  // ממוצע: "X ב-n מבחנים. הממוצע ... הוא M ... a , b ... האחרון"
  m = /ב[- ](\d+)\s+\S+.*?הממוצע.*?הוא\s+(\d+(?:\.\d+)?)[\s\S]*?[:¶]\s*([\d.\s,]+)\.[\s\S]*?(?:האחרון|החסר)/.exec(t);
  if (m && q.type === 'num') {
    const n = Q.of(m[1]), avg = Q.of(m[2]), known = m[3].split(',').map(x => x.trim()).filter(Boolean).map(Q.of);
    if (known.length === Number(m[1]) - 1) { const want = n.mul(avg).sub(known.reduce((a, b) => a.add(b), new Q(0n))); return res('ממוצע', want.eq(A), `צפוי ${want}, נשמר ${A}`); }
  }
  // הרכבת מספר מערכי מקום: "8 מאות + 9 עשרות אלפים + 7 יחידות"
  m = /כתבו את המספר[^\n\d]*\n?\s*((?:(?:\d+\s+(?:עשרות אלפים|מאות אלפים|עשרות|מאות|אלפים|יחידות|מיליונים)|(?:עשרת אלפים|מאת אלפים|יחידה|עשרת|מאה|אלף|מיליון) (?:אחת|אחד))\s*(?:\+|ו)?\s*)+)$/.exec(t);
  if (m && q.type === 'num') {
    let sum = new Q(0n); const re = /(\d+)\s+(עשרות אלפים|מאות אלפים|מיליונים|עשרות|מאות|אלפים|יחידות)/g; let x;
    while ((x = re.exec(m[1]))) sum = sum.add(Q.of(x[1]).mul(Q.of(String(PLACES[x[2]]))));
    const r1 = /(עשרת אלפים|מאת אלפים|יחידה|עשרת|מאה|אלף|מיליון) (?:אחת|אחד)/g; const P1 = { 'עשרת אלפים': 10000, 'מאת אלפים': 100000, 'יחידה': 1, 'עשרת': 10, 'מאה': 100, 'אלף': 1000, 'מיליון': 1000000 };
    while ((x = r1.exec(m[1]))) sum = sum.add(Q.of(String(P1[x[1]])));
    return res('ערכי מקום', sum.eq(A), `צפוי ${sum}, נשמר ${A}`);
  }
  // איבר במקום n בסדרה חשבונית
  m = /סדרה בקפיצות שוות\s*¶?\s*([\d.]+(?:\s*,\s*[\d.]+){2,})\s*,\s*…+\.?\s*מהו האיבר ה[- ]?(\d+)/.exec(t.replace(/\n/g, ' '));
  if (m && q.type === 'num') {
    const xs = m[1].split(',').map(x => Q.of(x.trim())), d = xs[1].sub(xs[0]);
    if (xs.every((x, i) => !i || x.sub(xs[i - 1]).eq(d))) { const want = xs[0].add(d.mul(Q.of(String(Number(m[2]) - 1)))); return res('איבר בסדרה', want.eq(A), `צפוי ${want}, נשמר ${A}`); }
  }
  // אי-שוויון: "המספר השלם הגדול/הקטן ביותר שמתאים במקום הריבוע? 9 × ? < 195"
  m = /המספר השלם (הגדול|הקטן) ביותר שמתאים[\s\S]*?\n\s*([^\n]+?[<>][^\n]+)$/.exec(t);
  if (m && q.type === 'num') {
    const [l, op, r] = m[2].split(/([<>])/); const L = tokenize(l), Rr = tokenize(r);
    if (L && Rr) {
      const sat = x => { const c = evaluate(L, x).cmp(evaluate(Rr, x)); return op === '<' ? c < 0 : c > 0; };
      try {
        const nxt = m[1] === 'הגדול' ? A.add(new Q(1n)) : A.sub(new Q(1n));
        return res('אי-שוויון', sat(A) && !sat(nxt), sat(A) ? `גם ${nxt} מתאים – ${A} אינו ה${m[1]} ביותר` : `${A} לא מקיים את אי-השוויון`);
      } catch (e) { /* לא מזוהה */ }
    }
  }
  // שטח פנים של קובייה
  m = /אורך המקצוע של קובייה הוא\s*(\d+(?:\.\d+)?)[\s\S]*?(שטח הפנים|הנפח)/.exec(t);
  if (m && q.type === 'num') { const a = Q.of(m[1]); const want = m[2] === 'הנפח' ? a.mul(a).mul(a) : a.mul(a).mul(Q.of('6')); return res('קובייה', want.eq(A), `צפוי ${want}, נשמר ${A}`); }
  // אחוז מכמות: "יש 96 שתילים. 25% מהם ... כמה"
  m = /(\d+(?:\.\d+)?)\s+[א-ת"]+[^%]*?\.\s*(\d+(?:\.\d+)?)%\s*מהם[^?]*?\n?\s*כמה/.exec(t);
  if (m && q.type === 'num') {
    const part = Q.of(m[1]).mul(Q.of(m[2])).div(Q.of('100')), ask = t.slice(t.lastIndexOf('כמה'));
    const want = /לא |נשאר|אינם|אחרי/.test(ask) ? Q.of(m[1]).sub(part) : part;
    return res('אחוז מכמות', want.eq(A), `צפוי ${want}, נשמר ${A}`);
  }
  // המרת יחידות: "4 ליטר = ? מ"ל"
  const UNITS = { 'מ"ל': ['vol', 1], 'ליטר': ['vol', 1000], 'מ"מ': ['len', 1], 'ס"מ': ['len', 10], "מ'": ['len', 1000], 'מטר': ['len', 1000], 'ק"מ': ['len', 1000000], 'גרם': ['wt', 1], 'ק"ג': ['wt', 1000], 'טון': ['wt', 1000000], 'שניות': ['t', 1], 'דקות': ['t', 60], 'דקה': ['t', 60], 'שעות': ['t', 3600], 'שעה': ['t', 3600] };
  const UN = Object.keys(UNITS).map(u => u.replace(/"/g, '"')).join('|');
  const QU = `(?:\\d+(?:\\.\\d+)?|⟦[^⟧]+⟧)\\s*(?:${UN})`;
  m = new RegExp(`((?:${QU})(?:\\s*ו\\s*${QU})*)\\s*=\\s*\\?\\s*(${UN})\\s*$`).exec(t.split('\n').pop());
  if (m && q.type !== 'choice') {
    const ub = UNITS[m[2]]; let sum = new Q(0n), dim = null, okU = true; let x;
    const re = new RegExp(`(\\d+(?:\\.\\d+)?|⟦[^⟧]+⟧)\\s*(${UN})`, 'g');
    while ((x = re.exec(m[1]))) { const u = UNITS[x[2]], tk = tokenize(x[1]); if (!u || !tk) { okU = false; break; } if (dim && dim !== u[0]) okU = false; dim = u[0]; sum = sum.add(evaluate(tk).mul(Q.of(String(u[1])))); }
    if (okU && ub && dim === ub[0]) { const want = sum.div(Q.of(String(ub[1]))); return res('המרת יחידות', want.eq(A), `צפוי ${want}, נשמר ${A}`); }
  }
  // תרגיל / משוואה עם נעלם
  const runs = mathRuns(t);
  if (!runs.length) return null;
  const claim = CLAIM.test(t);
  let verdict = null;
  const given = /ידוע ש|נתון ש/.test(t);
  runs.forEach((r0, ri) => { if (verdict && verdict.kind === 'עובדה בנוסח') return; verdict = step(r0, ri === runs.length - 1) || verdict; });
  return verdict;
  function step(r0, last) {
    const r = r0.replace(/=\s*$/, '= ?');
    const sides = r.split('=');
    if (sides.length !== 2) return null;
    const L = tokenize(sides[0]), R = tokenize(sides[1]);
    if (!L || !R || !L.length || !R.length) return null;
    const xs = [...L, ...R].filter(x => x.k === 'x' || x.k === 'fx').length;
    try {
      if (xs === 0) {
        if (claim || q.type === 'choice') return null;
        if (!hasOp(L) && !hasOp(R)) return null;
        // עובדה נתונה בשאלה ("העובדה: 3 × 8 = 24") חייבת להיות נכונה
        if (!evaluate(L).eq(evaluate(R))) return res('עובדה בנוסח', false, `בנוסח כתוב ${r0} – לא נכון`);
        return null;
      }
      // נעלם – רק בתרגיל האחרון בנוסח (תרגיל קודם עם ? הוא נתון, למשל "ידוע ש-? + 46 = 68")
      if (xs !== 1 || !last || given) return null;
      // בלי פעולה – נבדק רק בהמרת שבר (מדומה ↔ מעורב, צמצום): "⟦16/3⟧ = ?"
      const fx = [...L, ...R].some(x => x.k === 'fx');
      if (!hasOp(L) && !hasOp(R) && !fx && !(q.type === 'frac' && L.length === 1 && L[0].k === 'n' && L[0].v.d !== 1n)) return null;
      const isRight = R.length === 1 && R[0].k === 'x';
      const ok = evaluate(L, A).eq(evaluate(R, A));
      return res('תרגיל', ok, `${r0} → התשובה השמורה ${A} לא מקיימת את התרגיל${isRight ? ` (צפוי ${evaluate(L)})` : ''}`);
    } catch (e) { return null; }
  }
}

module.exports = { Q, plain, tokenize, evaluate, verify, choiceVal, answerVal, fromNum };
