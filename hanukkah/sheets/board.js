/* לוח הבחירה "מאירים את המתמטיקה" – 3×3. המרכז ("אתגר שמונת הנרות") חובה, ובוחרים עוד 5 משבצות. */
(function (G) {
  const H = G.HK, { fr, m, task, lines, box } = H;
  const CELLS = [
    [1, 'כמה נרות מדליקים?', 'סדרות, סכומים ותכנון קנייה'],
    [2, 'נס פך השמן', 'כפל וחילוק שברים'],
    [3, 'המתכון הסודי לסופגניות', 'הגדלה והקטנה של מתכון'],
    [4, 'יריד חנוכה', 'מבצעים, רווח ותקציב'],
    null,
    [5, 'הסוד המתמטי של הסביבון', 'חקר נתונים'],
    [6, 'תחרות בניית חנוכיות', 'גופים וסימטרייה'],
    [7, 'תחרות הסביבון המהיר', 'מספרים עשרוניים'],
    [8, 'אתגר המכבים', 'חידות וחשיבה לוגית']
  ];
  const candle = `<svg width="7mm" height="14mm" viewBox="0 0 20 40"><path d="M10 2 C14 7 15 10 13.5 12.5 A4 4 0 0 1 6.5 12.5 C5 10 6 7 10 2Z" fill="none" stroke="var(--gold)" stroke-width="1.1"/><rect x="5.5" y="15" width="9" height="22" rx="1.5" fill="#fff" stroke="var(--navy)" stroke-width="1.2"/></svg>`;
  const cell = c => c ? `<div style="border:.5mm solid var(--gold2);border-radius:3mm;background:var(--cream);padding:2.5mm 3mm;display:flex;flex-direction:column;gap:1mm;min-height:68mm">
      <div style="display:flex;align-items:center;gap:2mm"><span class="tk-n" style="transform:none">${c[0]}</span><b style="color:var(--navy);font-size:11pt;line-height:1.25">${c[1]}</b></div>
      <div style="font-size:9.5pt;color:var(--muted)">${c[2]}</div>
      <div style="font-size:9.5pt;white-space:nowrap">רמה: <span class="check" style="display:inline-flex;gap:1.5mm"><span>1</span><span>2</span><span>3</span></span></div>
      <div style="margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;font-size:9pt"><span>סיימתי: <span class="box" style="min-width:6mm;height:6mm"></span></span>${candle}</div></div>`
    : `<div style="border:.8mm solid var(--gold);border-radius:3mm;background:var(--goldsoft);padding:2.5mm 3mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:1mm;min-height:68mm">
      ${H.art.hanukkiya({ w: 30, lit: 8 })}<b style="font-family:'Frank Ruhl Libre','Heebo',serif;font-size:13pt;color:var(--navy)">אתגר שמונת הנרות</b>
      <span style="font-size:9.5pt;font-weight:700;color:var(--gold)">חובה לכולם</span><span style="font-size:9pt">בעמוד הבא</span></div>`;
  const Q = [
    ['דף 1', `כמה נרות דולקים (כולל השמש) בערב השלישי?`, 4],
    ['דף 2', `${m(`44 × ${fr(1, 4)} =`)}`, 11],
    ['דף 7', `כמה מאיות יש במספר ${m('0.45')}?`, 45],
    ['דף 4', `כמה שקלים עולים 4 סביבונים, ${m('2.50')} ₪ כל אחד?`, 10],
    ['דף 5', `בניסוי של 40 סיבובים, ג יצאה ב-${fr(1, 5)} מהפעמים. כמה פעמים יצאה ג?`, 8],
    ['דף 6', `כמה קדקודים יש לקובייה?`, 8],
    ['דף 8', `מה הגימטריה של המילה ״נר״? (${m('נ = 50')}, ${m('ר = 200')})`, 250],
    ['דף 8', `${m('8 + 8 × 2 =')}`, 24]
  ];
  const SUM = Q.reduce((s, q) => s + q[2], 0);
  const page1 = `<div class="intro"><div><p><b>מאירים את המתמטיקה!</b> המשבצת במרכז – אתגר שמונת הנרות – היא חובה. מתוך שמונה המשבצות שמסביב בחרו <b>5</b>. בכל משבצת: בחרו רמה, פתרו את הדף, סמנו ״סיימתי״ וצבעו את הנר.</p></div></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3mm">${CELLS.map(cell).join('')}</div>
    <div style="display:flex;gap:6mm;justify-content:center;font-size:10.5pt;margin-top:1mm"><span>בחרתי 5 משבצות + המרכז: <span class="box" style="min-width:6mm;height:6mm"></span></span><span>חתימת המורה: <i style="display:inline-block;width:40mm;border-bottom:.3mm solid var(--ink)"></i></span></div>`;
  const page2 = `<div class="intro"><div><p><b>אתגר שמונת הנרות.</b> בכל נר – שאלה קצרה מאחד מדפי החנוכה. פתרו, כתבו את התשובה בתיבה, והדליקו (צבעו) את הלהבה.</p></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm 5mm">${Q.map((q, i) => `<div class="task" style="border:.35mm solid var(--line);border-radius:2.5mm;padding:2mm 3mm;display:flex;gap:2.5mm;align-items:flex-start">
      <div style="text-align:center">${candle}<div style="font-weight:700;color:var(--navy)">${i + 1}</div></div>
      <div style="flex:1"><div style="font-size:8.5pt;color:var(--gold);font-weight:600">${q[0]}</div><p style="margin:0 0 1.5mm">${q[1]}</p>
      <div class="work" style="height:11mm"></div><div class="ans">תשובה: ${box(18)}</div></div></div>`).join('')}</div>
    <div class="card" style="padding:2.5mm 4mm"><b>בדיקה עצמית:</b> חברו את שמונה התשובות. אם הכול נכון, תקבלו את המספר שכתוב הפוך למטה. ${box(22)}</div>
    <div style="text-align:center;transform:rotate(180deg);font-size:10pt;color:var(--muted);margin-top:1mm">סכום כל התשובות: ${SUM}</div>`;
  const S = (h, b) => `<div class="sk"><h5>${h}</h5>${b}</div>`;
  const sol = S('אתגר שמונת הנרות – תשובות', `<ol style="margin:0;padding-inline-start:6mm">${Q.map(q => `<li>${q[1]} → <b>${q[2]}</b></li>`).join('')}</ol><p>סכום: <b>${SUM}</b>.</p>`) +
    S('משבצות הבחירה', '<p>הפתרונות לכל משבצת נמצאים בדפי הפתרונות של הדף המתאים, לפי הרמה שהתלמיד בחר.</p>') +
    `<div class="ped"><b>דגש למורה:</b> המרכז חובה; אפשר לקבוע מראש שאחת מחמש המשבצות תהיה ברמה 2 לפחות. הבדיקה העצמית בסכום מאפשרת לתלמיד לדעת אם טעה – בלי לדעת איפה.</div>`;

  H.SHEETS.board = {
    id: 'board', no: 0, title: 'לוח הבחירה – מאירים את המתמטיקה', noLevel: true, foot: 'לוח הבחירה · מאירים את המתמטיקה',
    art: () => H.art.hanukkiya({ w: 15, lit: 8 }), Q, SUM,
    levels: { 1: [page1, page2] }, sol: { 1: [sol] }
  };
})(typeof window !== 'undefined' ? window : globalThis);
