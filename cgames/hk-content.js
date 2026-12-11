/* =========================================================
   שמונה לילות של חשיבה – משחק כיתתי לחנוכה (כיתה ו') – תוכן בלבד (בלי DOM, נבדק גם ב-node)
   8 לילות × 3 רמות (מבססים / מיישמים / מאתגרים). כל פריט:
   { night, lv, story, q (HTML), fig (SVG או ''), ans (HTML), val (לבדיקה), hint, ways: [{t, s:[שלבים]}], est (אומדן לפני), meta }
   meta – הנתונים הגולמיים, כדי שבודק בלתי תלוי (tests/qa-hk.js) יחשב את התשובה מחדש.
   כללי תכנית (ו'): בלי אחוזים, עשרוני רק × שלם, מנסרות – רק פאות/מקצועות/קדקודים (בלי שטח ונפח).
   ========================================================= */
(function (root) {
  const CG = root.CG = root.CG || {};
  // אקראיות משלנו (אפשר זרע קבוע לבדיקות)
  let rnd = Math.random;
  const seed = s => { let a = (Number(s) >>> 0) || 1; rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const R = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const r6 = x => Math.round(x * 1e6) / 1e6;
  const fmt = x => { x = r6(x); let s = String(x); const neg = s[0] === '-'; if (neg) s = s.slice(1); let [i, d] = s.split('.'); i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (neg ? '-' : '') + i + (d ? '.' + d : ''); };
  const M = s => `<span class="m" dir="ltr">${s}</span>`;
  const F = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  // שבר מצומצם כ-HTML בלי עטיפה (שלם / שבר / מעורב)
  const frIn = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if (d === 1) return fmt(n); if (n > d) return `${Math.floor(n / d)}${F(n % d, d)}`; return F(n, d); };
  const FR = (n, d) => M(frIn(n, d));
  const MX = (w, n, d) => M(`${w}${F(n, d)}`);
  const ILS = x => `${M(fmt(x))} ₪`;
  const LV_NAME = { 1: 'מבססים', 2: 'מיישמים', 3: 'מאתגרים' };

  // ---------- ציורים קטנים (SVG) ----------
  const jugSvg = (fill) => { const h = Math.max(4, Math.min(1, fill) * 100), body = 'M40 22 h40 v10 q28 10 28 42 v40 q0 12 -12 12 h-72 q-12 0 -12 -12 v-40 q0 -32 28 -42 z';
    return `<svg class="hk-fig" viewBox="0 0 120 132" width="120" aria-hidden="true"><defs><clipPath id="hkj"><path d="${body}"/></clipPath></defs>
    <path d="${body}" fill="#fff"/><rect x="0" y="${126 - h}" width="120" height="${h}" fill="#f3c34a" clip-path="url(#hkj)"/>
    <path d="${body}" fill="none" stroke="#8a6a1c" stroke-width="3"/><rect x="36" y="12" width="48" height="12" rx="3" fill="#c9a23a"/></svg>`; };
  const candlesSvg = (hs, labels) => { const mx = Math.max(...hs), mn = Math.min(...hs), W = 70 * hs.length + 20;
    return `<svg class="hk-fig" viewBox="0 0 ${W} 170" width="${Math.min(360, W)}" aria-hidden="true">${hs.map((h, i) => { const x = 20 + i * 70, hh = 60 + (mx === mn ? 40 : (h - mn) / (mx - mn) * 60) + (i % 2) * 6, y = 150 - hh;
      return `<rect x="${x}" y="${y}" width="30" height="${hh}" rx="4" fill="#eef1ff" stroke="#6f7bd6" stroke-width="2"/><path d="M${x + 15} ${y - 22} q9 12 0 20 q-9 -8 0 -20z" fill="#ff9d1c"/><text x="${x + 15}" y="166" text-anchor="middle" font-size="16" font-weight="700" fill="#34449f">${labels[i]}</text>`; }).join('')}<line x1="8" y1="150" x2="${W - 8}" y2="150" stroke="#999" stroke-width="2"/></svg>`; };
  // מנסרה ישרה: בסיס מצולע משוכלל בהטלה אלכסונית
  const prismSvg = n => { const cx = 90, cy = 120, rx = 60, ry = 22, H = 80, pts = [];
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + 2 * Math.PI * i / n + (n % 2 ? 0 : Math.PI / n); pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    const top = pts.map(([x, y]) => [x, y - H]), P = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
    const front = i => pts[i][1] >= cy - 0.5 || pts[(i + 1) % n][1] >= cy - 0.5; // צלע בסיס תחתונה "קדמית"
    let s = `<polygon points="${P(top)}" fill="#fff3c4" stroke="#b07a00" stroke-width="2.5"/>`;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, fr = pts[i][1] > cy - 1 && pts[j][1] > cy - 1;
      s += `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${pts[j][0].toFixed(1)}" y2="${pts[j][1].toFixed(1)}" stroke="#b07a00" stroke-width="2.5" ${fr ? '' : 'stroke-dasharray="5 4" opacity=".7"'}/>`;
      const vis = pts[i][1] > cy - ry * 0.98 || front(i);
      s += `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${top[i][0].toFixed(1)}" y2="${top[i][1].toFixed(1)}" stroke="#2f5bd3" stroke-width="2.5" ${pts[i][1] < cy - 1 ? 'stroke-dasharray="5 4" opacity=".7"' : ''}/>`; void vis; }
    return `<svg class="hk-fig" viewBox="0 0 180 160" width="170" aria-hidden="true">${s}</svg>`; };
  const BASE = { 3: 'משולש', 4: 'מרובע', 5: 'מחומש', 6: 'משושה', 7: 'משובע', 8: 'מתומן', 9: 'מצולע עם 9 צלעות', 10: 'מצולע עם 10 צלעות', 12: 'מצולע עם 12 צלעות' };
  const baseName = n => BASE[n] || `מצולע עם ${n} צלעות`;

  /* ===================== לילה 1 – כד השמן (חילוק שברים) ===================== */
  function oil(lv) {
    const C = [];
    if (lv === 1) { // שבר : שבר יחידה, המכנה של המחלק כפולה של המכנה של המחולק
      for (const d of [6, 8, 10, 12]) for (let b = 2; b < d; b++) if (d % b === 0) for (let a = 1; a < b; a++) if (gcd(a, b) === 1) { const k = a * d / b; if (k >= 2 && k <= 10) C.push({ a, b, c: 1, d, w: 0 }); }
    } else if (lv === 2) { // שבר : שבר, מכנים שונים, המחלק לא שבר יחידה
      for (let b = 2; b <= 10; b++) for (let a = 1; a < b; a++) if (gcd(a, b) === 1) for (let d = 3; d <= 12; d++) for (let c = 2; c < d; c++) if (gcd(c, d) === 1 && d !== b && c / d < a / b) { const N = a * d, D = b * c; if (N % D === 0 && N / D >= 2 && N / D <= 9) C.push({ a, b, c, d, w: 0 }); }
    } else { // מספר מעורב : שבר; לפעמים לא יוצא שלם → לילות שלמים + שארית
      for (let w = 1; w <= 3; w++) for (const b of [2, 3, 4, 5, 6, 8]) for (let a = 1; a < b; a++) if (gcd(a, b) === 1) for (const d of [3, 4, 5, 6, 8, 10, 12]) for (let c = 1; c < d; c++) if (gcd(c, d) === 1 && !(c === 1 && d % b === 0)) {
        const N = (w * b + a) * d, D = b * c, k = Math.floor(N / D); if (k >= 3 && k <= 14) C.push({ a, b, c, d, w, rest: N % D !== 0 });
      }
    }
    const p = pick(C), { a, b, c, d, w } = p, N = (w * b + a) * d, D = b * c, k = Math.floor(N / D), restN = N - k * D; // השארית: restN/(b·d) ליטר
    const tot = w ? MX(w, a, b) : FR(a, b), per = FR(c, d), L = lcm(b, d), X = (w * b + a) * (L / b), Y = c * (L / d);
    const q = `בכד נשארו ${tot} ליטר שמן. בכל לילה החנוכייה שורפת ${per} ליטר.<br>${restN ? 'לכמה לילות <b>שלמים</b> יספיק השמן, וכמה שמן יישאר בכד?' : 'לכמה לילות יספיק השמן?'}`;
    const restHTML = restN ? FR(restN, b * d) : '';
    const ans = restN ? `${k} לילות שלמים, ויישארו ${restHTML} ליטר` : `${k} לילות`;
    const ways = [
      { t: 'דרך א – מכנה משותף', s: [[L !== b || w ? M(`${frIn(w * b + a, b)} = ${F(X, L)}`) : '', L !== d ? M(`${frIn(c, d)} = ${F(Y, L)}`) : ''].filter(Boolean).join(' ו-') || `המכנים כבר שווים: ${M(F(X, L))} ו-${M(F(Y, L))}`, `כמה פעמים ${Y === 1 ? 'חלק אחד נכנס' : `נכנסים ${Y} חלקים`} ב-${X} חלקים? ${M(`${X} : ${Y}`)} = ${restN ? `${k} ושארית ${X - k * Y} חלקים` : k}`, restN ? `השארית: ${frIn(X - k * Y, L) === F(X - k * Y, L) ? '' : `${M(F(X - k * Y, L))} = `}${restHTML} ליטר` : ''].filter(Boolean) },
      { t: 'דרך ב – כפל בהופכי', s: [w ? `מעורב לשבר: ${M(`${frIn(w * b + a, b)} = ${F(w * b + a, b)}`)}` : '', `${M(`${F(w * b + a, b)} : ${F(c, d)} = ${F(w * b + a, b)} × ${F(d, c)} = ${frIn(N, D)}`)}`, restN ? `כלומר ${k} לילות שלמים ועוד חלק מלילה. ${M(`${k} × ${F(c, d)} = ${frIn(k * c, d)}`)} ליטר נשרפו, נשארו ${restHTML} ליטר.` : ''].filter(Boolean) }
    ];
    return { story: 'בנס חנוכה כד שמן קטן הספיק לשמונה ימים. גם לנו יש כד…', q, fig: jugSvg((w + a / b) / Math.max(1, w + 1)), ans, val: restN ? `${k}|${restN}/${b * d}` : String(k), hint: `כמה פעמים ${per} נכנס ב-${tot}? אפשר לעבור למכנה משותף ולספור חלקים.`, est: 'האם השמן יספיק ליותר או לפחות מ-5 לילות?', ways, meta: { k: 'oil', w, a, b, c, d } };
  }

  /* ===================== לילה 2 – נרות ושמש (תבניות) ===================== */
  function candles(lv) {
    const tri = k => k * (k + 1) / 2;
    if (lv === 1) { const k = R(3, 8), v = tri(k);
      return { story: 'בכל לילה מוסיפים נר: בלילה הראשון נר אחד, בשני שניים…', q: `כמה נרות (<b>בלי</b> השמש) מדליקים בלילות 1 עד ${k} יחד?`, fig: '', ans: `${v} נרות`, val: String(v), hint: 'כתבו כמה נרות בכל לילה, ואז חברו. אפשר לחבר בזוגות: הראשון עם האחרון…',
        est: 'יותר או פחות מ-20?', ways: [{ t: 'דרך א – טבלה', s: [M(Array.from({ length: k }, (_, i) => i + 1).join(' + ') + ` = ${v}`)] }, { t: 'דרך ב – זוגות', s: [`מחברים את הראשון עם האחרון: ${M(`1 + ${k} = ${k + 1}`)}`, `${k % 2 ? `יש ${(k - 1) / 2} זוגות כאלה ועוד המספר האמצעי ${(k + 1) / 2}` : `יש ${k / 2} זוגות כאלה`}`, M(k % 2 ? `${(k - 1) / 2} × ${k + 1} + ${(k + 1) / 2} = ${v}` : `${k / 2} × ${k + 1} = ${v}`)] }], meta: { k: 'cnd1', n: k } };
    }
    if (lv === 2) { const t = pick(['box', 'back']);
      if (t === 'box') { const B = pick([40, 42, 45, 48, 50]), need = tri(8) + 8, diff = B - need;
        return { story: 'בכל לילה מדליקים גם את השמש – נר אחד נוסף.', q: `בקופסה ${B} נרות. האם היא מספיקה לכל שמונת הלילות, <b>כולל</b> השמש? כמה נרות ${diff >= 0 ? 'יישארו' : 'יחסרו'}?`, fig: '', ans: `צריך 44 נרות, ${diff >= 0 ? `מספיקה – יישארו ${diff}` : `לא מספיקה – יחסרו ${-diff}`}`, val: String(diff), hint: 'קודם: כמה נרות בלי השמש? אחר כך: כמה פעמים הדלקנו שמש?',
          est: 'יותר או פחות מ-40 נרות?', ways: [{ t: 'דרך א – שני חלקים', s: [`בלי שמש: ${M('1 + 2 + … + 8 = 36')}`, `שמש בכל לילה: 8`, M(`36 + 8 = 44`), M(`${B} − 44 = ${diff}`)] }, { t: 'דרך ב – כל לילה עם השמש', s: [`בכל לילה: מספר הלילה ועוד 1`, M('2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 = 44'), M(`${B} − 44 = ${diff}`)] }], meta: { k: 'cnd2box', B } };
      }
      const n = R(3, 7), T = tri(n) + n;
      return { story: 'מישהו ספר את כל הנרות שהודלקו עד עכשיו, כולל השמש.', q: `עד עכשיו הודלקו ${T} נרות, <b>כולל</b> השמש, מהלילה הראשון ועד הערב. איזה לילה היה הערב?`, fig: '', ans: `הלילה ה-${n}`, val: String(n), hint: 'כתבו טבלה מצטברת: לילה 1 – 2 נרות, לילה 2 – עוד 3…',
        est: 'האם זה לפני אמצע החג או אחריו?', ways: [{ t: 'דרך א – טבלה מצטברת', s: Array.from({ length: n }, (_, i) => `לילה ${i + 1}: ${i + 2} נרות, סה"כ ${tri(i + 1) + i + 1}`) }, { t: 'דרך ב – ניחוש ובדיקה', s: [`ננסה ${n} לילות: ${M(`${tri(n)} + ${n} = ${T}`)} ✓`] }], meta: { k: 'cnd2back', T } };
    }
    const n = pick([10, 12, 15, 20, 25]), v = tri(n) + n;
    return { story: 'דמיינו חג ארוך יותר…', q: `אילו חנוכה היה נמשך ${n} לילות, כמה נרות היו צריכים לכל החג, <b>כולל</b> השמש? נסו לכתוב גם כלל לכל מספר לילות.`, fig: '', ans: `${v} נרות. כלל: ${M('n × (n + 1) : 2 + n')}`, val: String(v), hint: 'בלי השמש: 1 + 2 + … + n. מחברים בזוגות. ואז מוסיפים n שמשים.',
      est: `יותר או פחות מ-${n * n / 2}?`, ways: [{ t: 'דרך א – זוגות ועוד שמשים', s: [`${M(`1 + 2 + … + ${n}`)}: ${n % 2 ? `${(n - 1) / 2} זוגות של ${n + 1} ועוד ${(n + 1) / 2}` : `${n / 2} זוגות של ${n + 1}`} = ${tri(n)}`, `שמשים: ${n}`, M(`${tri(n)} + ${n} = ${v}`)] }, { t: 'דרך ב – כל לילה עם השמש', s: [`${M(`2 + 3 + … + ${n + 1}`)} – זוגות של ${n + 3}`, M(`${n} × ${n + 3} : 2 = ${v}`)] }], meta: { k: 'cnd3', n } };
  }

  /* ===================== לילה 3 – סופגניות (עשרוני × שלם, שבר מכמות) ===================== */
  function donuts(lv) {
    if (lv === 1) { const p = pick([35, 45, 55, 65, 75, 42, 38, 56, 48]) / 10, n = R(3, 12), v = r6(p * n), w = Math.floor(p), dd = r6(p - w);
      return { story: 'בחנוכה כולם קונים סופגניות!', q: `סופגנייה עולה ${ILS(p)}. כמה עולות ${n} סופגניות?`, fig: '', ans: ILS(v), val: String(v), hint: `אפשר לפרק: ${M(`${fmt(p)} = ${w} + ${fmt(dd)}`)}.`, est: `בערך ${Math.round(p) * n} ₪?`,
        ways: [{ t: 'דרך א – פירוק', s: [M(`${w} × ${n} = ${w * n}`), M(`${fmt(dd)} × ${n} = ${fmt(r6(dd * n))}`), M(`${w * n} + ${fmt(r6(dd * n))} = ${fmt(v)}`)] }, { t: 'דרך ב – באגורות', s: [`${fmt(p)} ₪ = ${Math.round(p * 100)} אגורות`, M(`${Math.round(p * 100)} × ${n} = ${Math.round(p * 100) * n}`), `${Math.round(p * 100) * n} אגורות = ${fmt(v)} ₪`] }], meta: { k: 'don1', p, n } };
    }
    if (lv === 2) { let p, n, q2, m, bill, tot;
      do { p = pick([45, 55, 65, 75, 85]) / 10; n = R(4, 9); q2 = pick([42, 58, 65, 79, 36]) / 10; m = R(2, 5); tot = r6(p * n + q2 * m); bill = tot < 50 ? 50 : tot < 100 ? 100 : 200; } while (bill - tot < 1);
      const ch = r6(bill - tot);
      return { story: 'הכיתה עורכת מסיבת חנוכה.', q: `קנינו ${n} סופגניות ב-${ILS(p)} כל אחת ו-${m} בקבוקי מיץ ב-${ILS(q2)} כל אחד. שילמנו בשטר של ${bill} ₪. כמה עודף קיבלנו?`, fig: '', ans: ILS(ch), val: String(ch), hint: 'שלושה צעדים: כמה עלו הסופגניות, כמה עלה המיץ, ומה העודף.', est: `האם העודף יותר או פחות מ-${Math.round(ch / 5) * 5 || 5} ₪?`,
        ways: [{ t: 'דרך א – צעד אחר צעד', s: [M(`${fmt(p)} × ${n} = ${fmt(r6(p * n))}`), M(`${fmt(q2)} × ${m} = ${fmt(r6(q2 * m))}`), M(`${fmt(r6(p * n))} + ${fmt(r6(q2 * m))} = ${fmt(tot)}`), M(`${bill} − ${fmt(tot)} = ${fmt(ch)}`)] }, { t: 'דרך ב – משלימים לשטר', s: Number.isInteger(tot) ? [`סה"כ ${fmt(tot)} ₪. משלימים: מ-${fmt(tot)} עד ${bill} חסרים ${fmt(ch)}`] : [`סה"כ ${fmt(tot)} ₪. משלימים: עד ${Math.ceil(tot)} – ${fmt(r6(Math.ceil(tot) - tot))}, ועד ${bill} – עוד ${bill - Math.ceil(tot)}`, M(`${fmt(r6(Math.ceil(tot) - tot))} + ${bill - Math.ceil(tot)} = ${fmt(ch)}`)] }], meta: { k: 'don2', p, n, q: q2, m, bill } };
    }
    let a, b, c, d, N;
    do { [a, b] = pick([[1, 4], [3, 8], [2, 5], [1, 3], [3, 4], [1, 6], [5, 8]]); [c, d] = pick([[2, 3], [1, 2], [3, 5], [1, 4], [3, 4], [2, 5]]); const base = lcm(b, d * b / gcd(b - a, b)); N = base * R(1, 8); } while (N < 24 || N > 120 || (N * (b - a) / b) % d !== 0);
    const jam = N * a / b, rest = N - jam, choc = rest * c / d, van = rest - choc;
    return { story: 'במאפייה הכינו מגש ענק של סופגניות.', q: `במגש ${N} סופגניות. ${FR(a, b)} מהן בריבה. ${FR(c, d)} <b>מהשאר</b> בשוקולד, וכל השאר בוניל. כמה סופגניות בוניל?`, fig: '', ans: `${van} סופגניות`, val: String(van), hint: '"מהשאר" – קודם מוצאים כמה נשארו אחרי הריבה.', est: `יותר או פחות מחצי המגש?`,
      ways: [{ t: 'דרך א – צעד אחר צעד', s: [`ריבה: ${M(`${frIn(a, b)} × ${N} = ${jam}`)}`, `נשארו: ${M(`${N} − ${jam} = ${rest}`)}`, `שוקולד: ${M(`${frIn(c, d)} × ${rest} = ${choc}`)}`, `וניל: ${M(`${rest} − ${choc} = ${van}`)}`] }, { t: 'דרך ב – שבר משבר', s: [`אחרי הריבה נשאר ${FR(b - a, b)} מהמגש`, `וניל = ${FR(d - c, d)} מהשאר = ${M(`${frIn(d - c, d)} × ${frIn(b - a, b)} = ${frIn((d - c) * (b - a), d * b)}`)} מהמגש`, M(`${frIn((d - c) * (b - a), d * b)} × ${N} = ${van}`)] }], meta: { k: 'don3', N, a, b, c, d } };
  }

  /* ===================== לילה 4 – גובה הנרות (השוואת עשרוניים, צפיפות) ===================== */
  const LET = ['א', 'ב', 'ג', 'ד'];
  function heights(lv) {
    if (lv === 1) { let hs;
      do { const w = R(8, 15), x = R(1, 8), y = R(1, 9); hs = shuffle([r6(w + x / 10), r6(w + x / 10 - 0.02), r6(w + x / 100), r6(w + x / 10 + y / 1000)]); } while (new Set(hs).size < 4 || hs.some(h => h <= 0));
      const ord = hs.map((h, i) => [h, i]).sort((p, q) => q[0] - p[0]).map(p => LET[p[1]]);
      return { story: 'ארבעה נרות בגבהים שונים (בס"מ). הציור לא בקנה מידה!', q: `גובה הנרות: ${hs.map((h, i) => `${LET[i]} – ${M(fmt(h))}`).join(' · ')}<br>סדרו את הנרות מהגבוה לנמוך.`, fig: candlesSvg(hs.map(() => 1), LET), ans: `${ord.join(', ')} (${M(hs.slice().sort((p, q) => q - p).map(fmt).join(' > '))})`, val: ord.join(''), hint: 'משווים ספרה אחרי ספרה: קודם השלמים, אחר כך העשיריות, המאיות… מספר עם יותר ספרות לא תמיד גדול יותר!',
        est: 'איזה נר נראה "גדול" בגלל ספרות רבות – אבל הוא לא?', ways: [{ t: 'דרך א – משלימים אפסים', s: [hs.map(h => M(h.toFixed(3))).join(' · '), `עכשיו משווים כמו מספרים שלמים: ${M(hs.map(h => Math.round(h * 1000)).sort((p, q) => q - p).join(' > '))}`] }, { t: 'דרך ב – טבלת מקומות', s: ['רושמים כל מספר בטבלה: שלמים | עשיריות | מאיות | אלפיות', 'משווים עמודה אחרי עמודה משמאל לימין במספר (מהמקום הגדול לקטן)'] }], meta: { k: 'hgt1', hs } };
    }
    if (lv === 2) { const [a, b] = pick([[9.9, 10], [2.39, 2.4], [5.09, 5.1], [3.99, 4], [7.4, 7.41], [0.6, 0.61], [12.99, 13]]);
      const p = Math.max(String(a).split('.')[1]?.length || 0, String(b).split('.')[1]?.length || 0), ex1 = r6(a + (b - a) / 2), ex2 = r6(a + (b - a) / 10 * 3);
      return { story: `נר אחד גבוה ${fmt(a)} ס"מ והשני ${fmt(b)} ס"מ. האם יש נר באמצע?`, q: `כתבו גובה של <b>שני</b> נרות שונים, שכל אחד מהם גבוה מ-${M(fmt(a))} ס"מ ונמוך מ-${M(fmt(b))} ס"מ.`, fig: '', ans: `כל מספר בין ${M(fmt(a))} ל-${M(fmt(b))}, למשל ${M(fmt(ex1))} או ${M(fmt(ex2))}`, val: `(${a},${b})`, hint: `הוסיפו ספרה: ${M(fmt(a))} = ${M(a.toFixed(p + 1))}…`, est: 'האם בכלל יש מספר ביניהם? כמה?',
        ways: [{ t: 'דרך א – מוסיפים אפס', s: [`${M(fmt(a))} = ${M(a.toFixed(p + 1))}, ${M(fmt(b))} = ${M(b.toFixed(p + 1))}`, `ביניהם: ${M(r6(a + (b - a) / 10).toFixed(p + 1))}, ${M(r6(a + 2 * (b - a) / 10).toFixed(p + 1))}, … , ${M(r6(a + 9 * (b - a) / 10).toFixed(p + 1))}`] }, { t: 'דרך ב – הישר שנמתח', s: [`מגדילים את הקטע בין ${M(fmt(a))} ל-${M(fmt(b))} ומחלקים אותו ל-10 חלקים – כל שנתה היא מספר חדש ביניהם.`, 'ואפשר להמשיך להגדיל – יש אינסוף מספרים!'] }], meta: { k: 'hgt2', a, b } };
    }
    const [a, b, p] = pick([[4.7, 4.8, 1], [2.39, 2.4, 2], [9.9, 10, 1], [0.5, 0.6, 1], [3.99, 4, 2], [6.1, 6.2, 1]]), kk = p + pick([1, 2]), v = 10 ** (kk - p) - 1;
    return { story: 'שני נרות כמעט באותו גובה.', q: `כמה מספרים שיש להם <b>לכל היותר ${kk}</b> ספרות אחרי הנקודה נמצאים בין ${M(fmt(a))} ל-${M(fmt(b))}? ומה אם אין הגבלה על מספר הספרות?`, fig: '', ans: `${v} מספרים. בלי הגבלה – אינסוף.`, val: String(v), hint: `רשמו את שני המספרים עם ${kk} ספרות אחרי הנקודה, וספרו מה ביניהם.`, est: 'יותר או פחות מ-10?',
      ways: [{ t: 'דרך א – יחידות קטנות', s: [`${M(fmt(a))} = ${M(a.toFixed(kk))} ו-${M(fmt(b))} = ${M(b.toFixed(kk))}`, `ביחידות של ${M(fmt(10 ** -kk))}: מ-${Math.round(a * 10 ** kk)} עד ${Math.round(b * 10 ** kk)}`, `המספרים שביניהם: ${M(`${Math.round(b * 10 ** kk)} − ${Math.round(a * 10 ** kk)} − 1 = ${v}`)}`] }, { t: 'דרך ב – הישר שנמתח', s: [`כל הגדלה פי 10 מחלקת כל קטע ל-10: ${kk - p === 1 ? '9 שנתות חדשות' : '9 שנתות, ובכל אחד מ-10 הקטעים עוד 9: 9 + 90 = 99'}`, 'ואם אפשר להגדיל עוד ועוד – אין סוף.'] }], meta: { k: 'hgt3', a, b, kk } };
  }

  /* ===================== לילה 5 – קופסת הנרות (מנסרות) ===================== */
  function prism(lv) {
    if (lv === 1) { const n = pick([3, 4, 5, 6, 8]);
      return { story: 'קופסת הנרות היא מנסרה.', q: `קופסת נרות היא מנסרה שהבסיס שלה ${baseName(n)}. כמה <b>פאות</b>, כמה <b>מקצועות</b> וכמה <b>קדקודים</b> יש לה?`, fig: prismSvg(n), ans: `${n + 2} פאות, ${3 * n} מקצועות, ${2 * n} קדקודים`, val: `${n + 2},${3 * n},${2 * n}`, hint: 'ספרו בנפרד: שני הבסיסים, הפאות שבצד, המקצועות למעלה, למטה ובצד.', est: 'למה יש יותר מקצועות מקדקודים?',
        ways: [{ t: 'דרך א – סופרים בציור', s: ['פאות: 2 בסיסים + ' + n + ' פאות צדדיות', 'מקצועות: ' + n + ' למעלה + ' + n + ' למטה + ' + n + ' בצד', 'קדקודים: ' + n + ' למעלה + ' + n + ' למטה'] }, { t: 'דרך ב – כלל', s: [`בבסיס ${n} צלעות: פאות ${M(`${n} + 2`)}, מקצועות ${M(`3 × ${n}`)}, קדקודים ${M(`2 × ${n}`)}`] }], meta: { k: 'pr1', n } };
    }
    if (lv === 2) { const n = pick([5, 6, 7, 8, 9, 10, 12]), t = pick(['E', 'V', 'F']), gv = { E: 3 * n, V: 2 * n, F: n + 2 }[t], nm = { E: 'מקצועות', V: 'קדקודים', F: 'פאות' }[t];
      return { story: 'מצאנו קופסה מוזרה בצורת מנסרה…', q: `למנסרה יש ${gv} ${nm}. מה הבסיס שלה? וכמה ${['פאות', 'מקצועות', 'קדקודים'].filter(x => x !== nm).join(' וכמה ')} יש לה?`, fig: '', ans: `בסיס: ${baseName(n)} (${n} צלעות). ${n + 2} פאות, ${3 * n} מקצועות, ${2 * n} קדקודים`, val: String(n), hint: { E: 'כל צלע בבסיס נותנת 3 מקצועות (למעלה, למטה, בצד).', V: 'חצי מהקדקודים בבסיס העליון, חצי בתחתון.', F: 'שתי פאות הן הבסיסים – השאר בצד.' }[t], est: 'האם הבסיס יכול להיות משולש?',
        ways: [{ t: 'דרך א – הפוך מהכלל', s: [{ E: M(`${gv} : 3 = ${n}`), V: M(`${gv} : 2 = ${n}`), F: M(`${gv} − 2 = ${n}`) }[t] + ` צלעות בבסיס`, `פאות ${n + 2}, מקצועות ${3 * n}, קדקודים ${2 * n}`] }, { t: 'דרך ב – טבלה', s: ['בסיס | פאות | מקצועות | קדקודים', '3 | 5 | 9 | 6', '4 | 6 | 12 | 8', '… ממשיכים עד שמגיעים ל-' + gv] }], meta: { k: 'pr2', t, gv } };
    }
    const t = pick(['E', 'V', 'F', 'S']); let gv, yes, n;
    if (t === 'E') { gv = pick([15, 20, 21, 24, 25, 27, 30, 32]); yes = gv % 3 === 0 && gv / 3 >= 3; n = gv / 3; }
    else if (t === 'V') { gv = pick([12, 15, 16, 19, 20, 22, 25]); yes = gv % 2 === 0 && gv / 2 >= 3; n = gv / 2; }
    else if (t === 'F') { gv = pick([3, 4, 9, 12, 2]); yes = gv - 2 >= 3; n = gv - 2; }
    else { gv = pick([26, 32, 38, 40, 44, 50]); yes = (gv - 2) % 6 === 0 && (gv - 2) / 6 >= 3; n = (gv - 2) / 6; }
    const nm = { E: 'מקצועות', V: 'קדקודים', F: 'פאות', S: 'פאות, מקצועות וקדקודים ביחד' }[t];
    const why = yes ? `כן – הבסיס ${baseName(n)}.` : { E: `לא – מספר המקצועות במנסרה תמיד כפולה של 3 (ולפחות 9).`, V: `לא – מספר הקדקודים במנסרה תמיד זוגי (ולפחות 6).`, F: `לא – במנסרה יש לפחות 5 פאות (בסיס משולש).`, S: `לא – הסכום תמיד 6n + 2, ו-${gv} − 2 = ${gv - 2} לא מתחלק ב-6 (או קטן מדי).` }[t];
    return { story: 'סוחר טוען שיש לו קופסת נרות מיוחדת…', q: `האם יש מנסרה שיש לה בדיוק ${gv} ${nm}? אם כן – מה הבסיס? אם לא – למה?`, fig: '', ans: why, val: yes ? `yes:${n}` : 'no', hint: t === 'S' ? 'פאות n + 2, מקצועות 3n, קדקודים 2n. מה הסכום?' : 'כתבו את הכלל עבור בסיס עם n צלעות ובדקו אם יש n שלם מתאים (n ≥ 3).', est: 'מה הניחוש שלכם – כן או לא?',
      ways: [{ t: 'דרך א – כלל', s: [{ E: 'מקצועות = 3n', V: 'קדקודים = 2n', F: 'פאות = n + 2', S: 'סכום = (n + 2) + 3n + 2n = 6n + 2' }[t], yes ? `n = ${n} ✓` : 'אין n שלם (≥ 3) שמתאים ✗'] }, { t: 'דרך ב – טבלה', s: ['ממלאים טבלה לבסיסים 3, 4, 5… ובודקים אם המספר מופיע בעמודה המתאימה.'] }], meta: { k: 'pr3', t, gv } };
  }

  /* ===================== לילה 6 – אומדן ===================== */
  function estimate(lv) {
    if (lv === 1) { const a = pick([29, 31, 48, 52, 19, 21, 39, 41, 98, 102]), b = R(6, 12), v = a * b, ra = Math.round(a / 10) * 10;
      return { story: 'מכינים סופגניות לכל בית הספר!', q: `במאפייה מילאו ${a} מגשים, ובכל מגש ${b} סופגניות. <b>בערך</b> כמה סופגניות? (בלי לחשב בדיוק!)`, fig: '', ans: `בערך ${ra * b} (בדיוק: ${fmt(v)})`, val: String(v), tol: 10, hint: `${a} קרוב ל-${ra}.`, est: '',
        ways: [{ t: 'דרך א – עיגול', s: [M(`${a} ≈ ${ra}`), M(`${ra} × ${b} = ${ra * b}`)] }, { t: 'דרך ב – עיגול ותיקון', s: [M(`${ra} × ${b} = ${ra * b}`), `${a > ra ? 'הוספנו' : 'הורדנו'} ${Math.abs(a - ra)} מגשים: ${M(`${ra * b} ${a > ra ? '+' : '−'} ${Math.abs(a - ra) * b} = ${v}`)}`] }], meta: { k: 'est', exact: v } };
    }
    if (lv === 2) { const p = pick([9.9, 12.9, 4.95, 19.9, 7.9, 14.9]), n = pick([29, 31, 32, 28, 41, 19]), v = r6(p * n), rp = Math.round(p), rn = Math.round(n / 10) * 10;
      return { story: 'כל ילד בשכבה מקבל קופסת נרות.', q: `קופסת נרות עולה ${ILS(p)}. קונים ${n} קופסאות. <b>בערך</b> כמה זה יעלה? האם 300 ₪ יספיקו?`, fig: '', ans: `בערך ${rp * rn} ₪ (בדיוק: ${fmt(v)} ₪) – ${v <= 300 ? 'כן, 300 יספיקו' : 'לא, 300 לא יספיקו'}`, val: String(v), tol: 10, hint: 'עגלו את המחיר לשלם ואת מספר הקופסאות לעשרות.', est: '',
        ways: [{ t: 'דרך א – עיגול שני המספרים', s: [M(`${fmt(p)} ≈ ${rp}`), M(`${n} ≈ ${rn}`), M(`${rp} × ${rn} = ${rp * rn}`)] }, { t: 'דרך ב – עיגול אחד ותיקון', s: [M(`${rp} × ${n} = ${rp * n}`), `כל קופסה עולה ${fmt(Math.abs(r6(rp - p)))} ${p < rp ? 'פחות' : 'יותר'} → ${p < rp ? 'קצת פחות' : 'קצת יותר'} מ-${rp * n}`] }], meta: { k: 'est', exact: v } };
    }
    const [a, b] = pick([[7, 8], [9, 10], [5, 6], [11, 12], [1, 9], [2, 7]]), N = pick([49, 63, 39, 71, 83, 97].filter(x => x % b)), v = r6(a * N / b);
    const near1 = a / b > 0.75, guess = near1 ? N - Math.round(N / b) : Math.round(N / b) * a;
    return { story: 'מכינים שמן לכל החנוכיות של בית הספר.', q: `במכל ${N} ליטר שמן. השתמשו ב-${FR(a, b)} מהשמן. <b>בערך</b> כמה ליטר השתמשו? האם יותר או פחות מ${near1 ? `-${N}` : 'חצי מהשמן שבמכל'}? הסבירו.`, fig: '', ans: `בערך ${guess} ליטר (בדיוק ${FR(a * N, b)}) – ${near1 ? `פחות מ-${N}, כי השבר קטן מ-1` : (v < N / 2 ? `פחות מחצי (${fmt(N / 2)}), כי השבר קטן מחצי` : `יותר מחצי (${fmt(N / 2)}), כי השבר גדול מחצי`)}`, val: String(v), tol: 10, hint: near1 ? `${frIn(a, b)} קרוב ל-1. כמה חסר עד 1?` : `קודם ${F(1, b)} מ-${N} – בערך…`, est: '',
      ways: [{ t: 'דרך א – מספר נוח', s: [`${M(N)} ≈ ${M(Math.round(N / b) * b)} (מתחלק ב-${b})`, M(`${frIn(a, b)} × ${Math.round(N / b) * b} = ${Math.round(N / b) * a}`)] }, { t: near1 ? 'דרך ב – מה שחסר עד השלם' : 'דרך ב – השוואה לחצי', s: near1 ? [`${FR(a, b)} = ${M(`1 − ${F(b - a, b)}`)}`, `${M(`${F(b - a, b)}`)} מ-${N} ≈ ${Math.round(N * (b - a) / b)}`, M(`${N} − ${Math.round(N * (b - a) / b)} ≈ ${N - Math.round(N * (b - a) / b)}`)] : [`${FR(a, b)} ${a / b < 0.5 ? 'קטן' : 'גדול'} מחצי, אז התוצאה ${a / b < 0.5 ? 'קטנה' : 'גדולה'} מ-${M(fmt(N / 2))}`] }], meta: { k: 'est', exact: v } };
  }

  /* ===================== לילה 7 – חידת סביבון (היגיון) ===================== */
  const GEM = { 'נ': 50, 'ג': 3, 'ה': 5, 'פ': 80 };
  const RULES = { 'נ': 'נ – לא קורה כלום', 'ג': 'ג – לוקחים את כל הקופה', 'ה': 'ה – לוקחים חצי מהקופה', 'פ': 'פ – מוסיפים אגוז אחד לקופה' };
  function multisets(k) { const L = Object.keys(GEM), out = []; const rec = (i, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j < L.length; j++) { cur.push(L[j]); rec(j, cur); cur.pop(); } }; rec(0, []); return out; }
  function dreidel(lv) {
    if (lv === 1) { const all = multisets(3), sums = {}; all.forEach(m => { const s = m.reduce((t, l) => t + GEM[l], 0); (sums[s] = sums[s] || []).push(m); });
      const ok = Object.entries(sums).filter(([, v]) => v.length === 1 && new Set(v[0]).size > 1), [s0, [m]] = pick(ok), s = Number(s0);
      return { story: 'לכל אות בסביבון יש ערך בגימטריה: נ = 50, ג = 3, ה = 5, פ = 80.', q: `סובבנו את הסביבון 3 פעמים. סכום הערכים של האותיות שיצאו הוא ${s}. אילו אותיות יצאו?`, fig: '', ans: `${m.join(', ')} (${m.map(l => GEM[l]).join(' + ')} = ${s})`, val: m.slice().sort().join(''), hint: 'התחילו מהאות הגדולה: האם יש פ? כמה נ? מה נשאר?', est: 'האם יצאה האות פ?',
        ways: [{ t: 'דרך א – מהגדול לקטן', s: [`${s} ${s >= 80 ? '≥ 80, אז יש פ' : '< 80, אז אין פ'}`, `ממשיכים עם מה שנשאר: ${m.map(l => `${l} = ${GEM[l]}`).join(', ')}`] }, { t: 'דרך ב – זוגי ואי-זוגי / ספרת האחדות', s: ['50 ו-80 נגמרים ב-0, אז ספרת האחדות של הסכום באה מ-ג ו-ה (3 ו-5).', `ספרת האחדות של ${s} היא ${s % 10} → ${m.filter(l => l === 'ג' || l === 'ה').join(' + ') || 'אין ג ואין ה'}`] }], meta: { k: 'dr1', s } };
    }
    if (lv === 2) { let P, seq, pots;
      for (;;) { P = R(8, 30); seq = [pick(['ה', 'פ', 'נ']), pick(['פ', 'ה', 'נ']), pick(['ה', 'פ']), pick(['פ', 'ה', 'נ'])]; let x = P, ok = true; pots = [x]; for (const l of seq) { if (l === 'ה') { if (x % 2) { ok = false; break; } x /= 2; } else if (l === 'פ') x += 1; pots.push(x); } if (ok && seq.filter(l => l === 'ה').length >= 2 && x > 0) break; }
      const kids = ['דנה', 'יואב', 'מאיה', 'עומר'], fin = pots[pots.length - 1];
      return { story: 'משחקים בסביבון על אגוזים.', q: `בקופה ${P} אגוזים. הכללים: ${['נ', 'ה', 'פ'].map(l => RULES[l]).join(' · ')}.<br>${seq.map((l, i) => `${kids[i]} קיבל/ה ${l}`).join(', ')}. כמה אגוזים בקופה בסוף?`, fig: '', ans: `${fin} אגוזים`, val: String(fin), hint: 'עקבו אחרי הקופה תור אחרי תור – כתבו טבלה.', est: `יותר או פחות מ-${Math.round(P / 3)}?`,
        ways: [{ t: 'דרך א – טבלה', s: seq.map((l, i) => `${kids[i]} (${l}): ${l === 'ה' ? M(`${pots[i]} : 2 = ${pots[i + 1]}`) : l === 'פ' ? M(`${pots[i]} + 1 = ${pots[i + 1]}`) : `נשאר ${pots[i + 1]}`}`) }, { t: 'דרך ב – רק מה שמשנה', s: ['נ לא משנה כלום – אפשר לדלג.', `נשארו רק: ${seq.filter(l => l !== 'נ').join(', ')} – והתוצאה ${fin}`] }], meta: { k: 'dr2', P, seq } };
    }
    let F0, seq, back;
    for (;;) { F0 = R(3, 15); seq = shuffle(['ה', 'ה', 'פ', pick(['פ', 'נ', 'ה'])]); let x = F0; back = [x]; for (let i = seq.length - 1; i >= 0; i--) { const l = seq[i]; if (l === 'ה') x *= 2; else if (l === 'פ') x -= 1; back.unshift(x); } if (back.every(v => v >= 1) && back[0] <= 120) break; }
    const kids = ['דנה', 'יואב', 'מאיה', 'עומר'], P = back[0];
    return { story: 'מישהו שכח כמה אגוזים היו בהתחלה…', q: `הכללים: ${['נ', 'ה', 'פ'].map(l => RULES[l]).join(' · ')}.<br>${seq.map((l, i) => `${kids[i]} קיבל/ה ${l}`).join(', ')}. בסוף נשארו בקופה ${F0} אגוזים. כמה אגוזים היו בקופה <b>בהתחלה</b>?`, fig: '', ans: `${P} אגוזים`, val: String(P), hint: 'עובדים מהסוף להתחלה: מה ההפך של "לוקחים חצי"? ושל "מוסיפים אחד"?', est: 'יותר או פחות מ-' + F0 * 2 + '?',
      ways: [{ t: 'דרך א – אחורה', s: seq.slice().reverse().map((l, j) => { const i = seq.length - 1 - j; return `לפני ${kids[i]} (${l}): ${l === 'ה' ? M(`${back[i + 1]} × 2 = ${back[i]}`) : l === 'פ' ? M(`${back[i + 1]} − 1 = ${back[i]}`) : `לא השתנה – ${back[i]}`}`; }) }, { t: 'דרך ב – בדיקה קדימה', s: [`מתחילים מ-${P}: ${M(back.join(' → '))} ✓`] }], meta: { k: 'dr3', F: F0, seq } };
  }

  /* ===================== לילה 8 – אתגר הלילה השמיני (משולב) ===================== */
  function finale(lv) {
    const tri = k => k * (k + 1) / 2;
    if (lv === 1) { const k = R(3, 8), d = pick([4, 8, 10]), c = tri(k);
      return { story: 'כל נר בחנוכיית שמן צריך כמות שמן קבועה.', q: `כל נר צריך ${FR(1, d)} ליטר שמן. כמה ליטר שמן צריך ללילות 1 עד ${k} (<b>בלי</b> השמש)?`, fig: '', ans: `${FR(c, d)} ליטר (${c} נרות)`, val: `${c}/${d}`, hint: 'שני שלבים: כמה נרות בסך הכול? ואז – כמה שמן.', est: 'יותר או פחות מליטר אחד?',
        ways: [{ t: 'דרך א – נרות ואז שמן', s: [`נרות: ${M(`1 + 2 + … + ${k} = ${c}`)}`, M(`${c} × ${F(1, d)} = ${frIn(c, d)}`)] }, { t: 'דרך ב – שמן לכל לילה', s: Array.from({ length: k }, (_, i) => `לילה ${i + 1}: ${FR(i + 1, d)}`).concat([`ביחד: ${FR(c, d)}`]) }], meta: { k: 'fin1', n: k, d } };
    }
    if (lv === 2) { let c, d, a, b, need, jugs;
      do { [c, d] = pick([[1, 8], [1, 10], [1, 4], [1, 6], [1, 12]]); [a, b] = pick([[3, 4], [1, 2], [2, 3], [5, 6], [3, 2]]); need = 44 * c / d; jugs = Math.ceil(need / (a / b) - 1e-9); } while (jugs < 3 || jugs > 16 || Math.abs(need / (a / b) - Math.round(need / (a / b))) < 1e-9);
      return { story: 'קונים שמן לכל החג.', q: `כל נר צריך ${FR(c, d)} ליטר שמן. שמן נמכר בבקבוקים של ${FR(a, b)} ליטר. כמה בקבוקים צריך לקנות לכל שמונת הלילות, <b>כולל</b> השמש?`, fig: '', ans: `${jugs} בקבוקים (צריך ${FR(44 * c, d)} ליטר ל-44 נרות)`, val: String(jugs), hint: 'שלושה שלבים: כמה נרות כולל שמש (44)? כמה שמן? כמה בקבוקים – ומה עושים עם שארית?', est: 'יותר או פחות מ-5 בקבוקים?',
        ways: [{ t: 'דרך א – שלב אחר שלב', s: ['נרות כולל שמש: 44', M(`44 × ${F(c, d)} = ${frIn(44 * c, d)}`), M(`${frIn(44 * c, d)} : ${F(a, b)} = ${frIn(44 * c * b, d * a)}`), `אי אפשר לקנות חלק מבקבוק → ${jugs}`] }, { t: 'דרך ב – כמה נרות לבקבוק', s: [`בקבוק אחד מספיק ל-${M(`${F(a, b)} : ${F(c, d)} = ${frIn(a * d, b * c)}`)} נרות`, M(`44 : ${frIn(a * d, b * c)} = ${frIn(44 * b * c, a * d)}`) + ` → ${jugs}`] }], meta: { k: 'fin2', c, d, a, b } };
    }
    let d, J, k;
    do { d = pick([8, 10, 12, 16]); J = pick([2, 3, 4, 5, 6]); k = 0; while ((tri(k + 1) + k + 1) / d <= J) k++; } while (k < 3 || k > 12 || (tri(k) + k) / d === J);
    const used = tri(k) + k, nextU = tri(k + 1) + k + 1;
    return { story: 'כמה זמן יחזיק המלאי שלנו?', q: `יש לנו ${J} ליטר שמן. כל נר צריך ${FR(1, d)} ליטר, ומדליקים גם שמש. אם החג היה ארוך כמה שרוצים – לכמה לילות <b>שלמים</b> (מהראשון) יספיק השמן?`, fig: '', ans: `${k} לילות (${used} נרות = ${FR(used, d)} ליטר; ללילה ${k + 1} צריך ${nextU} נרות = ${FR(nextU, d)} ליטר – יותר מדי)`, val: String(k), hint: `${J} ליטר = ${J * d} נרות. כמה נרות כולל שמש בלילות 1, 2, 3…?`, est: 'יותר או פחות מ-8 לילות?',
      ways: [{ t: 'דרך א – כמה נרות יש לנו', s: [M(`${J} : ${F(1, d)} = ${J * d}`) + ' נרות', `מצטבר כולל שמש: ${M(Array.from({ length: k + 1 }, (_, i) => tri(i + 1) + i + 1).join(', '))}`, `${M(`${used} ≤ ${J * d} &lt; ${nextU}`)} → ${k} לילות`] }, { t: 'דרך ב – כלל', s: [`נרות ל-n לילות כולל שמש: ${M('n × (n + 3) : 2')}`, `מחפשים את ה-n הגדול ביותר שבו ${M(`n × (n + 3) : 2 ≤ ${J * d}`)} → n = ${k}`] }], meta: { k: 'fin3', d, J } };
  }

  /* ---------- הלילות ---------- */
  const NIGHTS = [
    { id: 1, name: 'כד השמן', topic: 'חילוק שברים', icon: '🫙', gen: oil },
    { id: 2, name: 'נרות ושמש', topic: 'תבניות וחוקיות', icon: '🕯️', gen: candles },
    { id: 3, name: 'סופגניות', topic: 'עשרוני × שלם, שבר מכמות', icon: '🍩', gen: donuts },
    { id: 4, name: 'גובה הנרות', topic: 'השוואת עשרוניים וצפיפות', icon: '📏', gen: heights },
    { id: 5, name: 'קופסת הנרות', topic: 'מנסרות', icon: '📦', gen: prism },
    { id: 6, name: 'כמה בערך?', topic: 'אומדן', icon: '🎯', gen: estimate },
    { id: 7, name: 'חידת הסביבון', topic: 'היגיון', icon: '🌀', gen: dreidel },
    { id: 8, name: 'אתגר הלילה השמיני', topic: 'משולב', icon: '✨', gen: finale }
  ];
  // הסביבון – משנה את הסבב (במשחק המלא)
  const DREIDEL = [
    { l: 'נ', name: 'נס', txt: 'רמז חינם לכל הקבוצות!', eff: 'hint' },
    { l: 'ג', name: 'גדול', txt: 'השאלה ברמה אחת יותר קשה, וכל תשובה נכונה שווה 2 נרות.', eff: 'big' },
    { l: 'ה', name: 'חצי', txt: 'יש רק חצי מהזמן!', eff: 'half' },
    { l: 'פ', name: 'פה', txt: 'כל קבוצה מסבירה את הדרך בעל פה – הסבר טוב שווה ⭐ (נר נוסף).', eff: 'oral' }
  ];
  function item(night, lv, s) {
    if (s != null) seed(s);
    const N = NIGHTS.find(x => x.id === night), it = N.gen(lv);
    if (s != null) rnd = Math.random;
    return Object.assign(it, { night, lv, name: N.name, topic: N.topic, icon: N.icon });
  }
  // יעד כיתתי: כ-60% מכל התשובות האפשריות
  const coopGoal = (teams, nights) => Math.max(2, Math.ceil(teams * nights * 0.6));
  CG.HK = { NIGHTS, DREIDEL, LV_NAME, item, coopGoal, GEM, seed, unseed: () => { rnd = Math.random; }, _: { frIn, fmt, gcd } };
})(typeof window !== 'undefined' ? window : globalThis);
