/* פעולות בשברים עשרוניים – כיתה ו' (4.12, איריס) · תוכן ומתמטיקה בלבד (window.DOP, עובד גם ב-node)
 * חמש מיומנויות נפרדות – כל אחת עם שיעור, משחק ודפי הדפסה משלה:
 *   mul  – כפל שברים עשרוניים            addH – חיבור במאוזן (חשבון בעל פה)   addV – חיבור במאונך
 *   subH – חיסור במאוזן (חשבון בעל פה)    subV – חיסור במאונך
 * כל החישובים מדויקים: מספר עשרוני = { i: מספר שלם, p: ספרות אחרי הנקודה } (2.35 = {i:235, p:2}).
 * כל תרגיל (P) נושא: a, b (מחרוזות), op, ans (מחרוזת), est (אומדן), way (שלבי פתרון כשרשרת ביטויים שאפשר לבדוק),
 * mist (טעויות אופייניות עם הסבר – כולן שונות מהתשובה) ו-meta לבודק הבלתי תלוי (tests/suites/decops.test.js). */
(function (root) {
  'use strict';
  // ---------- אקראיות (אפשר זרע קבוע לבדיקות) ----------
  let RND = null; // null = Math.random של הרגע (כך בדיקות שמחליפות את Math.random עובדות)
  const seed = s => { if (s == null) { RND = null; return; } let a = s >>> 0; RND = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const R = (a, b) => a + Math.floor((RND || Math.random)() * (b - a + 1));
  const pick = a => a[Math.floor((RND || Math.random)() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((RND || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const chance = p => (RND || Math.random)() < p;
  // מספר אקראי עם p ספרות אחרי הנקודה, בלי אפס בסוף (2.0 לא נחשב עשרוני)
  const RZ = (lo, hi) => { let x; do x = R(lo, hi); while (x % 10 === 0 && hi - lo >= 9); return x; };

  // ---------- מספרים עשרוניים מדויקים ----------
  const P10 = n => 10 ** n;
  const norm = x => { let { i, p } = x; while (p > 0 && i % 10 === 0) { i /= 10; p--; } return { i, p }; };
  const N = (i, p) => norm({ i, p });
  const parse = s => { s = String(s).replace(/,/g, ''); const [w, f = ''] = s.split('.'); return norm({ i: Number(w + f), p: f.length }); };
  const str = x => { x = norm(x); const s = String(x.i).padStart(x.p + 1, '0'); return x.p ? s.slice(0, -x.p) + '.' + s.slice(-x.p) : s; };
  const pad = (x, p) => { x = typeof x === 'string' ? parse(x) : x; const i = x.i * P10(p - x.p), s = String(i).padStart(p + 1, '0'); return p ? s.slice(0, -p) + '.' + s.slice(-p) : s; };
  const up = (x, p) => x.i * P10(p - x.p);
  const add = (a, b) => { const p = Math.max(a.p, b.p); return N(up(a, p) + up(b, p), p); };
  const sub = (a, b) => { const p = Math.max(a.p, b.p); return N(up(a, p) - up(b, p), p); };
  const mul = (a, b) => N(a.i * b.i, a.p + b.p);
  const cmp = (a, b) => { const p = Math.max(a.p, b.p); return Math.sign(up(a, p) - up(b, p)); };
  const S = (a, b, op) => str(op === '+' ? add(parse(a), parse(b)) : op === '-' ? sub(parse(a), parse(b)) : mul(parse(a), parse(b)));
  const dp = s => (String(s).split('.')[1] || '').length; // ספרות אחרי הנקודה (כפי שנכתב)
  const D = (i, p) => str(N(i, p)); // i יחידות של 10^-p כמחרוזת
  const num = s => Number(String(s).replace(/,/g, ''));
  const intPart = s => String(s).split('.')[0];
  const fracPart = s => { const x = parse(s); return str(sub(x, parse(intPart(s)))); };

  // ---------- תצוגה (HTML קטן, בלי תלות באתר) ----------
  const M = s => `<span class="m" dir="ltr">${s}</span>`;
  const OPS = { '+': '+', '-': '−', 'x': '×' };
  const ex = (a, op, b, r) => M(`${a} ${OPS[op]} ${b}${r != null ? ` = ${r}` : ''}`);

  // ---------- המיומנויות ----------
  const SKILLS = {
    mul: { id: 'mul', topic: 'dopMul', name: 'כפל שברים עשרוניים', short: 'כפל', icon: '✖️', op: 'x', color: '#c2185b',
      desc: 'מודל שטח, כופלים כמו במספרים שלמים, סופרים ספרות אחרי הנקודה, אומדן' },
    addH: { id: 'addH', topic: 'dopAddH', name: 'חיבור עשרוניים במאוזן', short: 'חיבור במאוזן', icon: '➕', op: '+', color: '#1e7fb8',
      desc: 'חשבון בעל פה: משלימים לשלם, מפרקים לפי ערך ספרה, מעגלים ומתקנים' },
    addV: { id: 'addV', topic: 'dopAddV', name: 'חיבור עשרוניים במאונך', short: 'חיבור במאונך', icon: '➕', op: '+', color: '#2f8f55',
      desc: 'נקודה מתחת לנקודה, משלימים אפסים, מחברים מימין עם העברה' },
    subH: { id: 'subH', topic: 'dopSubH', name: 'חיסור עשרוניים במאוזן', short: 'חיסור במאוזן', icon: '➖', op: '-', color: '#d9661f',
      desc: 'חשבון בעל פה: קפיצות אחורה, משלימים (סופרים קדימה), מעגלים ומתקנים' },
    subV: { id: 'subV', topic: 'dopSubV', name: 'חיסור עשרוניים במאונך', short: 'חיסור במאונך', icon: '➖', op: '-', color: '#7b4fc9',
      desc: 'נקודה מתחת לנקודה, משלימים אפסים, פורטים (גם מעבר לאפסים)' },
    conv: { id: 'conv', topic: 'dopConv', name: 'המרת שבר פשוט לשבר עשרוני', short: 'המרת שברים', icon: '🔄', op: 'conv', color: '#00838f',
      desc: 'הרחבה ל-10, 100 או 1000, חילוק המונה במכנה, ואחר כך שברים מיוחדים: מסתיים או מחזורי' }
  };
  const ORDER = ['addH', 'addV', 'subH', 'subV', 'mul', 'conv'];

  // ---------- פריסה במאונך: עמודות, אפסים שהושלמו, העברות ופריטות ----------
  // מחזיר: I – ספרות לפני הנקודה, P – אחרי, rows: [{s, digits[], pad[]}] (ספרה ריקה = ''), res, carry[] / borrow
  function vlay(nums, op) {
    const P = Math.max(...nums.map(dp)), res = op === '+' ? str(nums.map(parse).reduce(add)) : str(sub(parse(nums[0]), parse(nums[1])));
    const I = Math.max(...nums.concat([res]).map(s => intPart(s).length));
    const W = I + P;
    const row = s => {
      const ip = intPart(s), fp = (String(s).split('.')[1] || ''), d = Array(W).fill(''), padz = Array(W).fill(false);
      for (let k = 0; k < ip.length; k++) d[I - ip.length + k] = ip[k];
      for (let k = 0; k < P; k++) { if (k < fp.length) d[I + k] = fp[k]; else { d[I + k] = '0'; padz[I + k] = true; } }
      return { s, digits: d, pad: padz };
    };
    const rows = nums.map(row), r = row(pad(res, P));
    // תשובה: אפסים מובילים לא נכתבים, אבל 0 לפני הנקודה כן
    for (let k = 0; k < I - 1 && r.digits[k] === '0'; k++) r.digits[k] = '';
    const out = { I, P, W, op, rows, res, resRow: r };
    if (op === '+') {
      const carry = Array(W + 1).fill(0); // carry[k] = העברה אל עמודה k (מהעמודה שמימינה)
      for (let k = W - 1; k >= 0; k--) {
        const s = rows.reduce((t, rw) => t + Number(rw.digits[k] || 0), 0) + carry[k + 1];
        if (k > 0) carry[k] = Math.floor(s / 10); else carry[0] = Math.floor(s / 10);
      }
      out.carry = carry.slice(0, W).map((c, k) => (k + 1 < W ? carry[k] : 0)); // ההעברה שמעל עמודה k
      out.carry = Array(W).fill(0).map((_, k) => carry[k] && k < W ? carry[k] : 0);
      out.carry[0] = 0; // העברה מעבר לעמודה השמאלית כבר נכללה ב-I (התוצאה)
      out.nCarry = out.carry.filter(Boolean).length;
    } else {
      const top = rows[0].digits.map(x => Number(x || 0)), bot = rows[1].digits.map(x => Number(x || 0));
      const nt = top.slice(), changed = Array(W).fill(false), ten = Array(W).fill(false), events = [];
      for (let k = W - 1; k >= 0; k--) {
        if (nt[k] >= bot[k]) continue;
        let j = k - 1; while (j >= 0 && nt[j] === 0) j--;
        if (j < 0) throw new Error('subtraction underflow');
        nt[j] -= 1; changed[j] = true;
        for (let m = j + 1; m < k; m++) { nt[m] = 9; changed[m] = true; }
        nt[k] += 10; ten[k] = true; changed[k] = true;
        events.push({ col: k, from: j, across: k - j - 1 });
      }
      out.newTop = nt; out.changed = changed; out.ten = ten; out.borrows = events; out.nBorrow = events.length;
      out.across0 = events.some(e => e.across > 0);
    }
    return out;
  }

  // ---------- טעויות אופייניות (מחושבות, לא כתובות ביד) ----------
  // חיבור במאונך בלי העברה
  function addNoCarry(a, b) {
    const L = vlay([a, b], '+'); let s = '';
    for (let k = 0; k < L.W; k++) { const t = L.rows.reduce((x, rw) => x + Number(rw.digits[k] || 0), 0); s += k === L.I ? '.' + (t % 10) : String(t % 10); }
    return str(parse(L.P ? s : s.replace('.', '')));
  }
  // יישור לפי הספרה האחרונה (כמו במספרים שלמים) – הנקודה במקום של המספר הארוך
  function rightAlign(a, b, op) {
    const P = Math.max(dp(a), dp(b)), x = Number(String(a).replace('.', '')), y = Number(String(b).replace('.', ''));
    const r = op === '+' ? x + y : x - y; if (r < 0) return null; return D(r, P);
  }
  // חיסור "הקטן מהגדול" בכל עמודה
  function smallFromBig(a, b) {
    const L = vlay([a, b], '-'); let s = '';
    for (let k = 0; k < L.W; k++) { const t = Math.abs(Number(L.rows[0].digits[k] || 0) - Number(L.rows[1].digits[k] || 0)); s += (k === L.I ? '.' : '') + t; }
    return str(parse(s));
  }
  // "הורדת" הספרה של המחסר כשאין ספרה מעליה (בלי להשלים אפס)
  function bringDown(a, b) {
    if (dp(a) >= dp(b)) return null;
    const P = dp(b), fa = (String(a).split('.')[1] || ''), fb = String(b).split('.')[1];
    // העמודות שאין בהן ספרה למעלה: כותבים את ספרת המחסר; השאר – חיסור רגיל של החלק הקצר
    const tail = fb.slice(fa.length), headB = str(parse(intPart(b) + '.' + fb.slice(0, fa.length)));
    const r = sub(parse(a), parse(headB)); if (r.i < 0) return null;
    return str(parse(pad(r, fa.length) + tail));
  }
  // פרטו אבל לא הקטינו את הספרה השכנה
  function noReduce(a, b) {
    const L = vlay([a, b], '-'); let s = '';
    for (let k = 0; k < L.W; k++) { const t = Number(L.rows[0].digits[k] || 0) + (L.ten[k] ? 10 : 0) - Number(L.rows[1].digits[k] || 0); s += (k === L.I ? '.' : '') + (t % 10 + 10) % 10; }
    return str(parse(s));
  }
  // כפל: הנקודה במקום שגוי
  const placeAs = (a, b, places) => { const i = parse(a).i * 1 * 1, x = Number(String(a).replace('.', '')) * Number(String(b).replace('.', '')); return places < 0 ? null : D(x, places); };
  // כפל: שלמים לחוד ועשרוניים לחוד (1.2 × 1.3 → 1.6)
  function wholeApart(a, b) {
    const wa = Number(intPart(a)), wb = Number(intPart(b)), fa = String(a).split('.')[1], fb = String(b).split('.')[1];
    if (!fa || !fb || fa.length !== fb.length) return null;
    const f = Number(fa) * Number(fb); return `${wa * wb}.${f}`;
  }
  const mk = (v, why) => ({ v, why });
  function cleanMist(P, list) {
    const seen = new Set([P.ans]);
    return list.filter(m => m && m.v != null && !/NaN|-/.test(m.v) && (seen.has(str(parse(m.v))) ? false : (seen.add(str(parse(m.v))), true))).map(m => ({ v: str(parse(m.v)), why: m.why }));
  }

  // ---------- אומדן ----------
  // מעגלים כל מספר לשלם הקרוב (מספר קטן מ-1: לחצי הקרוב)
  function round1(s) { const x = num(s); if (x >= 1) return String(Math.round(x)); const h = Math.round(x * 2) / 2; return h === 0 ? '0.5' : String(h); }
  function estOf(P) {
    // בכפל: מעגלים לספרה משמעותית אחת (0.24 ≈ 0.2, 2.35 ≈ 2), מספר שלם נשאר
    const rm = s => { if (Number.isInteger(num(s))) return s; const x = num(s); if (x >= 1) return String(Math.round(x)); const t = Math.round(x * 10); return t ? D(t, 1) : D(Math.max(1, Math.round(x * 100)), 2); };
    const a = P.op === 'x' ? rm(P.a) : round1(P.a), b = P.op === 'x' ? rm(P.b) : round1(P.b);
    const v = P.op === '+' ? S(a, b, '+') : P.op === '-' ? str(sub(parse(a), parse(b))) : S(a, b, 'x');
    let c = null; if (P.c != null) { c = round1(P.c); return { t: `${a} + ${b} + ${c}`, v: S(v, c, '+') }; }
    return { t: `${a} ${OPS[P.op]} ${b}`, v };
  }

  // ---------- שלבי פתרון (שרשרת שאפשר לבדוק): [{e: 'ביטוי', v: 'ערך', say: 'הסבר'}] ----------
  const st = (e, v, say) => ({ e, v, say });

  // ======================================================================
  // חיבור במאוזן – חשבון בעל פה
  // ======================================================================
  const WORD_ADD = [
    (a, b) => ({ t: `נועה רצה ${a} ק"מ בבוקר ועוד ${b} ק"מ אחר הצהריים. כמה קילומטרים רצה בסך הכול?`, u: 'ק"מ' }),
    (a, b) => ({ t: `בשקית אחת ${a} ק"ג תפוחים ובשקית שנייה ${b} ק"ג. כמה קילוגרמים יש בשתי השקיות?`, u: 'ק"ג' }),
    (a, b) => ({ t: `סרט אדום באורך ${a} מטרים וסרט כחול באורך ${b} מטרים הודבקו זה לזה. מה האורך שלהם יחד?`, u: 'מטרים' }),
    (a, b) => ({ t: `בקבוק אחד מכיל ${a} ליטרים ובקבוק שני ${b} ליטרים. כמה ליטרים יש בשני הבקבוקים?`, u: 'ליטרים' }),
    (a, b) => ({ t: `גובה שתיל היה ${a} ס"מ, ובשבוע הוא גדל עוד ${b} ס"מ. מה גובהו עכשיו?`, u: 'ס"מ' })
  ];
  const WORD_SUB = [
    (a, b) => ({ t: `בבקבוק היו ${a} ליטרים. שתו ${b} ליטרים. כמה ליטרים נשארו?`, u: 'ליטרים' }),
    (a, b) => ({ t: `חבל באורך ${a} מטרים. חתכו ממנו ${b} מטרים. כמה מטרים נשארו?`, u: 'מטרים' }),
    (a, b) => ({ t: `יובל קפץ ${a} מטרים ותמר קפצה ${b} מטרים. בכמה מטרים קפץ יובל יותר?`, u: 'מטרים' }),
    (a, b) => ({ t: `אבטיח שקל ${a} ק"ג. אכלו ממנו ${b} ק"ג. כמה ק"ג נשארו?`, u: 'ק"ג' }),
    (a, b) => ({ t: `המסלול באורך ${a} ק"מ. דנה כבר הלכה ${b} ק"מ. כמה קילומטרים נשאר לה ללכת?`, u: 'ק"מ' })
  ];
  const WORD_MUL = [
    (a, b) => ({ t: `מטר בד עולה ${a} ₪. כמה עולים ${b} מטרים?`, u: '₪' }),
    (a, b) => ({ t: `לוח מלבני באורך ${a} מטרים וברוחב ${b} מטרים. מה שטח הלוח (במ"ר)?`, u: 'מ"ר' }),
    (a, b) => ({ t: `ק"ג אגסים עולה ${a} ₪. כמה עולים ${b} ק"ג אגסים?`, u: '₪' }),
    (a, b) => ({ t: `מכונית נוסעת ${a} ק"מ בדקה. כמה קילומטרים תיסע ב-${b} דקות?`, u: 'ק"מ' })
  ];

  function addH(lv, only) {
    const fams = { 1: ['toWhole', 'split', 'splitCarry', 'toWhole'], 2: ['diffLen', 'toWholeH', 'comp9', 'word', 'splitCarry'], 3: ['comp99', 'three', 'missing', 'word', 'toWholeH'] }[lv];
    const f = only || pick(fams);
    let a, b, c = null, way = [], kind = 'calc', strat = '';
    if (f === 'toWhole') { // 2.6 + 0.8: משלימים לשלם
      const w = R(1, 9), t = R(2, 9), t2 = R(11 - t, 9); a = D(w * 10 + t, 1); b = D(t2, 1);
      const need = D(10 - t, 1), rest = D(t2 - (10 - t), 1); strat = 'whole';
      way = [st(`${a} + ${need} + ${rest}`, null, `מפרקים את ${b} ל-${need} ועוד ${rest} – כדי להשלים את ${a} לשלם`), st(`${w + 1} + ${rest}`, null, `${a} + ${need} = ${w + 1}`), st(null, S(a, b, '+'))];
    } else if (f === 'toWholeH') { // 1.65 + 0.35 / 2.75 + 0.6
      const w = R(1, 8), h = R(11, 89) * (chance(0.5) ? 1 : 1); const fa = h % 10 === 0 ? h + 5 : h; a = D(w * 100 + fa, 2);
      const need = 100 - fa, rest = pick([0, R(1, 9) * 10, R(1, 9) * 10 + 5].filter(x => need + x < 100)); b = D(need + rest, 2);
      if (dp(b) === 0) b = D(need + rest, 2);
      strat = 'whole';
      way = rest ? [st(`${a} + ${D(need, 2)} + ${D(rest, 2)}`, null, `מפרקים את ${b}: ${D(need, 2)} משלים את ${a} לשלם`), st(`${w + 1} + ${D(rest, 2)}`, null, `${a} + ${D(need, 2)} = ${w + 1}`), st(null, S(a, b, '+'))]
        : [st(`${a} + ${b}`, null, `${b} משלים בדיוק את ${a} לשלם`), st(null, S(a, b, '+'))];
    } else if (f === 'split' || f === 'splitCarry') { // 2.3 + 4.5 / 3.7 + 2.6: שלמים לחוד, עשיריות לחוד
      const w1 = R(1, 9), w2 = R(1, 9); let t1, t2;
      do { t1 = R(1, 9); t2 = R(1, 9); } while (f === 'split' ? t1 + t2 >= 10 : t1 + t2 <= 10);
      a = D(w1 * 10 + t1, 1); b = D(w2 * 10 + t2, 1); strat = 'split';
      way = [st(`${w1} + ${w2} + ${D(t1, 1)} + ${D(t2, 1)}`, null, 'מפרקים לפי ערך הספרה: שלמים לחוד, עשיריות לחוד'), st(`${w1 + w2} + ${D(t1 + t2, 1)}`, null, `${w1} + ${w2} = ${w1 + w2} ו-${D(t1, 1)} + ${D(t2, 1)} = ${D(t1 + t2, 1)}`), st(null, S(a, b, '+'))];
    } else if (f === 'diffLen') { // 3.45 + 1.2
      const w1 = R(1, 9), w2 = R(1, 9); let x, y; do { x = R(11, 79); y = R(1, 9); } while (x % 10 === 0 || Math.floor(x / 10) + y > 9);
      a = D(w1 * 100 + x, 2); b = D(w2 * 10 + y, 1); if (chance(0.5)) [a, b] = [b, a];
      const A = parse(a), B = parse(b), fa = fracPart(a), fb = fracPart(b); strat = 'split';
      way = [st(`${intPart(a)} + ${intPart(b)} + ${fa} + ${fb}`, null, `שלמים לחוד ושברים לחוד. זהירות: ${dp(a) > dp(b) ? fb : fa} = ${pad(dp(a) > dp(b) ? fb : fa, 2)} (עשיריות, לא מאיות)`), st(`${w1 + w2} + ${S(fa, fb, '+')}`, null, `${fa} + ${fb} = ${S(fa, fb, '+')}`), st(null, str(add(A, B)))];
    } else if (f === 'comp9' || f === 'comp99') { // 2.9 + 1.4 → 3 + 1.4 − 0.1 · 4.98 + 2.37
      const p = f === 'comp9' ? 1 : 2, w = R(1, 8), gapU = f === 'comp9' ? 1 : pick([1, 2]);
      a = D((w + 1) * P10(p) - gapU, p); b = f === 'comp9' ? D(R(11, 89), 1) : D(R(101, 699), 2);
      if (f === 'comp9' && dp(b) < 1) b = D(R(1, 8) * 10 + R(1, 9), 1);
      const big = a, other = b, g = D(gapU, p), W = String(w + 1);
      if (chance(0.4)) [a, b] = [b, a];
      strat = 'comp';
      way = [st(`${W} + ${other} - ${g}`, null, `${big} קרוב ל-${W}: מחברים ${W} ואחר כך מורידים את ${g} שהוספנו`), st(`${S(W, other, '+')} - ${g}`, null, `${W} + ${other} = ${S(W, other, '+')}`), st(null, S(a, b, '+'))];
    } else if (f === 'three') { // 0.75 + 2.6 + 0.25 – מחפשים זוג שמשלים לשלם
      const x = pick([25, 75, 35, 65, 45, 55, 15, 85, 4, 6, 3, 7, 2, 8]), p = x < 10 ? 1 : 2, y = P10(p) - x;
      const m = p === 1 ? D(R(11, 49), 1) : D(R(11, 49) * 10 + R(0, 9) * (chance(0.5) ? 1 : 0), 2);
      a = D(x, p); c = D(y, p); b = m; kind = 'calc3'; strat = 'pair';
      way = [st(`${a} + ${c} + ${b}`, null, `מסדרים מחדש: ${a} + ${c} = 1`), st(`1 + ${b}`, null, 'קל לחבר לשלם'), st(null, S(S(a, b, '+'), c, '+'))];
    } else if (f === 'missing') { // 3.6 + ? = 5
      const p = pick([1, 2]), tot = R(3, 9), x = p === 1 ? D(R(11, (tot - 1) * 10 - 1), 1) : D(R(101, (tot - 1) * 100 - 1), 2);
      a = dp(x) ? x : D(R(11, 29), 1); b = null; const ansM = str(sub(parse(String(tot)), parse(a))); kind = 'missing'; strat = 'countup';
      const P = { skill: 'addH', lv, fam: f, kind, op: '+', a, b: '?', c: null, tot: String(tot), ans: ansM };
      const up1 = str(sub(parse(String(Math.ceil(num(a)))), parse(a)));
      P.way = Math.ceil(num(a)) === tot ? [st(`${a} + ${up1}`, String(tot), `${a} ועוד ${up1} = ${tot}`)] : [st(`${a} + ${up1}`, String(Math.ceil(num(a))), `סופרים מ-${a} קדימה: עד השלם הבא ${up1}`), st(`${Math.ceil(num(a))} + ${tot - Math.ceil(num(a))}`, String(tot), `ועוד ${tot - Math.ceil(num(a))} עד ${tot}`), st(`${up1} + ${tot - Math.ceil(num(a))}`, ansM, 'מחברים את הקפיצות')];
      P.est = { t: `${tot} - ${round1(a)}`, v: str(sub(parse(String(tot)), parse(round1(a)))) };
      P.mist = cleanMist(P, [mk(str(add(parse(String(tot)), parse(a))), `חיברתם ${tot} + ${a}. מחפשים כמה <b>חסר</b> מ-${a} עד ${tot}.`), mk(rightAlign(String(tot) + '.' + '0'.repeat(p), a, '-'), 'בדקו: האם המספר שמצאתם ועוד ' + a + ' שווה בדיוק ' + tot + '?'), mk(str(sub(parse(String(tot - 1)), parse(a))), `ספרתם עד ${tot - 1} במקום עד ${tot}.`)]);
      P.text = `איזה מספר חסר? ${M(`${a} + ? = ${tot}`)}`;
      return P;
    } else { // word
      const p = lv === 3 ? 2 : 1; const t = pick(WORD_ADD);
      const pr = p === 1 ? [D(R(11, 89), 1), D(R(11, 89), 1)] : [D(R(101, 899), 2), D(R(11, 89), 1)];
      if (num(pr[0]) % 1 === 0) pr[0] = D(R(1, 8) * 10 + 5, 1);
      [a, b] = shuf(pr); const w = t(a, b); kind = 'word';
      const P = addH(lv, 'diffLen'); // שלבי הפירוק של אותו מבנה – מחשבים מחדש על המספרים של הבעיה
      P.fam = 'word'; P.kind = 'word'; P.a = a; P.b = b; P.ans = S(a, b, '+'); P.text = w.t; P.unit = w.u;
      P.way = [st(`${intPart(a)} + ${intPart(b)} + ${fracPart(a)} + ${fracPart(b)}`, null, 'שלמים לחוד ושברים לחוד'), st(`${Number(intPart(a)) + Number(intPart(b))} + ${S(fracPart(a), fracPart(b), '+')}`, null, ''), st(null, P.ans)];
      P.est = estOf(P); P.mist = mistAdd(P); P.strat = 'split';
      return P;
    }
    const P = { skill: 'addH', lv, fam: f, kind, op: '+', a, b, c, ans: c != null ? S(S(a, b, '+'), c, '+') : S(a, b, '+'), way, strat };
    P.way[P.way.length - 1] = st(P.way[P.way.length - 1].e, P.ans, `${P.ans}`);
    P.est = estOf(P); P.mist = mistAdd(P);
    return P;
  }
  function mistAdd(P) {
    const { a, b, c } = P; if (c != null) return cleanMist(P, [mk(str(add(add(parse(a), parse(b)), parse(c))) === P.ans ? S(S(a, b, '+'), '1', '+') : null, 'בדקו שוב את ההשלמה לשלם.'), mk(rightAlign(rightAlign(a, b, '+'), c, '+'), 'יישרתם לפי הספרה האחרונה. נקודה מתחת לנקודה: עשיריות עם עשיריות.')]);
    const L = [];
    L.push(mk(addNoCarry(a, b), `שכחתם את ההעברה: 10 עשיריות הן שלם אחד (ו-10 מאיות הן עשירית אחת).`));
    L.push(mk(rightAlign(a, b, '+'), `חיברתם ספרות שלא באותו ערך (${dp(a) !== dp(b) ? `${dp(a) > dp(b) ? b : a} – עשיריות, לא מאיות` : 'נקודה מתחת לנקודה'}).`));
    // "2.6 + 0.8 = 2.14": כתבו את סכום העשיריות כמו שהוא
    if (dp(a) || dp(b)) L.push(mk(String(Number(String(a).replace('.', '')) + Number(String(b).replace('.', ''))), 'חיברתם כאילו אין נקודה. התשובה צריכה להיות קרובה לאומדן ' + (P.est ? P.est.v : '') + '.'));
    if (dp(a) === 1 && dp(b) === 1) { const t = Number(String(a).split('.')[1]) + Number(String(b).split('.')[1]); if (t >= 10) L.push(mk(`${Number(intPart(a)) + Number(intPart(b))}.${t}`, `${D(t, 1)} הן ${t} עשיריות = שלם ועוד ${D(t - 10, 1)} – לא "${t}" אחרי הנקודה.`)); }
    return cleanMist(P, L);
  }

  // ======================================================================
  // חיסור במאוזן – חשבון בעל פה
  // ======================================================================
  function subH(lv, only) {
    const fams = { 1: ['back', 'wholeMinus', 'split', 'back'], 2: ['countUp', 'diffLen', 'comp9', 'word', 'back'], 3: ['comp99', 'countUpX', 'missing', 'word', 'countUp'] }[lv];
    const f = only || pick(fams);
    let a, b, way = [], kind = 'calc', strat = '';
    if (f === 'back') { // 5.3 − 0.6: קופצים אחורה לשלם ואז עוד
      const w = R(2, 9), t = R(1, 7), t2 = R(t + 1, 9); a = D(w * 10 + t, 1); b = D(t2, 1); strat = 'back';
      way = [st(`${a} - ${D(t, 1)} - ${D(t2 - t, 1)}`, null, `מפרקים את ${b} ל-${D(t, 1)} ועוד ${D(t2 - t, 1)}: קודם יורדים לשלם`), st(`${w} - ${D(t2 - t, 1)}`, null, `${a} − ${D(t, 1)} = ${w}`), st(null, S(a, b, '-'))];
    } else if (f === 'wholeMinus') { // 3 − 0.4
      const w = R(2, 9), t = R(1, 9); a = String(w); b = D(t, 1); strat = 'back';
      way = [st(`${w - 1} + 1 - ${b}`, null, `${w} = ${w - 1} + 1`), st(`${w - 1} + ${D(10 - t, 1)}`, null, `1 − ${b} = ${D(10 - t, 1)} (משלימים לשלם)`), st(null, S(a, b, '-'))];
    } else if (f === 'split') { // 6.8 − 2.5
      const w1 = R(3, 9), w2 = R(1, w1 - 1); const t2 = R(1, 8), t1 = R(t2 + 1, 9); a = D(w1 * 10 + t1, 1); b = D(w2 * 10 + t2, 1); strat = 'split';
      way = [st(`${w1} - ${w2} + ${D(t1, 1)} - ${D(t2, 1)}`, null, 'שלמים מהשלמים, עשיריות מהעשיריות'), st(`${w1 - w2} + ${D(t1 - t2, 1)}`, null, ''), st(null, S(a, b, '-'))];
    } else if (f === 'countUp') { // 5 − 1.75 / 4.2 − 1.8: סופרים קדימה מהמחסר
      const p = pick([1, 2]); const w = R(3, 9); let x; do x = p === 1 ? R(11, (w - 1) * 10 - 1) : R(101, (w - 1) * 100 - 1); while (x % P10(p) === 0 || (p === 2 && x % 10 === 0));
      a = chance(0.5) ? String(w) : D(w * 10 + R(1, 9), 1); b = D(x, p); if (cmp(parse(b), parse(a)) >= 0) b = D(x % (P10(p) * (w - 1)) || 11, p);
      const up1 = str(sub(parse(String(Math.ceil(num(b)))), parse(b))), W = Math.ceil(num(b)), rest = str(sub(parse(a), parse(String(W))));
      strat = 'countup';
      way = [st(`${b} + ${up1}`, String(W), `סופרים קדימה מ-${b}: ${up1} עד ${W}`), st(`${W} + ${rest}`, a, `ועוד ${rest} עד ${a}`), st(`${up1} + ${rest}`, S(a, b, '-'), 'ההפרש = סכום הקפיצות')];
    } else if (f === 'diffLen') { // 4.65 − 1.2
      const w1 = R(3, 9), w2 = R(1, w1 - 1); let x, y; do { x = R(21, 99); y = R(1, 9); } while (x % 10 === 0 || Math.floor(x / 10) < y);
      a = D(w1 * 100 + x, 2); b = D(w2 * 10 + y, 1); strat = 'split';
      way = [st(`${w1} - ${w2} + ${fracPart(a)} - ${fracPart(b)}`, null, `שלמים לחוד ושברים לחוד. ${b} = ${pad(b, 2)}`), st(`${w1 - w2} + ${S(fracPart(a), fracPart(b), '-')}`, null, ''), st(null, S(a, b, '-'))];
    } else if (f === 'comp9' || f === 'comp99') { // 6.2 − 1.9 → 6.2 − 2 + 0.1 · 7.4 − 2.98
      const p = f === 'comp9' ? 1 : 2, w = R(1, 6), g = f === 'comp9' ? 1 : pick([1, 2]);
      b = D((w + 1) * P10(p) - g, p); a = f === 'comp9' ? D(R((w + 2) * 10 + 1, 99), 1) : D(R((w + 2) * 10 + 1, 99), 1);
      if (num(a) % 1 === 0) a = D(num(a) * 10 + 3, 1);
      const W = String(w + 1), gg = D(g, p); strat = 'comp';
      way = [st(`${a} - ${W} + ${gg}`, null, `${b} קרוב ל-${W}: מורידים ${W}, ואז מחזירים את ${gg} שהורדנו יותר מדי`), st(`${S(a, W, '-')} + ${gg}`, null, `${a} − ${W} = ${S(a, W, '-')}`), st(null, S(a, b, '-'))];
    } else if (f === 'countUpX') { // 4.05 − 2.8
      const w = R(3, 9), x = R(1, 9) * 10 + 5, y = R(11, 39), A = w * 100 + (x % 100 < 20 ? x % 100 : 5), B = (w - R(1, 2)) * 100 - 100 + y * 10;
      a = D(w * 100 + R(1, 9), 2); b = D((w - 2) * 10 + R(5, 9), 1);
      const W = Math.ceil(num(b)), up1 = str(sub(parse(String(W)), parse(b))), rest = str(sub(parse(a), parse(String(W)))); strat = 'countup';
      way = [st(`${b} + ${up1}`, String(W), `סופרים קדימה מ-${b} עד ${W}`), st(`${W} + ${rest}`, a, `ועוד ${rest} עד ${a}`), st(`${up1} + ${rest}`, S(a, b, '-'), 'ההפרש = סכום הקפיצות')];
      void A; void B;
    } else if (f === 'missing') { // 8.3 − ? = 5.6
      a = D(R(51, 99), 1); const r = D(R(11, num(a) * 10 - 11), 1); const ans = S(a, r, '-');
      const P = { skill: 'subH', lv, fam: f, kind: 'missing', op: '-', a, b: '?', res: r, ans, strat: 'countup' };
      P.text = `איזה מספר חסר? ${M(`${a} − ? = ${r}`)}`;
      P.way = [st(`${a} - ${r}`, ans, `המספר החסר = ${a} − ${r} (כמה צריך להוריד מ-${a} כדי להגיע ל-${r})`), st(`${r} + ${ans}`, a, 'בדיקה: מחברים בחזרה')];
      P.est = { t: `${round1(a)} - ${round1(r)}`, v: str(sub(parse(round1(a)), parse(round1(r)))) };
      P.mist = cleanMist(P, [mk(S(a, r, '+'), `חיברתם. מחפשים כמה להוריד מ-${a} כדי לקבל ${r}.`), mk(smallFromBig(a, r), 'חיסרתם בכל עמודה את הקטן מהגדול. פורטים שלם ל-10 עשיריות.')]);
      return P;
    } else { // word
      const t = pick(WORD_SUB); const p2 = lv === 3;
      a = p2 ? D(RZ(31, 99), 1) : D(RZ(31, 99), 1); b = p2 ? D(RZ(101, 299), 2) : D(RZ(11, 29), 1);
      if (num(a) % 1 === 0) a = D(num(a) * 10 + 4, 1);
      if (cmp(parse(b), parse(a)) >= 0) b = D(15, 1);
      const w = t(a, b); kind = 'word'; strat = 'countup';
      const W = Math.ceil(num(b)), up1 = str(sub(parse(String(W)), parse(b))), rest = str(sub(parse(a), parse(String(W))));
      way = up1 === '0' ? [st(`${a} - ${b}`, S(a, b, '-'), '')] : [st(`${b} + ${up1}`, String(W), `סופרים קדימה מ-${b} עד ${W}`), st(`${W} + ${rest}`, a, `ועוד ${rest} עד ${a}`), st(`${up1} + ${rest}`, S(a, b, '-'), 'ההפרש = סכום הקפיצות')];
      const P = { skill: 'subH', lv, fam: f, kind, op: '-', a, b, ans: S(a, b, '-'), way, strat, text: w.t, unit: w.u };
      P.est = estOf(P); P.mist = mistSub(P); return P;
    }
    const P = { skill: 'subH', lv, fam: f, kind, op: '-', a, b, ans: S(a, b, '-'), way, strat };
    if (P.way[P.way.length - 1].v == null) P.way[P.way.length - 1].v = P.ans;
    P.est = estOf(P); P.mist = mistSub(P);
    return P;
  }
  function mistSub(P) {
    const { a, b } = P, L = [];
    L.push(mk(smallFromBig(a, b), 'חיסרתם בכל עמודה את הקטן מהגדול. כשאין מספיק – פורטים (שלם = 10 עשיריות, עשירית = 10 מאיות).'));
    L.push(mk(rightAlign(a, b, '-'), 'חיסרתם ספרות שלא באותו ערך. נקודה מתחת לנקודה – ומשלימים אפס.'));
    L.push(mk(bringDown(a, b), `"הורדתם" ספרה בלי להשלים אפס: ${a} = ${pad(a, dp(b))}.`));
    const ia = Number(String(a).replace('.', '')), ib = Number(String(b).replace('.', ''));
    if (dp(a) === dp(b) && ia > ib) L.push(mk(String(ia - ib), 'חיסרתם כאילו אין נקודה. בדקו מול האומדן.'));
    L.push(mk(noReduce(a, b), 'פרטתם אבל לא הקטנתם את הספרה שממנה פרטתם.'));
    return cleanMist(P, L);
  }

  // ======================================================================
  // חיבור במאונך
  // ======================================================================
  function addV(lv, only) {
    const fams = { 1: ['same1', 'same2', 'same2'], 2: ['diff', 'wholeDec', 'diff', 'word'], 3: ['three', 'p3', 'digit', 'word', 'diff'] }[lv];
    const f = only || pick(fams);
    let a, b, c = null, kind = 'calc';
    const nz = p => { let f; do f = R(1, P10(p) - 1); while (f % 10 === 0); return f; }; // ספרה אחרונה לא אפס
    const rnd2 = (iMax, p) => D(R(1, iMax) * P10(p) + nz(p), p);
    for (let guard = 0; ; guard++) {
      if (f === 'same1') { a = rnd2(29, 1); b = rnd2(19, 1); }
      else if (f === 'same2') { a = rnd2(49, 2); b = rnd2(29, 2); }
      else if (f === 'diff' || f === 'word') { a = rnd2(lv === 3 ? 99 : 49, 2); b = rnd2(lv === 3 ? 99 : 29, 1); if (chance(0.5)) [a, b] = [b, a]; }
      else if (f === 'wholeDec') { a = String(R(3, 49)); b = rnd2(19, pick([1, 2])); if (chance(0.5)) [a, b] = [b, a]; }
      else if (f === 'three') { a = rnd2(29, 2); b = rnd2(9, 1); c = String(R(2, 19)); if (chance(0.5)) c = rnd2(9, 1); kind = 'calc3'; }
      else if (f === 'p3' || f === 'digit') { a = rnd2(29, 3); b = rnd2(19, pick([1, 2])); if (chance(0.5)) [a, b] = [b, a]; }
      const nums = c != null ? [a, b, c] : [a, b];
      if (nums.some(x => /\.\d*0$/.test(x))) continue;
      const L = vlay(nums, '+');
      const okC = lv === 1 ? L.nCarry >= 1 && L.nCarry <= 2 : L.nCarry >= 1;
      if (okC || guard > 60) break;
    }
    const nums = c != null ? [a, b, c] : [a, b], L = vlay(nums, '+');
    const P = { skill: 'addV', lv, fam: f, kind: f === 'word' ? 'word' : f === 'digit' ? 'digit' : kind, op: '+', a, b, c, ans: str(nums.map(parse).reduce(add)), lay: L };
    if (f === 'word') { const w = pick(WORD_ADD)(a, b); P.text = w.t; P.unit = w.u; }
    P.way = wayV(P);
    P.est = estOf(P); P.mist = c != null ? cleanMist(P, [mk(rightAlign(rightAlign(a, b, '+'), c, '+'), 'יישרתם לפי הספרה האחרונה. נקודה מתחת לנקודה.')]) : mistAdd(P);
    if (f === 'digit') { // ספרה חסרה באחד המחוברים
      const di = L.rows[0].digits.map((d, k) => (d && !L.rows[0].pad[k] ? k : -1)).filter(k => k >= 0), k = pick(di);
      P.hide = { row: 0, col: k, digit: L.rows[0].digits[k] }; P.kind = 'digit'; P.digitAns = L.rows[0].digits[k];
    }
    return P;
  }
  // שלבי פתרון במאונך: עמודה אחרי עמודה, מימין לשמאל
  function wayV(P) {
    const L = P.lay, out = [], names = colNames(L);
    if (L.rows.some(r => r.pad.some(Boolean))) out.push({ say: `משלימים אפס: ${L.rows.filter(r => r.pad.some(Boolean)).map(r => `${r.s} = ${pad(r.s, L.P)}`).join(', ')}` });
    for (let k = L.W - 1; k >= 0; k--) {
      if (P.op === '+') {
        const ds = L.rows.map(r => Number(r.digits[k] || 0)), cin = k + 1 < L.W ? L.carry[k + 1] || 0 : 0, s = ds.reduce((x, y) => x + y, 0) + cin;
        if (!L.rows.some(r => r.digits[k]) && !cin) continue;
        out.push({ col: k, say: `${names[k]}: ${ds.join(' + ')}${cin ? ` + ${cin} (העברה)` : ''} = ${s}${s >= 10 && k > 0 ? ` → כותבים ${s % 10}, מעבירים 1` : ''}` });
      } else {
        const t = L.newTop[k], bb = Number(L.rows[1].digits[k] || 0);
        if (!L.rows[0].digits[k] && !L.rows[1].digits[k]) continue;
        out.push({ col: k, say: `${names[k]}: ${L.ten[k] ? `פורטים → ${t}` : t} − ${bb} = ${t - bb}` });
      }
    }
    out.push({ say: `התשובה: ${P.ans}` });
    return out;
  }
  function colNames(L) {
    const n = ['אחדות', 'עשרות', 'מאות', 'אלפים', 'עשרות אלפים', 'מאות אלפים', 'מיליונים', 'עשרות מיליונים'], f = ['עשיריות', 'מאיות', 'אלפיות'];
    return Array(L.W).fill(0).map((_, k) => (k < L.I ? n[L.I - 1 - k] : f[k - L.I]));
  }

  // ======================================================================
  // חיסור במאונך
  // ======================================================================
  function subV(lv, only) {
    const fams = { 1: ['same1', 'same2', 'same2'], 2: ['shortTop', 'wholeDec', 'shortTop', 'word'], 3: ['zeros', 'wholeP3', 'digit', 'word', 'zeros'] }[lv];
    const f = only || pick(fams);
    let a, b;
    const nz = p => { let f; do f = R(1, P10(p) - 1); while (f % 10 === 0); return f; };
    const rnd2 = (lo, hi, p) => D(R(lo, hi) * P10(p) + nz(p), p);
    for (let guard = 0; ; guard++) {
      if (f === 'same1') { a = rnd2(5, 49, 1); b = rnd2(1, 19, 1); }
      else if (f === 'same2') { a = rnd2(5, 49, 2); b = rnd2(1, 19, 2); }
      else if (f === 'shortTop' || f === 'word') { a = rnd2(4, lv === 3 ? 99 : 39, 1); b = rnd2(1, 19, 2); }
      else if (f === 'wholeDec') { a = String(R(4, 30)); b = rnd2(1, 9, pick([1, 2])); }
      else if (f === 'zeros') { const w = R(2, 30), z = pick([[0, 0, 3], [0, 5, 2], [0, 0, 2], [0, 3, 2]]); a = z[2] === 3 ? `${w}.00${R(1, 9)}` : `${w}.${z[0]}${z[1] || R(1, 9)}`; b = rnd2(1, w - 1, pick([2, 2, 3])); if (/\.\d*0$/.test(a)) a = `${w}.0${R(1, 9)}`; }
      else if (f === 'wholeP3' || f === 'digit') { a = f === 'digit' ? rnd2(5, 49, 2) : String(pick([10, 20, 5, 8, 12, 30])); b = rnd2(1, Math.max(1, Math.floor(num(a)) - 1), f === 'digit' ? 2 : pick([2, 3])); }
      if (/\.\d*0$/.test(a) || /\.\d*0$/.test(b)) continue;
      if (cmp(parse(b), parse(a)) >= 0) continue;
      const L = vlay([a, b], '-');
      const ok = lv === 1 ? L.nBorrow >= 1 && L.nBorrow <= 2 && dp(a) === dp(b) : f === 'zeros' || f === 'wholeP3' ? L.across0 : L.nBorrow >= 1 && dp(a) < dp(b) || (f === 'wholeDec' && L.nBorrow >= 1) || (f === 'digit' && L.nBorrow >= 1);
      if (ok || guard > 80) break;
    }
    const L = vlay([a, b], '-');
    const P = { skill: 'subV', lv, fam: f, kind: f === 'word' ? 'word' : f === 'digit' ? 'digit' : 'calc', op: '-', a, b, ans: S(a, b, '-'), lay: L };
    if (f === 'word') { const w = pick(WORD_SUB)(a, b); P.text = w.t; P.unit = w.u; }
    P.way = wayV(P); P.est = estOf(P); P.mist = mistSub(P);
    if (f === 'digit') { // ספרה חסרה בתוצאה – ההפך: ספרה חסרה במחסר
      const di = L.rows[1].digits.map((d, k) => (d && !L.rows[1].pad[k] ? k : -1)).filter(k => k >= 0), k = pick(di);
      P.hide = { row: 1, col: k, digit: L.rows[1].digits[k] }; P.digitAns = L.rows[1].digits[k];
    }
    return P;
  }

  // ======================================================================
  // כפל
  // ======================================================================
  function mulG(lv, only) {
    const fams = { 1: ['decWhole', 'decWhole', 'pow10', 'decWhole2'], 2: ['tt', 'tt', 'wt', 'zeroEnd', 'word'], 3: ['ht', 'zeroIn', 'tt2', 'fromInt', 'word'] }[lv];
    const f = only || pick(fams);
    let a, b, kind = 'calc';
    if (f === 'decWhole') { a = D(RZ(2, 9), 1); b = String(R(2, 9)); if (chance(0.3)) a = D(RZ(11, 29), 1); }
    else if (f === 'decWhole2') { a = D(pick([25, 15, 35, 45, 75, 12, 24, 36]), 2); b = String(R(2, 6)); }
    else if (f === 'pow10') { a = pick([D(RZ(11, 99), 2), D(RZ(101, 999), 3), D(RZ(11, 99), 1)]); b = pick(['10', '100']); }
    else if (f === 'tt') { a = D(RZ(2, 9), 1); b = D(RZ(2, 9), 1); }
    else if (f === 'zeroEnd') { const z = pick([[5, 4], [5, 6], [5, 8], [2, 5], [4, 5], [6, 5], [5, 2]]); a = D(z[0], 1); b = D(z[1], 1); }
    else if (f === 'wt') { a = D(RZ(11, 39), 1); b = D(RZ(2, 9), 1); }
    else if (f === 'ht') { a = D(pick([25, 15, 12, 35, 45, 75, 24]), 2); b = D(RZ(2, 9), 1); }
    else if (f === 'zeroIn') { a = D(RZ(1, 9), 2); b = D(RZ(2, 9), 1); }
    else if (f === 'tt2') { a = D(RZ(11, 39), 1); b = D(RZ(11, 25), 1); }
    else if (f === 'fromInt') { a = D(RZ(11, 49), 1); b = D(RZ(11, 29), 1); kind = 'fromInt'; }
    else { a = D(R(11, 99) * (chance(0.5) ? 1 : 1), 1); b = D(RZ(2, 9), 1); if (num(a) % 1 === 0) a = D(num(a) * 10 + 5, 1); kind = 'word'; }
    if (chance(0.5) && f !== 'pow10' && f !== 'fromInt' && f !== 'decWhole' && f !== 'decWhole2') [a, b] = [b, a];
    const P = { skill: 'mul', lv, fam: f, kind, op: 'x', a, b, ans: S(a, b, 'x') };
    const ia = Number(a.replace('.', '')), ib = Number(b.replace('.', '')), pa = dp(a), pb = dp(b), prod = ia * ib;
    P.int = { a: String(ia), b: String(ib), prod: String(prod), places: pa + pb, raw: pad(N(prod, pa + pb), pa + pb) };
    if (f === 'word') { const w = pick(WORD_MUL)(a, b); P.text = w.t; P.unit = w.u; }
    if (f === 'fromInt') P.text = `ידוע ש-${M(`${ia} × ${ib} = ${prod}`)}. כמה זה ${M(`${a} × ${b}`)}?`;
    // שלבי פתרון: (1) כופלים בלי נקודה, (2) סופרים ספרות אחרי הנקודה, (3) מחזירים את הנקודה, (4) מוחקים אפסים בסוף
    P.way = [st(`${ia} x ${ib}`, String(prod), `כופלים בלי הנקודות: ${ia} × ${ib} = ${prod}`),
      { say: `סופרים ספרות אחרי הנקודה בשני הגורמים: ${pa} + ${pb} = ${pa + pb}`, n: pa + pb },
      { say: `${pa + pb === 0 ? '' : `מזיזים את הנקודה ${pa + pb} מקומות שמאלה: `}${P.int.raw}`, raw: P.int.raw }];
    if (P.int.raw !== P.ans) P.way.push({ say: `אפס בסוף אחרי הנקודה לא משנה את הערך: ${P.int.raw} = ${P.ans}` });
    // מודל שטח (פירוק לפי ערך ספרה) – רק כששני הגורמים עם ספרה אחת אחרי הנקודה ולא גדולים מדי
    if (pa <= 1 && pb <= 1 && num(a) < 10 && num(b) < 10) P.area = areaParts(a, b);
    P.est = estOf(P);
    const L = [];
    L.push(mk(placeAs(a, b, Math.max(pa, pb)), `שמתם את הנקודה כמו בחיבור (${Math.max(pa, pb)} ${Math.max(pa, pb) === 1 ? 'ספרה' : 'ספרות'}). בכפל <b>סופרים</b> את כל הספרות אחרי הנקודה בשני הגורמים: ${pa} + ${pb} = ${pa + pb}.`));
    if (pa + pb >= 2) L.push(mk(placeAs(a, b, pa + pb - 1), `ספרתם ${pa + pb - 1} ${pa + pb - 1 === 1 ? 'ספרה' : 'ספרות'} אחרי הנקודה – צריך ${pa + pb}.`));
    L.push(mk(placeAs(a, b, pa + pb + 1), `ספרתם יותר מדי ספרות אחרי הנקודה – צריך ${pa + pb}.`));
    L.push(mk(wholeApart(a, b), 'כפלתם שלמים לחוד ועשרוניים לחוד – זה לא עובד בכפל (חסרים חלקים, ראו מודל השטח).'));
    if (/0$/.test(P.int.raw.split('.')[1] || '') && pa + pb >= 2) L.push(mk(placeAs(String(prod).replace(/0+$/, ''), '1', pa + pb), `מחקתם את האפס לפני שספרתם ספרות. קודם ממקמים את הנקודה (${P.int.raw}), ורק אז מוחקים אפס בסוף.`));
    P.mist = cleanMist(P, L);
    return P;
  }
  // מודל שטח: a × b בפירוק לשלמים ועשיריות → חלקים {r: גורם בשורה, c: גורם בעמודה, v}
  function areaParts(a, b) {
    const parts = s => { const w = intPart(s), f = fracPart(s); return [w !== '0' ? w : null, f !== '0' ? f : null].filter(Boolean); };
    const A = parts(a), B = parts(b), cells = [];
    A.forEach(x => B.forEach(y => cells.push({ r: x, c: y, v: S(x, y, 'x') })));
    return { A, B, cells };
  }

  // ======================================================================
  // המרת שבר פשוט לשבר עשרוני (יחידה 6) – קודם השיטה הכללית (הרחבה ל-10/100/1000, חילוק), אחר כך שברים מיוחדים ומחזוריות
  // ======================================================================
  const gcdN = (a, b) => (b ? gcdN(b, a % b) : a);
  // חילוק ארוך עם מעקב אחרי השאריות: {int, pre, rep, rems[]} – rep ריק = מסתיים
  function divDec(n, d) {
    const int = Math.floor(n / d); let r = n % d; const digs = [], rems = [], seen = new Map();
    while (r !== 0 && !seen.has(r) && digs.length < 40) { seen.set(r, digs.length); rems.push(r); r *= 10; digs.push(Math.floor(r / d)); r %= d; }
    if (r === 0) return { int, pre: digs.join(''), rep: '', rems, term: true };
    const k = seen.get(r); return { int, pre: digs.slice(0, k).join(''), rep: digs.slice(k).join(''), rems, term: false };
  }
  const repKey = x => (x.term ? `${x.int}${x.pre ? '.' + x.pre : ''}` : `${x.int}.${x.pre}(${x.rep})`);
  // הצגה: 0.333... (המחזור מסומן בקו מעל) – רק לתצוגה
  const repShow = (x, times = 3) => (x.term ? repKey(x) : `${x.int}.${x.pre}${x.rep.repeat(x.rep.length > 2 ? 2 : times)}...`);
  // מכפיל שמביא את המכנה ל-10/100/1000 (null אם אין)
  const expTo = d => { for (const t of [10, 100, 1000]) if (t % d === 0) return { k: t / d, t }; return null; };
  const termDen = d => { d /= gcdN(d, 10 ** 6); while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
  const FR = (n, d) => `${n}/${d}`;
  function conv(lv, only) {
    const fams = { 1: ['exp10', 'exp100', 'exp100', 'exp10'], 2: ['exp1000', 'div', 'mixedNum', 'cmp', 'exp100'], 3: ['rep', 'rep', 'cls', 'approx', 'special8', 'div'] }[lv];
    const f = only || pick(fams);
    let n, d, w = 0, kind = 'calc';
    const red = (a, b) => gcdN(a, b) === 1;
    const pickND = dens => { for (;;) { const dd = pick(dens), nn = R(1, dd - 1); if (red(nn, dd)) return [nn, dd]; } };
    if (f === 'exp10') [n, d] = pickND([2, 5, 5, 10]);
    else if (f === 'exp100') [n, d] = pickND([4, 20, 25, 50, 4, 20]);
    else if (f === 'exp1000') [n, d] = pickND([8, 40, 125, 200, 8]);
    else if (f === 'div') [n, d] = lv === 3 ? pickND([16, 32, 80]) : pickND([8, 8, 40, 16]);
    else if (f === 'mixedNum') { [n, d] = pickND([2, 4, 5, 8, 20, 25]); w = R(1, 9); }
    else if (f === 'special8') { n = pick([1, 3, 5, 7]); d = 8; }
    else if (f === 'cmp') [n, d] = pickND([4, 5, 8, 20, 25]);
    else if (f === 'rep') [n, d] = pick([[1, 3], [2, 3], [1, 9], [2, 9], [4, 9], [5, 9], [7, 9], [1, 7], [1, 6], [5, 6], [1, 11], [2, 11]]);
    else if (f === 'cls') [n, d] = pick([[1, 3], [1, 8], [2, 5], [5, 6], [3, 20], [1, 9], [7, 25], [1, 7], [3, 16], [4, 15], [9, 40], [2, 3]]);
    else [n, d] = pick([[1, 3], [2, 3], [1, 6], [5, 6], [1, 7], [2, 9], [5, 9], [1, 12], [7, 12]]);
    const x = divDec(n, d), e = expTo(d);
    const P = { skill: 'conv', lv, fam: f, kind, n, d, w, x, term: x.term, op: 'conv' };
    P.ans = w ? `${w}${repKey(x).slice(1)}` : repKey(x);
    P.show = w ? `${w}${repShow(x).slice(1)}` : repShow(x);
    // דרך הפתרון: הרחבה כשאפשר, אחרת חילוק (שאריות)
    if (e) P.way = [{ say: `מרחיבים פי ${e.k}: ${FR(n, d)} = ${FR(n * e.k, e.t)}`, e: `${n} x ${e.k}`, v: String(n * e.k) }, { say: `${FR(n * e.k, e.t)} = ${str(N(n * e.k, String(e.t).length - 1))}`, v: str(N(n * e.k, String(e.t).length - 1)) }];
    else P.way = [{ say: `אי אפשר להגיע ל-10, 100 או 1000 (${d} ${termDen(d) ? '' : 'לא '}מתחלק רק ב-2 וב-5) – מחלקים ${n} : ${d}` },
      ...x.rems.slice(0, 7).map((r, i) => ({ say: `שארית ${r} → ${r * 10} : ${d} = ${Math.floor(r * 10 / d)}, נשאר ${(r * 10) % d}`, rem: r, dig: Math.floor(r * 10 / d) })),
      { say: x.term ? `השארית 0 – החילוק נגמר: ${repKey(x)}` : `השארית ${x.rems[x.pre.length]} חזרה – מכאן הספרות ${x.rep} חוזרות שוב ושוב: ${repShow(x)}` }];
    if (w) P.way.unshift({ say: `השלם נשאר ${w}, ממירים רק את ${FR(n, d)}` });
    // אומדן: קרוב לאיזה עוגן (0, רבע, חצי, שלושה רבעים, 1)
    const v = n / d, anchors = [[0, '0'], [0.25, '0.25'], [0.5, '0.5'], [0.75, '0.75'], [1, '1']], an = anchors.reduce((b, a) => (Math.abs(a[0] - v) < Math.abs(b[0] - v) ? a : b));
    P.est = { t: `${FR(n, d)} ≈`, v: w ? String(w + Number(an[1])) : an[1], side: v > 0.5 ? 'יותר מחצי' : v < 0.5 ? 'פחות מחצי' : 'בדיוק חצי' };
    // טעויות אופייניות
    const L = [];
    L.push(mk(`${w}.${n}${d}`.replace(/^0\./, '0.'), `כתבתם את המונה והמכנה אחרי הנקודה. ${FR(n, d)} הוא ${n} חלקים מתוך ${d}, לא "${n}${d}".`));
    L.push(mk(w ? `${w}.${n}` : `0.${n}`, `${FR(n, d)} אינו ${n} עשיריות (זה נכון רק כשהמכנה 10).`));
    if (!x.term) L.push(mk(`${x.int}.${x.pre}${x.rep}`, `זה רק ההתחלה – החילוק לא נגמר, הספרות ${x.rep} חוזרות. אפשר לכתוב ${repShow(x)} או לציין "בקירוב".`));
    if (d > 0 && !x.term) L.push(mk(`${x.int}.${d}`, `${FR(n, d)} אינו ${x.int}.${d}.`));
    if (lv === 2 && e) L.push(mk(str(N(n * e.k, String(e.t).length)), `שימו לב לכמה אפסים: ${FR(n * e.k, e.t)} – ${String(e.t).length - 1} ספרות אחרי הנקודה.`));
    P.mist = L.filter(m => m && m.v && m.why && m.v !== P.ans).filter((m, i, A) => A.findIndex(y => y.v === m.v) === i);
    if (f === 'rep') { P.kind = 'rep'; P.text = `כתבו את ${FR(n, d)} כשבר עשרוני.`; }
    else if (f === 'cls') { P.kind = 'cls'; P.text = `האם ${FR(n, d)} נכתב כשבר עשרוני <b>מסתיים</b> או <b>מחזורי</b>?`; P.ansCls = x.term ? 'מסתיים' : 'מחזורי'; }
    else if (f === 'approx') { P.kind = 'approx'; const h = Math.round(v * 100); P.approx = D(h, 2); P.text = `כתבו את ${FR(n, d)} כשבר עשרוני <b>בקירוב</b>, עד המאיות.`; }
    else if (f === 'cmp') { P.kind = 'cmp'; const other = str(add(parse(P.ans), parse(pick(['0.05', '0.1', '0.01', '0.15'])))), lo = chance(0.5); P.other = lo ? str(sub(parse(P.ans), parse('0.05'))) : other; if (num(P.other) <= 0) P.other = other; P.text = `מה גדול יותר: ${FR(n, d)} או ${P.other}?`; P.ansCmp = num(P.ans) > num(P.other) ? 'frac' : 'dec'; }
    return P;
  }

  const GEN = { mul: mulG, addH, addV, subH, subV, conv };
  function make(skill, lv, only) {
    for (let t = 0; t < 50; t++) {
      const P = GEN[skill](lv, only);
      if (P && P.ans && !/-/.test(P.ans) && P.mist) return P;
    }
    throw new Error('no problem ' + skill + lv);
  }
  // רשימה בלי כפילויות; level: 1/2/3 או 'mix' (מדורג – מהקל לקשה)
  function list(skill, level, n, o = {}) {
    const out = [], keys = new Set();
    const lvOf = i => (level === 'mix' ? (i < Math.ceil(n / 3) ? 1 : i < Math.ceil(2 * n / 3) ? 2 : 3) : level);
    for (let i = 0, g = 0; out.length < n && g < n * 60; g++) {
      const lv = lvOf(out.length), P = make(skill, lv, o.only);
      if (o.noWord && (P.kind === 'word')) continue;
      if (o.calcOnly && P.kind !== 'calc' && P.kind !== 'calc3') continue;
      const k = P.skill === 'conv' ? `${P.w}|${P.n}/${P.d}|${P.kind}` : `${P.a}|${P.b}|${P.c}|${P.kind}`;
      if (keys.has(k)) continue;
      keys.add(k); out.push(P); void i;
    }
    return out;
  }
  // סבירות (לשיעור ולמשחק): האם התשובה קרובה לאומדן
  const near = (P, v) => Math.abs(num(v) - num(P.est.v)) <= Math.max(1, num(P.est.v) * 0.35);


  // ======================================================================
  // חיבור במאונך במספרים שלמים (כיתות ב'–ה') – אותו לוח ואותו משחק (מנוף הספרות), בלי שברים עשרוניים
  // ======================================================================
  const WORD_W = [
    (a, b) => ({ t: `בספרייה ${a} ספרים בחדר אחד ו-${b} ספרים בחדר השני. כמה ספרים יש בשני החדרים?`, u: 'ספרים' }),
    (a, b) => ({ t: `בחנות נמכרו ${a} חולצות ביום ראשון ו-${b} חולצות ביום שני. כמה חולצות נמכרו בשני הימים?`, u: 'חולצות' }),
    (a, b) => ({ t: `באצטדיון ${a} צופים בשער אחד ו-${b} צופים בשער השני. כמה צופים יש בסך הכול?`, u: 'צופים' }),
    (a, b) => ({ t: `לדנה היו ${a} שקלים. היא קיבלה עוד ${b} שקלים. כמה שקלים יש לה עכשיו?`, u: 'שקלים' }),
    (a, b) => ({ t: `בבית ספר אחד ${a} תלמידים ובבית ספר אחר ${b} תלמידים. כמה תלמידים בשני בתי הספר?`, u: 'תלמידים' })
  ];
  // שלבי המשחק לפי כיתה: n מספרים, d = מספר ספרות לכל מחובר, carry = none/some/many, max = תקרת הסכום, mis = מספר קצר כתוב בצד הלא נכון
  const WSTAGES = {
    2: [{ name: 'בלי העברה', icon: '🧱', d: [2, 2], carry: 'none', max: 99 }, { name: 'עם העברה', icon: '🔟', d: [2, 2], carry: 'some', max: 100 }, { name: 'דו-ספרתי וחד-ספרתי', icon: '📏', d: [2, 1], carry: 'some', max: 100, mis: true }, { name: 'שלושה מחוברים', icon: '🏢', d: [2, 1, 1], carry: 'some', max: 100 }, { name: 'בעיות מילוליות', icon: '📖', d: [2, 2], carry: 'some', max: 100, word: true }],
    3: [{ name: 'מאות, עשרות, יחידות', icon: '🧱', d: [3, 3], carry: 'none', max: 999 }, { name: 'עם העברה', icon: '🔟', d: [3, 3], carry: 'some', max: 999 }, { name: 'מספרים באורך שונה', icon: '📏', d: [3, 2], carry: 'some', max: 999, mis: true }, { name: 'שלושה מחוברים', icon: '🏢', d: [3, 2, 2], carry: 'some', max: 999 }, { name: 'בעיות מילוליות', icon: '📖', d: [3, 3], carry: 'some', max: 999, word: true }],
    '3b': [{ name: 'עם העברה', icon: '🧱', d: [3, 3], carry: 'some', max: 999 }, { name: 'אלפים ומאות', icon: '🏗️', d: [4, 3], carry: 'some', max: 9999, mis: true }, { name: 'כמה העברות', icon: '🔟', d: [4, 4], carry: 'many', max: 9999 }, { name: 'שלושה מחוברים', icon: '🏢', d: [4, 3, 2], carry: 'some', max: 9999 }, { name: 'בעיות מילוליות', icon: '📖', d: [4, 3], carry: 'some', max: 9999, word: true }],
    4: [{ name: 'אלפים', icon: '🧱', d: [4, 4], carry: 'some', max: 9999 }, { name: 'עשרות אלפים', icon: '🏗️', d: [5, 3], carry: 'some', max: 99999, mis: true }, { name: 'כמה העברות', icon: '🔟', d: [6, 5], carry: 'many', max: 999999 }, { name: 'שלושה מחוברים', icon: '🏢', d: [5, 5, 4], carry: 'some', max: 999999 }, { name: 'בעיות מילוליות', icon: '📖', d: [6, 5], carry: 'some', max: 999999, word: true }],
    5: [{ name: 'מאות אלפים', icon: '🧱', d: [5, 5], carry: 'many', max: 999999 }, { name: 'מספרים באורך שונה', icon: '📏', d: [6, 4], carry: 'some', max: 999999, mis: true }, { name: 'עד מיליונים', icon: '🏗️', d: [7, 6], carry: 'many', max: 9999999 }, { name: 'שלושה מחוברים', icon: '🏢', d: [6, 6, 5], carry: 'many', max: 9999999 }, { name: 'בעיות מילוליות', icon: '📖', d: [7, 6], carry: 'some', max: 9999999, word: true }]
  };
  const wkey = (grade, sem) => (grade === 3 && sem === 2 ? '3b' : grade);
  function estW(nums) {
    const rd = s => { const n = Number(s), len = String(n).length; if (len <= 2) return Math.round(n / 10) * 10; const u = 10 ** (len - 2); return Math.round(n / u) * u; };
    const r = nums.map(rd), v = r.reduce((x, y) => x + y, 0);
    return { t: r.join(' + '), v: String(v) };
  }
  function addVW(spec) {
    const rn = d => (d === 1 ? R(2, 9) : R(10 ** (d - 1), 10 ** d - 1));
    let nums, L, g = 0;
    for (; g < 400; g++) {
      nums = spec.d.map(d => String(rn(d)));
      if (chance(0.5) && nums.length === 2 && spec.d[0] === spec.d[1]) { /* שני מחוברים באותו אורך – בלי החלפה */ }
      const sum = nums.reduce((x, y) => x + Number(y), 0);
      if (sum > spec.max || nums[0] === nums[1]) continue;
      if (nums.some(x => x.length > 1 && /0$/.test(x) && chance(0.6))) continue; // בלי יותר מדי אפסים בסוף
      L = vlay(nums, '+');
      const c = L.nCarry;
      if (spec.carry === 'none' ? c === 0 : spec.carry === 'some' ? c >= 1 : c >= 2) break;
    }
    if (g >= 400) return null;
    if (chance(0.5) && spec.d[0] !== spec.d[1]) { /* הסדר כפי שנוצר: הארוך ראשון */ }
    const ans = String(nums.reduce((x, y) => x + Number(y), 0));
    const P = { skill: 'addV', whole: true, lv: 1, fam: spec.word ? 'word' : 'whole', kind: spec.word ? 'word' : nums.length > 2 ? 'calc3' : 'calc', op: '+', a: nums[0], b: nums[1], c: nums[2] != null ? nums[2] : null, ans, lay: L, misalign: !!spec.mis };
    if (spec.word) { const w = pick(WORD_W)(nums[0], nums[1]); P.text = w.t; P.unit = w.u; }
    P.way = wayV(P);
    P.est = (e => ({ t: e.t, v: e.v }))(estW(nums));
    const m = [mk(addNoCarry(nums[0], nums[1]), 'שכחתם את ההעברה: כשסכום העמודה הוא 10 או יותר – כותבים את האחדות ומעבירים 1 לעמודה הבאה.')];
    if (nums.length === 2 && nums[0].length !== nums[1].length) { const x = nums[0].length > nums[1].length ? [nums[0], nums[1]] : [nums[1], nums[0]]; m.push(mk(String(Number(x[0]) + Number(x[1]) * 10 ** (x[0].length - x[1].length)), 'חיברתם ספרות שלא באותו ערך. היחידות צריכות לעמוד מתחת ליחידות.')); }
    P.mist = cleanMist(P, m);
    return P;
  }
  // חיסור במאונך בשלמים (כלי ההמחשה למורה, מכיתה ב'): תמיד לפחות פריטה אחת
  function subW(key) {
    const st = WSTAGES[key].filter(x => x.d.length === 2 && x.carry !== 'none' && !x.word), spec = pick(st);
    const rn = d => (d === 1 ? R(2, 9) : R(10 ** (d - 1), 10 ** d - 1));
    for (let g = 0; g < 400; g++) {
      const a = rn(Math.max(...spec.d)), b = rn(Math.min(...spec.d));
      if (b >= a || a % 10 === 0) continue;
      const L = vlay([String(a), String(b)], '-');
      if (L.ten.some(Boolean) && (spec.carry !== 'many' || L.ten.filter(Boolean).length >= 2)) return { a: String(a), b: String(b), ans: String(a - b) };
    }
    return { a: '52', b: '27', ans: '25' };
  }
  function makeW(grade, sem, idx) {
    const key = typeof grade === 'string' ? grade : wkey(grade, sem), spec = WSTAGES[key][idx];
    for (let t = 0; t < 30; t++) { const P = addVW(spec); if (P) return P; }
    throw new Error('no whole problem');
  }

  const DOP = { SKILLS, ORDER, GEN, divDec, repKey, repShow, expTo, termDen, make, makeW, subW, addVW, WSTAGES, wkey, estW, list, vlay, wayV, colNames, estOf, round1, areaParts, near, seed,
    parse, str, pad, add, sub, mul, cmp, S, dp, D, num, intPart, fracPart, M, ex, OPS, R: (a, b) => R(a, b), pick: a => pick(a), shuf: a => shuf(a) };
  if (typeof module !== 'undefined' && module.exports) module.exports = DOP;
  root.DOP = DOP;
})(typeof window !== 'undefined' ? window : globalThis);
