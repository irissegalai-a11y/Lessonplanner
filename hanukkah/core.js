/* מתחם חנוכה – עוזרים משותפים: מתמטיקה בטקסט, מבנה עמוד, שטחי כתיבה, איורים (SVG).
   window.HK – עובד גם ב-node (לבדיקות). אין תלות בקבצים של האתר. */
(function (G) {
  const HK = G.HK = G.HK || {};
  HK.SHEETS = HK.SHEETS || {};
  const LVN = { 1: 'מבססים', 2: 'מיישמים', 3: 'מאתגרים' };
  HK.LVN = LVN;

  /* ---------- מתמטיקה ---------- */
  // שבר עם קו אופקי; מספר מעורב; ביטוי שלם משמאל לימין
  const fr = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  const mx = (w, n, d) => n ? `<span class="mx"><b>${w}</b>${fr(n, d)}</span>` : `${w}`;
  const m = s => `<span class="m">${s}</span>`;
  // q(הערך כשבר [n, d]) → מעורב מצומצם
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const red = (n, d) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const q = (n, d) => { [n, d] = red(n, d); const w = Math.floor(n / d), r = n - w * d; return w ? (r ? mx(w, r, d) : `${w}`) : fr(r, d); };
  // טקסט קצר: "3/4" → שבר, "1 1/2" → מעורב (רק בתוך m``)
  const t = s => s.replace(/(\d+) (\d+)\/(\d+)/g, (_, w, n, d) => mx(w, n, d)).replace(/(\d+)\/(\d+)/g, (_, n, d) => fr(n, d));
  Object.assign(HK, { fr, mx, m, q, t, gcd, red });

  /* ---------- מבנה ---------- */
  HK.flames = (n, sz = 3.2) => Array.from({ length: 3 }, (_, i) => `<svg width="${sz}mm" height="${sz * 1.35}mm" viewBox="0 0 10 14"><path d="M5 1 C8 5 9 8 8 10.5 A3.4 3.4 0 0 1 2 10.5 C1 8 2.5 5 5 1Z" fill="${i < n ? 'var(--flame)' : 'none'}" stroke="${i < n ? 'var(--gold)' : 'var(--line)'}" stroke-width=".9"/></svg>`).join('');
  // עמוד: o = { sheet, title, lv, n, of, who, body, sol, art }
  HK.page = o => `<section class="pg${o.sol ? ' sol' : ''}" data-sheet="${o.sheet}" data-lv="${o.lv}">
    <header class="pg-h">
      <span class="hart">${o.art || HK.art.hanukkiya({ w: 15, lit: 8 })}</span>
      <div class="ttl"><small>מדליקים את החשיבה · שמונה ימים של מתמטיקה בחנוכה</small><b>${o.title}${o.sol ? ' <span class="tag">פתרונות למורה</span>' : ''}</b></div>
      ${o.lv ? `<div class="lvl"><div class="fl">${HK.flames(o.lv)}</div>רמה ${o.lv} · ${LVN[o.lv]}</div>` : ''}
    </header>
    ${o.who ? `<div class="who"><span>שם: <i style="width:58mm"></i></span><span>כיתה: <i style="width:16mm"></i></span><span>תאריך: <i style="width:26mm"></i></span></div>` : ''}
    <div class="pg-b">${o.body}</div>
    <footer class="pg-f"><span>${o.foot || 'דף ' + o.sheetNo + ' · ' + o.title}</span><span>עמוד ${o.n} מתוך ${o.of}</span><span class="brand">mathinclass</span></footer>
  </section>`;
  // משימה
  HK.task = (n, title, body, o = {}) => `<div class="task${o.chal ? ' chal' : ''}"${o.h ? ` style="min-height:${o.h}mm"` : ''}>
    <div class="tk-h"><span class="tk-n">${n}</span><span class="tk-t">${title}</span>${o.kind ? `<span class="tk-k">${o.kind}</span>` : ''}${o.enr ? '<span class="enr">העשרה</span>' : ''}</div>${body}</div>`;
  HK.lines = (k = 2) => `<div class="lines">${'<i></i>'.repeat(k)}</div>`;
  HK.work = (h = 25, label = 'דרך הפתרון') => `<div class="work" style="height:${h}mm">${label ? `<span class="wl">${label}</span>` : ''}</div>`;
  HK.ans = (label = 'תשובה:', w) => `<div class="ans">${label}<i${w ? ` style="max-width:${w}mm"` : ''}></i></div>`;
  HK.hint = h => `<div class="hint"><b>רמז:</b><span>${h}</span></div>`;
  HK.box = (w = 13) => `<span class="box" style="min-width:${w}mm"></span>`;
  HK.claim = (who, s) => `<div class="claim"><b>${who}:</b> ״${s}״</div>`;
  HK.yn = (a = 'נכון', b = 'לא נכון') => `<span class="check"><span>${a}</span><span>${b}</span></span>`;
  // טבלה: head = [..] (מימין לשמאל), rows = [[..]], cell: string או {v, c}
  HK.table = (head, rows, o = {}) => `<table class="t"${o.style ? ` style="${o.style}"` : ''}>${o.cols ? `<colgroup>${o.cols.map(w => `<col style="width:${w}">`).join('')}</colgroup>` : ''}
    <thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map((c, i) => { const o2 = typeof c === 'object' && c !== null ? c : { v: c }; return `<td class="${o2.c || (i === 0 && o.key !== false ? 'k' : '')}"${o2.h ? ` style="height:${o2.h}mm"` : ''}>${o2.v == null ? '' : o2.v}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;

  /* ---------- איורים ---------- */
  const A = HK.art = {};
  const f = x => +x.toFixed(2);
  const flame = (x, y, s = 1) => `<path d="M${f(x)} ${f(y - 9 * s)} C${f(x + 3.6 * s)} ${f(y - 4.5 * s)} ${f(x + 3.4 * s)} ${f(y - 1.2 * s)} ${f(x + 2 * s)} ${f(y)} A2.6 2.6 0 0 1 ${f(x - 2 * s)} ${f(y)} C${f(x - 3.4 * s)} ${f(y - 1.2 * s)} ${f(x - 3.6 * s)} ${f(y - 4.5 * s)} ${f(x)} ${f(y - 9 * s)}Z" fill="var(--flame)" stroke="var(--gold)" stroke-width="${f(.5 * s)}"/><path d="M${f(x)} ${f(y - 5 * s)} C${f(x + 1.5 * s)} ${f(y - 2.5 * s)} ${f(x + 1.3 * s)} ${f(y - .5 * s)} ${f(x)} ${f(y)} C${f(x - 1.3 * s)} ${f(y - .5 * s)} ${f(x - 1.5 * s)} ${f(y - 2.5 * s)} ${f(x)} ${f(y - 5 * s)}Z" fill="var(--flame2)"/>`;
  A.flame = flame;
  /* חנוכייה: 8 קנים בשורה אחת באותו גובה + שמש גבוה יותר במרכז (או בצד). lit = כמה נרות דולקים (מימין), shamash = האם השמש דולק.
     w במ"מ. viewBox 0..200 × 0..130 */
  A.hanukkiya = (o = {}) => {
    const lit = o.lit == null ? 8 : o.lit, sh = o.shamash !== false, side = o.side;
    const W = 200, H = 130, cups = [], arms = [];
    const xs = []; // מיקומי 8 הקנים משמאל לימין
    const LX = [20, 39.5, 59, 78.5];
    for (let i = 0; i < 8; i++) xs.push(side ? 22 + i * 19 : (i < 4 ? LX[i] : 200 - LX[7 - i]));
    const sx = side ? 182 : 100;
    const cy = 52; // גובה הגביעים
    // זרועות: קשתות מהגבעול המרכזי
    const stemX = side ? 88.5 : 100;
    xs.forEach(x => arms.push(`<path d="M${f(x)} ${cy + 6} Q${f(x)} 92 ${stemX} 92" fill="none" stroke="var(--gold)" stroke-width="3.2" stroke-linecap="round"/>`));
    // נרות דולקים מימין לשמאל (כמו ההדלקה – הנר החדש משמאל; כאן: k הנרות הימניים)
    const order = xs.map((x, i) => i).reverse();
    xs.forEach((x, i) => {
      const on = order.indexOf(i) < lit;
      cups.push(`<rect x="${f(x - 6)}" y="${cy}" width="12" height="6" rx="1.5" fill="var(--gold2)" stroke="var(--gold)" stroke-width="1"/>`);
      if (on) cups.push(`<rect x="${f(x - 2.4)}" y="${cy - 16}" width="4.8" height="16" rx="1" fill="var(--sky)" stroke="var(--blue)" stroke-width=".8"/>` + flame(x, cy - 17.5, 1.05));
    });
    // שמש
    const shY = side ? cy - 6 : cy - 22;
    const shamash = `<path d="M${sx} ${shY + 6} L${sx} ${side ? 92 : 92}" stroke="var(--gold)" stroke-width="3.4"/>` +
      `<rect x="${sx - 7}" y="${shY}" width="14" height="6.5" rx="1.6" fill="var(--gold2)" stroke="var(--gold)" stroke-width="1"/>` +
      (sh ? `<rect x="${sx - 2.6}" y="${shY - 17}" width="5.2" height="17" rx="1" fill="var(--sky)" stroke="var(--blue)" stroke-width=".8"/>` + flame(sx, shY - 18.5, 1.1) : '');
    const base = `<path d="M${stemX} 92 L${stemX} 112" stroke="var(--gold)" stroke-width="5"/><path d="M${stemX - 26} 124 Q${stemX} 106 ${stemX + 26} 124 Z" fill="var(--gold2)" stroke="var(--gold)" stroke-width="1.2"/>` +
      (side ? `<path d="M${stemX} 92 Q${sx} 92 ${sx} 80" fill="none" stroke="var(--gold)" stroke-width="3.2"/>` : '');
    return `<svg viewBox="0 0 ${W} ${H}" width="${o.w || 40}mm" height="${f((o.w || 40) * H / W)}mm" role="img" aria-label="חנוכייה: שמונה קנים ושמש">${arms.join('')}${base}${shamash}${cups.join('')}</svg>`;
  };
  // סביבון עם אות (נ/ג/ה/פ)
  A.dreidel = (o = {}) => {
    const L = o.letter || 'נ', L2 = o.side || 'ג';
    return `<svg viewBox="0 0 64 84" width="${o.w || 14}mm" height="${f((o.w || 14) * 84 / 64)}mm" role="img" aria-label="סביבון">
      <path d="M27 3 h7 v14 h-7z" fill="var(--gold2)" stroke="var(--gold)" stroke-width="1.2"/><ellipse cx="30.5" cy="3.2" rx="3.5" ry="1.3" fill="var(--gold)"/>
      <path d="M8 22 L44 22 L56 15 L20 15 Z" fill="var(--goldsoft)" stroke="var(--navy)" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M44 22 L56 15 L56 47 L44 54 Z" fill="#c9d8ec" stroke="var(--navy)" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M8 22 H44 V54 H8 Z" fill="var(--sky)" stroke="var(--navy)" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M8 54 L44 54 L56 47 L33 80 Z" fill="#c9d8ec" stroke="var(--navy)" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M8 54 L44 54 L33 80 Z" fill="var(--sky)" stroke="var(--navy)" stroke-width="1.4" stroke-linejoin="round"/>
      <text x="26" y="46" font-size="22" font-weight="800" text-anchor="middle" fill="var(--navy)" direction="rtl">${L}</text>
      <text x="50" y="38" font-size="11" font-weight="700" text-anchor="middle" fill="var(--navy)" opacity=".55" direction="rtl" transform="skewY(-30) translate(0 29)">${L2}</text></svg>`;
  };
  // כד שמן
  A.jug = (o = {}) => `<svg viewBox="0 0 60 80" width="${o.w || 12}mm" height="${f((o.w || 12) * 80 / 60)}mm" role="img" aria-label="כד שמן">
    <path d="M22 8 H38 L36 18 C50 24 54 40 50 56 C47 68 40 74 30 74 C20 74 13 68 10 56 C6 40 10 24 24 18 Z" fill="var(--goldsoft)" stroke="var(--gold)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M47 30 C58 30 58 46 49 48" fill="none" stroke="var(--gold)" stroke-width="2.4"/>
    <path d="M14 44 C24 48 36 48 47 44 L46 52 C36 56 24 56 15 52Z" fill="var(--gold2)" opacity=".7"/>
    <rect x="21" y="4" width="18" height="5" rx="1.5" fill="var(--gold2)" stroke="var(--gold)" stroke-width="1"/></svg>`;
  // כוס מדידה ריקה עם קו בחצי (לצביעה): o.fill = 0..1 (כמה מלאה), o.marks = מספר חלקים
  A.cup = (o = {}) => {
    const k = o.marks || 2, fl = o.fill || 0, top = 8, bot = 58, hgt = bot - top;
    const xAt = y => 10 + (y - top) * 4 / hgt; // דפנות משופעות מעט
    let s = '';
    if (fl) { const y = bot - hgt * fl; s += `<path d="M${f(xAt(y))} ${f(y)} L${f(50 - xAt(y) + 10)} ${f(y)} L${f(50 - xAt(bot) + 10)} ${bot} L${f(xAt(bot))} ${bot} Z" fill="var(--sky)"/>`; }
    for (let i = 1; i < k; i++) { const y = bot - hgt * i / k; s += `<line x1="${f(xAt(y))}" y1="${f(y)}" x2="${f(60 - xAt(y))}" y2="${f(y)}" stroke="var(--blue)" stroke-width=".8" stroke-dasharray="2.5 2"/>`; }
    return `<svg viewBox="0 0 60 62" width="${o.w || 13}mm" height="${f((o.w || 13) * 62 / 60)}mm" role="img" aria-label="כוס מדידה">${s}
      <path d="M10 ${top} L14 ${bot} Q14 60 16 60 L44 60 Q46 60 46 ${bot} L50 ${top}" fill="none" stroke="var(--navy)" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M50 16 C58 16 58 34 48 34" fill="none" stroke="var(--navy)" stroke-width="1.6"/></svg>`;
  };
  // סופגנייה
  A.donut = (o = {}) => `<svg viewBox="0 0 70 50" width="${o.w || 14}mm" height="${f((o.w || 14) * 50 / 70)}mm" role="img" aria-label="סופגנייה">
    <ellipse cx="35" cy="30" rx="31" ry="17" fill="#e7b46a" stroke="#a8742c" stroke-width="1.4"/>
    <path d="M7 27 C14 18 56 18 63 27 C58 22 12 22 7 27Z" fill="#c98d3f" opacity=".5"/>
    <ellipse cx="35" cy="25" rx="26" ry="11" fill="#fffaf0" stroke="#e2d6bf" stroke-width=".8"/>
    <ellipse cx="35" cy="22" rx="8" ry="4.5" fill="#c0392b" stroke="#8e2a1f" stroke-width=".8"/>
    <g fill="#fff"><circle cx="20" cy="26" r="1"/><circle cx="48" cy="27" r="1"/><circle cx="30" cy="30" r="1"/><circle cx="42" cy="21" r=".9"/><circle cx="25" cy="21" r=".9"/></g></svg>`;
  // שעון עצר
  A.stopwatch = (o = {}) => `<svg viewBox="0 0 60 66" width="${o.w || 13}mm" height="${f((o.w || 13) * 66 / 60)}mm" role="img" aria-label="שעון עצר">
    <rect x="25" y="1" width="10" height="6" rx="1.5" fill="var(--gold2)" stroke="var(--gold)"/><circle cx="30" cy="37" r="25" fill="#fff" stroke="var(--navy)" stroke-width="2.4"/>
    <circle cx="30" cy="37" r="20" fill="var(--sky)" stroke="none"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${f(30 + 17 * Math.sin(a))}" y1="${f(37 - 17 * Math.cos(a))}" x2="${f(30 + 20 * Math.sin(a))}" y2="${f(37 - 20 * Math.cos(a))}" stroke="var(--navy)" stroke-width="1.2"/>`; }).join('')}
    <line x1="30" y1="37" x2="40" y2="24" stroke="var(--gold)" stroke-width="2.4" stroke-linecap="round"/><circle cx="30" cy="37" r="2.2" fill="var(--navy)"/></svg>`;
  // פס שבר: n חלקים, k צבועים. o: w (מ"מ), label
  A.bar = (n, k, o = {}) => {
    const W = 120, H = 16, cw = W / n;
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = W - (i + 1) * cw; // צובעים מימין
      s += `<rect x="${f(x + 1)}" y="1" width="${f(cw)}" height="${H}" fill="${i < k ? 'var(--gold2)' : '#fff'}" stroke="var(--navy)" stroke-width=".8"/>`;
    }
    return `<svg viewBox="0 0 ${W + 2} ${H + 2}" width="${o.w || 60}mm" height="${f((o.w || 60) * (H + 2) / (W + 2))}mm">${s}</svg>`;
  };

  /* ישר מספרים מדויק. כל הערכים בשלמים של יחידה קטנה (u) כדי שלא יהיו שגיאות עיגול.
     o = { from, to, step, label (כל כמה צעדים מספר), w (מ"מ), marks: [{v, t, above}], dec (ספרות בתווית), boxes: [v], arrows } */
  A.numberLine = o => {
    const k = Math.round(1 / o.step);
    const a = Math.round(o.from * k), b = Math.round(o.to * k), n = b - a;
    const W = 180, pad = 8, L = W - 2 * pad, y = 26, dx = L / n;
    const X = v => pad + (Math.round(v * k) - a) * dx;
    let s = `<line x1="${pad - 4}" y1="${y}" x2="${W - pad + 4}" y2="${y}" stroke="var(--ink)" stroke-width=".7"/>`;
    s += `<path d="M${W - pad + 6} ${y} l-3 -1.8 v3.6z M${pad - 6} ${y} l3 -1.8 v3.6z" fill="var(--ink)"/>`;
    const lab = o.label || 1, mid = o.mid;
    for (let i = 0; i <= n; i++) {
      const x = pad + i * dx, major = i % lab === 0, half = mid && i % mid === 0 && !major;
      const h = major ? 4.2 : half ? 3 : 2;
      s += `<line class="tk" x1="${f(x)}" y1="${f(y - h)}" x2="${f(x)}" y2="${f(y + h)}" stroke="var(--ink)" stroke-width="${major ? .7 : .45}"/>`;
      if (major && o.labels !== false) {
        const v = (a + i) / k;
        s += `<text x="${f(x)}" y="${y + 9.5}" font-size="${o.fs || 4.6}" text-anchor="middle" direction="ltr" fill="var(--ink)">${v.toFixed(o.dec == null ? 1 : o.dec)}</text>`;
      }
    }
    (o.marks || []).forEach(mk => {
      const x = X(mk.v), up = mk.above !== false, yy = up ? y - 6 - (mk.lift || 0) : y + 13 + (mk.lift || 0);
      s += `<circle cx="${f(x)}" cy="${y}" r="1.3" fill="var(--blue)"/>`;
      if (mk.t) s += `<line x1="${f(x)}" y1="${up ? y - 1.5 : y + 1.5}" x2="${f(x)}" y2="${f(up ? yy + 1 : yy - 4)}" stroke="var(--blue)" stroke-width=".4"/><text x="${f(x)}" y="${f(yy)}" font-size="4.2" text-anchor="middle" direction="rtl" fill="var(--blue)" font-weight="700">${mk.t}</text>`;
    });
    (o.arrows || []).forEach(ar => {
      const x = X(ar.v);
      s += `<path d="M${f(x)} ${y - 2.5} l-1.8 -4 h3.6z" fill="var(--gold)"/><text x="${f(x)}" y="${y - 8.5}" font-size="4.4" text-anchor="middle" direction="rtl" font-weight="700" fill="var(--navy)">${ar.t}</text>`;
    });
    (o.boxes || []).forEach(v => {
      const x = X(v);
      s += `<path d="M${f(x)} ${y + 3} v4" stroke="var(--blue)" stroke-width=".4"/><rect x="${f(x - 8)}" y="${y + 7}" width="16" height="7" rx="1" fill="#fff" stroke="var(--ink)" stroke-width=".5"/>`;
    });
    const H = o.h || 40;
    return `<svg viewBox="0 ${o.top || 0} ${W} ${H}" width="${o.w || 175}mm" height="${f((o.w || 175) * H / W)}mm" direction="ltr">${s}</svg>`;
  };

  /* ---------- גופים (הטלה אורתוגרפית: סיבוב סביב הציר האנכי ואז הטיה) ---------- */
  const V = HK.V3 = {};
  V.prism = (poly, h, o = {}) => { // poly: [[x,z],...] בסיס אופקי, גובה h כלפי מעלה, o.at = [x,y,z]
    const [X0, Y0, Z0] = o.at || [0, 0, 0], n = poly.length, P = [];
    poly.forEach(([x, z]) => P.push([X0 + x, Y0, Z0 + z]));
    poly.forEach(([x, z]) => P.push([X0 + x, Y0 + h, Z0 + z]));
    const F = [{ v: [...Array(n).keys()], kind: 'base' }, { v: [...Array(n).keys()].map(i => i + n), kind: 'base' }];
    for (let i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, (i + 1) % n + n, i + n], kind: 'side', smooth: o.smooth });
    return { P, F, fill: o.fill, fillTop: o.fillTop, smooth: o.smooth, label: o.label };
  };
  V.pyramid = (poly, h, o = {}) => {
    const [X0, Y0, Z0] = o.at || [0, 0, 0], n = poly.length, P = poly.map(([x, z]) => [X0 + x, Y0, Z0 + z]);
    const cx = poly.reduce((s, p) => s + p[0], 0) / n, cz = poly.reduce((s, p) => s + p[1], 0) / n;
    P.push([X0 + cx, Y0 + h, Z0 + cz]);
    const F = [{ v: [...Array(n).keys()], kind: 'base' }];
    for (let i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n], kind: 'side', smooth: o.smooth });
    return { P, F, fill: o.fill, smooth: o.smooth };
  };
  V.ngon = (k, r, rot = 0) => Array.from({ length: k }, (_, i) => { const a = rot + i * 2 * Math.PI / k; return [r * Math.cos(a), r * Math.sin(a)]; });
  V.rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  // ציור סצנה: solids[], o = { th (מעלות), ph, w (מ"מ), hidden (קווים נסתרים מקווקווים), pad }
  V.draw = (solids, o = {}) => {
    const th = (o.th == null ? 28 : o.th) * Math.PI / 180, ph = (o.ph == null ? 22 : o.ph) * Math.PI / 180;
    const T = ([x, y, z]) => { const x1 = x * Math.cos(th) + z * Math.sin(th), z1 = -x * Math.sin(th) + z * Math.cos(th); return [x1, y * Math.cos(ph) + z1 * Math.sin(ph), z1 * Math.cos(ph) - y * Math.sin(ph)]; };
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const all = [];
    solids.forEach(S => {
      const Q = S.P.map(T), C = Q.reduce((s, p) => [s[0] + p[0] / Q.length, s[1] + p[1] / Q.length, s[2] + p[2] / Q.length], [0, 0, 0]);
      S.F.forEach(F => {
        const pts = F.v.map(i => Q[i]), fc = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
        let nrm = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
        if (dot(nrm, sub(fc, C)) < 0) nrm = nrm.map(x => -x);
        F.vis = nrm[2] < -1e-9; F.Q = pts;
      });
      S.Q = Q; S.depth = C[2]; S.C = C; all.push(S);
    });
    // גבולות
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    all.forEach(S => S.Q.forEach(p => { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }));
    const pad = o.pad == null ? 3 : o.pad, W = mxx - mnx + 2 * pad, H = mxy - mny + 2 * pad;
    const sx = p => f(p[0] - mnx + pad), sy = p => f(mxy - p[1] + pad);
    const sw = o.sw || Math.max(W, H) / 170;
    let out = '';
    const order = o.order ? all.slice() : all.slice().sort((a, b) => o.layered && (a.layer || 0) !== (b.layer || 0) ? (a.layer || 0) - (b.layer || 0) : b.depth - a.depth);
    order.forEach(S => {
      const faces = S.F.slice();
      let body = '', hid = '', edges = '';
      faces.filter(F => F.vis).forEach(F => {
        const fill = F.kind === 'base' && S.fillTop ? S.fillTop : (S.fill || '#fff');
        const sh = F.kind === 'side' && !S.smooth ? '' : '';
        body += `<polygon points="${F.Q.map(p => sx(p) + ',' + sy(p)).join(' ')}" fill="${fill}" stroke="${S.smooth && F.kind === 'side' ? fill : 'none'}" stroke-width="${f(sw * .6)}"${sh}/>`;
      });
      // מקצועות: לכל קטע – אילו פאות נוגעות בו
      const E = new Map();
      S.F.forEach(F => F.v.forEach((a, i) => { const b = F.v[(i + 1) % F.v.length], key = a < b ? a + '-' + b : b + '-' + a; if (!E.has(key)) E.set(key, { a, b, fs: [] }); E.get(key).fs.push(F); }));
      E.forEach(e => {
        const vis = e.fs.filter(F => F.vis).length, smoothEdge = e.fs.length === 2 && e.fs.every(F => F.smooth);
        const p = S.Q[e.a], r = S.Q[e.b];
        const seg = `x1="${sx(p)}" y1="${sy(p)}" x2="${sx(r)}" y2="${sy(r)}"`;
        if (smoothEdge) { if (vis === 1) edges += `<line ${seg} stroke="var(--ink)" stroke-width="${f(sw)}" stroke-linecap="round"/>`; return; }
        if (vis > 0) edges += `<line ${seg} stroke="var(--ink)" stroke-width="${f(sw)}" stroke-linecap="round"/>`;
        else if (o.hidden) hid += `<line ${seg} stroke="var(--ink)" stroke-width="${f(sw * .7)}" stroke-dasharray="${f(sw * 3)} ${f(sw * 2.2)}"/>`;
      });
      out += body + hid + edges;
      if (S.label) { const c = S.Q.reduce((s, p) => [s[0] + p[0] / S.Q.length, s[1] + p[1] / S.Q.length], [0, 0]); out += `<text x="${sx(c)}" y="${sy(c)}" font-size="${f(sw * 9)}" text-anchor="middle" dominant-baseline="middle" font-weight="700" fill="var(--navy)">${S.label}</text>`; }
    });
    const wmm = o.w || 40;
    return `<svg viewBox="0 0 ${f(W)} ${f(H)}" width="${wmm}mm" height="${f(wmm * H / W)}mm">${out}${o.extra ? o.extra(sx, sy, T) : ''}</svg>`;
  };

  /* ---------- רשת משבצות לשרטוט ---------- */
  // cols × rows משבצות בגודל cell מ"מ; axis = מספר עמודה לציר סימטרייה אנכי; paths = [{d (בנקודות רשת), stroke, fill, w}]
  A.grid = (cols, rows, o = {}) => {
    const c = 10;
    let s = '';
    for (let i = 0; i <= cols; i++) s += `<line x1="${i * c}" y1="0" x2="${i * c}" y2="${rows * c}" stroke="var(--grid)" stroke-width=".6"/>`;
    for (let j = 0; j <= rows; j++) s += `<line x1="0" y1="${j * c}" x2="${cols * c}" y2="${j * c}" stroke="var(--grid)" stroke-width=".6"/>`;
    s += `<rect x="0" y="0" width="${cols * c}" height="${rows * c}" fill="none" stroke="var(--line)" stroke-width=".8"/>`;
    if (o.axis != null) s += `<line x1="${o.axis * c}" y1="-4" x2="${o.axis * c}" y2="${rows * c + 4}" stroke="var(--blue)" stroke-width="1.4" stroke-dasharray="6 4"/>`;
    (o.paths || []).forEach(p => {
      const d = p.pts.map((pt, i) => (i ? 'L' : 'M') + pt[0] * c + ' ' + pt[1] * c).join(' ') + (p.close ? 'Z' : '');
      s += `<path d="${d}" fill="${p.fill || 'none'}" stroke="${p.stroke || 'var(--navy)'}" stroke-width="${p.w || 2}" stroke-linejoin="round" stroke-linecap="round"${p.dash ? ' stroke-dasharray="5 3"' : ''}/>`;
    });
    const cell = o.cell || 5;
    return `<svg viewBox="-5 -5 ${cols * c + 10} ${rows * c + 10}" width="${f((cols * c + 10) * cell / c)}mm" height="${f((rows * c + 10) * cell / c)}mm">${s}</svg>`;
  };

  /* ---------- מילוי עמוד: המקום שנשאר בתחתית מתחלק לשטחי הכתיבה (לא לוחצים – רק מרחיבים) ---------- */
  HK.fit = root => {
    const MM = 3.7795;
    (root || document).querySelectorAll('.pg-b').forEach(b => {
      const kids = [...b.children]; if (!kids.length) return;
      const free = (b.getBoundingClientRect().bottom - Math.max(...kids.map(k => k.getBoundingClientRect().bottom))) / MM - 3;
      if (free < 4) return;
      const ws = [...b.querySelectorAll('.work')];
      if (ws.length) { const add = Math.min(free / ws.length, 45); ws.forEach(w => { w.style.height = (parseFloat(w.style.height) + add) + 'mm'; }); return; }
      const ls = [...b.querySelectorAll('.lines')];
      if (ls.length) { const k = Math.min(Math.floor(free / 8.5 / ls.length), 4); if (k > 0) ls.forEach(l => { l.insertAdjacentHTML('beforeend', '<i></i>'.repeat(k)); }); }
    });
  };

  /* ---------- בניית קובץ ---------- */
  // sheet = { id, no, title, levels: {1: [bodies...], 2: [...], 3: [...]}, sol: {1: [...], ...} } ; מחזיר HTML של העמודים
  // סמלים שאין בגופן Heebo – כ-SVG, כדי שה-PDF יכיל רק גופני TrueType (גופן Type 3 מוצג ריק בחלק מהמציגים)
  const SYM = {
    '★': '<svg class="sym" viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align:-.12em"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3 6.1 20.5l1.3-6.5L2.5 9.4l6.6-.8z" fill="currentColor"/></svg>',
    '✓': '<svg class="sym" viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align:-.12em"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '✗': '<svg class="sym" viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align:-.12em"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    '▢': '<span style="display:inline-block;width:.8em;height:.9em;border:.3mm solid currentColor;border-radius:.6mm;vertical-align:-.1em"></span>'
  };
  HK.sym = h => h.replace(/[★✓✗▢]/g, c => SYM[c]);
  HK.render = (sheet, lv, o = {}) => {
    const pages = (o.sol ? sheet.sol : sheet.levels)[lv];
    return HK.sym(pages.map((body, i) => HK.page({ sheet: sheet.id, sheetNo: sheet.no, title: sheet.title, lv: sheet.noLevel ? 0 : lv, foot: sheet.foot, n: i + 1, of: pages.length, who: !o.sol && i === 0, body, sol: o.sol, art: sheet.art && sheet.art() })).join(''));
  };
})(typeof window !== 'undefined' ? window : globalThis);
