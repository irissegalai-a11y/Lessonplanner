/* פעולות בשברים עשרוניים – משחקי אנימציה, משחק נפרד לכל מיומנות (dopGameOpen(skill, from), dopHub(from))
 * מסגרת משותפת (כמו "בונים דרך בין המספרים"): מפת שלבים, כוכבים (⭐ = נכון בניסיון הראשון בלי רמז), דמות שמדברת, "בלי תנועה",
 * סולם עזרה: טעות → רמז במילים → רמז חזותי → "פותרים יחד" (הצעד נעשה לבד ומסביר). בלי שעון. בסוף שלב – חגיגה; בסוף המשחק – סיכום ו"שוב".
 *   addV – מנוף הספרות (מנופית): מיישרים שורות עם המנוף, משלימים אפסים, מחברים עמודה אחרי עמודה – ההעברה עולה בווי המנוף
 *   subV – מכרה הפריטה (פריטון): כשאין מספיק – מכים בגביש משמאל והוא נשבר ל-10 רסיסים שעוברים ימינה
 *   addH – קפיצי בסוואנה (קנגורו): בוחרים איך לפרק, קפיצי קופץ על הישר, ובונים את התשובה
 *   subH – רכבת התחנות (קטרית): נוסעים אחורה דרך תחנת השלם, או סופרים קדימה מהמחסר, או מעגלים ומתקנים
 *   mul  – חוות הנקודה (נקודון הרובוט): שותלים שדה במודל שטח, רצועות, והנקודה קופצת למקומה
 *   conv – מכונת ההמרה (מַמְרָה): מרחיבים ל-10/100/1000, מכונת החילוק, שאריות שחוזרות – מסתיים או מחזורי */
(function (root) {
  'use strict';
  const DOP = root.DOP, U = root.DOPU, M = DOP.M, F = U.FRh;
  const W = root;
  const tr = (a, d) => { try { if (typeof W.track === 'function') W.track(a, d); } catch (e) { /* לא חובה */ } };
  // ---------- הדמויות (מקוריות) ----------
  const MASC = {
    addV: { name: 'מנופית', svg: '<g><circle cx="0" cy="-34" r="13" fill="#ffd9b3" stroke="#3b2a1a" stroke-width="2"/><path d="M-15 -38 Q0 -60 15 -38 Z" fill="#ffc21a" stroke="#3b2a1a" stroke-width="2"/><rect x="-16" y="-40" width="32" height="5" rx="2" fill="#ffb000"/><circle cx="-5" cy="-34" r="1.8"/><circle cx="5" cy="-34" r="1.8"/><path d="M-4 -28 q4 3 8 0" stroke="#3b2a1a" stroke-width="1.6" fill="none"/><rect x="-13" y="-21" width="26" height="28" rx="7" fill="#ff8a3d" stroke="#3b2a1a" stroke-width="2"/><rect x="-11" y="-14" width="22" height="4" fill="#ffe14d"/><path d="M-9 7 v14 M9 7 v14" stroke="#3b2a1a" stroke-width="5" stroke-linecap="round"/></g>' },
    subV: { name: 'פריטון', svg: '<g><circle cx="0" cy="-34" r="13" fill="#f2c9a0" stroke="#2a2a2a" stroke-width="2"/><path d="M-15 -37 Q0 -58 15 -37 Z" fill="#6f7d8c" stroke="#2a2a2a" stroke-width="2"/><circle cx="0" cy="-47" r="4" fill="#ffe66d" stroke="#2a2a2a" stroke-width="1.5"/><circle cx="-5" cy="-33" r="1.8"/><circle cx="5" cy="-33" r="1.8"/><path d="M-4 -27 q4 3 8 0" stroke="#2a2a2a" stroke-width="1.6" fill="none"/><rect x="-13" y="-21" width="26" height="28" rx="7" fill="#5b7bd5" stroke="#2a2a2a" stroke-width="2"/><g class="pick"><path d="M12 -12 L30 -34" stroke="#7a4a1d" stroke-width="4" stroke-linecap="round"/><path d="M22 -42 Q34 -38 38 -26" stroke="#555" stroke-width="5" fill="none" stroke-linecap="round"/></g><path d="M-9 7 v14 M9 7 v14" stroke="#2a2a2a" stroke-width="5" stroke-linecap="round"/></g>' },
    addH: { name: 'קפיצי', svg: '<g><ellipse cx="0" cy="-8" rx="15" ry="20" fill="#d9954f" stroke="#4a2c10" stroke-width="2"/><ellipse cx="0" cy="-2" rx="8" ry="11" fill="#f3d0a6"/><circle cx="4" cy="-36" r="11" fill="#d9954f" stroke="#4a2c10" stroke-width="2"/><path d="M-2 -46 l-4 -14 l7 9 Z M8 -46 l2 -15 l3 12 Z" fill="#d9954f" stroke="#4a2c10" stroke-width="1.5"/><circle cx="8" cy="-37" r="1.8"/><circle cx="14" cy="-33" r="2" fill="#4a2c10"/><path d="M-14 6 Q-34 14 -30 26" stroke="#4a2c10" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-6 10 l-6 12 h14 M6 10 l4 12 h12" stroke="#4a2c10" stroke-width="4" fill="none" stroke-linecap="round"/></g>' },
    subH: { name: 'קטרית', svg: '<g><rect x="-26" y="-30" width="40" height="30" rx="5" fill="#e5484d" stroke="#3a1517" stroke-width="2"/><rect x="-20" y="-24" width="12" height="11" rx="2" fill="#bfe6ff"/><rect x="14" y="-18" width="16" height="18" rx="3" fill="#e5484d" stroke="#3a1517" stroke-width="2"/><rect x="-4" y="-44" width="9" height="14" fill="#444"/><circle cx="-15" cy="4" r="7" fill="#333"/><circle cx="8" cy="4" r="7" fill="#333"/><circle cx="24" cy="5" r="5" fill="#333"/><circle cx="-13" cy="-19" r="1.6"/><path d="M-17 -14 q3 2 6 0" stroke="#3a1517" stroke-width="1.4" fill="none"/></g>' },
    mul: { name: 'נקודון', svg: '<g><rect x="-16" y="-48" width="32" height="26" rx="8" fill="#9bd1f2" stroke="#1d3557" stroke-width="2"/><circle cx="-6" cy="-36" r="4" fill="#fff" stroke="#1d3557" stroke-width="1.5"/><circle cx="6" cy="-36" r="4" fill="#fff" stroke="#1d3557" stroke-width="1.5"/><circle cx="-6" cy="-36" r="1.6"/><circle cx="6" cy="-36" r="1.6"/><path d="M0 -48 v-8" stroke="#1d3557" stroke-width="2"/><circle cx="0" cy="-58" r="4" fill="#ff5d8f"/><rect x="-14" y="-20" width="28" height="26" rx="5" fill="#c2185b" stroke="#1d3557" stroke-width="2"/><circle cx="0" cy="-7" r="4" fill="#fff"/><path d="M-8 6 v14 M8 6 v14" stroke="#1d3557" stroke-width="5" stroke-linecap="round"/></g>' },
    conv: { name: 'מַמְרָה', svg: '<g><rect x="-20" y="-46" width="40" height="44" rx="8" fill="#7fd6dd" stroke="#0b3d42" stroke-width="2"/><rect x="-14" y="-40" width="28" height="14" rx="3" fill="#fff" stroke="#0b3d42" stroke-width="1.5"/><text x="0" y="-29" text-anchor="middle" font-size="11" font-weight="700" fill="#0b3d42">3/4</text><circle cx="-7" cy="-16" r="3" fill="#0b3d42"/><circle cx="7" cy="-16" r="3" fill="#0b3d42"/><path d="M-5 -8 q5 4 10 0" stroke="#0b3d42" stroke-width="1.8" fill="none"/><path d="M-20 -20 h-8 M20 -20 h8" stroke="#0b3d42" stroke-width="3" stroke-linecap="round"/><path d="M-10 -2 v18 M10 -2 v18" stroke="#0b3d42" stroke-width="5" stroke-linecap="round"/></g>' }
  };
  // ---------- הגדרות המשחקים ----------
  const ST = (name, icon, lv, fam, extra) => Object.assign({ name, icon, lv, fam }, extra || {});
  const GAMES = {
    addV: { title: 'מנוף הספרות', icon: '🏗️', goal: 'לבנות מגדל: כל תרגיל נכון = קומה חדשה. מיישרים, משלימים אפסים ומחברים עמודה אחרי עמודה.',
      stages: [ST('יסודות', '🧱', 1, 'same2'), ST('אפסים חסרים', '0️⃣', 2, 'diff'), ST('שלם ועשרוני', '🔩', 2, 'wholeDec'), ST('שלושה מחוברים', '🏢', 3, 'three'), ST('מגדל האלפיות', '🏙️', 3, 'p3')] },
    subV: { title: 'מכרה הפריטה', icon: '⛏️', goal: 'לאסוף גבישים במכרה: כל תרגיל נכון פותח עגלה מלאה. כשאין מספיק – מכים בגביש משמאל ופורטים אותו ל-10.',
      stages: [ST('המנהרה הראשונה', '🔦', 1, 'same2'), ST('משלימים אפס', '0️⃣', 2, 'shortTop'), ST('משלם שלם', '🪨', 2, 'wholeDec'), ST('מעבר לאפסים', '💎', 3, 'zeros'), ST('המערה העמוקה', '🌋', 3, 'wholeP3')] },
    addH: { title: 'קפיצי בסוואנה', icon: '🦘', goal: 'לעזור לקפיצי להגיע לבור המים בקפיצות חכמות: מפרקים, קופצים ומרכיבים – בעל פה.',
      stages: [ST('עד השלם', '🌾', 1, 'toWhole'), ST('שלמים ועשיריות', '🌳', 1, 'splitCarry'), ST('מאיות', '🦒', 2, 'toWholeH'), ST('מעגלים ומתקנים', '🐘', 2, 'comp9'), ST('שלושה ביחד', '🌅', 3, 'three')] },
    subH: { title: 'רכבת התחנות', icon: '🚂', goal: 'לנהוג ברכבת של קטרית: כל שלם הוא תחנה. נוסעים אחורה דרך התחנה, או סופרים קדימה – ומגיעים בדיוק.',
      stages: [ST('דרך התחנה', '🚉', 1, 'back'), ST('משלם שלם', '🛤️', 1, 'wholeMinus'), ST('סופרים קדימה', '⏩', 2, 'countUp'), ST('מעגלים ומתקנים', '🔁', 2, 'comp9'), ST('הקו המהיר', '🚄', 3, 'countUpX')] },
    mul: { title: 'חוות הנקודה', icon: '🌱', goal: 'לעזור לנקודון לשתול שדות ולמקם את הנקודה במקום הנכון – כדי שהקציר יהיה בדיוק בגודל הנכון.',
      stages: [ST('שדה קטן', '🌱', 2, 'tt', { mode: 'area' }), ST('שורות זרעים', '🌾', 1, 'decWhole', { mode: 'strips' }), ST('הנקודה הקופצת', '🤖', 2, 'wt', { mode: 'point' }), ST('אפסים מסתתרים', '🔍', 3, 'zeroIn', { mode: 'point' }), ST('האומדן של החווה', '🎯', 3, 'tt2', { mode: 'est' })] },
    conv: { title: 'מכונת ההמרה', icon: '🔄', goal: 'להפעיל את המכונה של מַמְרָה: שבר נכנס – שבר עשרוני יוצא. קודם הרחבה, אחר כך חילוק, ובסוף השברים המיוחדים.',
      stages: [ST('הרחבה ל-10 ו-100', '🔟', 1, 'exp100', { mode: 'exp' }), ST('עד 1000', '🔢', 2, 'exp1000', { mode: 'exp' }), ST('מכונת החילוק', '➗', 2, 'div', { mode: 'div' }), ST('שארית שחוזרת', '🔁', 3, 'rep', { mode: 'rep' }), ST('מסתיים או מחזורי?', '🗂️', 3, 'cls', { mode: 'cls' })] }
  };
  const TASKS = 3;

  // ======================================================================
  // המסגרת
  // ======================================================================
  root.dopGameOpen = function dopGameOpen(skill, from, opts) {
    const WH = opts && opts.whole ? opts.whole : null; // חיבור במאונך במספרים שלמים (כיתות ב'–ה')
    const GM = WH ? wholeGM(WH) : GAMES[skill], SK = DOP.SKILLS[skill], MS = MASC[skill];
    const TOP = WH ? (opts.topic || null) : SK.topic;
    if (!GM) return;
    const FG = from === 'games', FC = from === 'class', FH = from === 'hub';
    const back = () => { if (FC && typeof W.classSub === 'function') W.classSub('games'); else if (FH) dopHub(); else if (FG && typeof W.home === 'function') { try { homeTab = 'games'; } catch (e) { /* */ } W.home(); } else if (TOP) W.topicHome(TOP); else if (typeof W.home === 'function') { try { homeTab = 'games'; } catch (e) { /* */ } W.home(); } };
    const backT = FC ? 'למשחק לכל הכיתה' : FH ? 'לכל המשחקים' : FG || !TOP ? 'למשחקים' : 'לדף הנושא';
    try { if (typeof W.stopRace === 'function') W.stopRace(); } catch (e) { /* */ }
    try { state = null; } catch (e) { /* */ }
    try { lessonView = null; } catch (e) { /* */ }
    if (typeof W.stopSpeak === 'function') W.stopSpeak();
    if (typeof W.navPush === 'function') W.navPush('dopgame');
    window.scrollTo(0, 0);
    const app = document.getElementById('app');
    const G = { si: 0, ti: 0, stars: 0, total: 0, fixed: 0, stageStars: [], used: new Set(), tower: 0 };
    app.innerHTML = `${typeof W.crumbs === 'function' && TOP ? W.crumbs(TOP, GM.title) : ''}
      <div class="topbar"><span class="title">${GM.icon} ${GM.title}</span><button class="ghost navhome" id="dgQuit">${typeof W.ic === 'function' ? W.ic('back') : '→'} ${backT}</button></div>
      <div class="dog dog-${skill}" id="dg" style="--gc:${SK.color}">
        <div class="dog-hud"><div class="dog-map" aria-label="השלבים"></div><div class="dog-score"><span class="dog-stars" aria-label="כוכבים">⭐ <b>0</b></span><button type="button" class="dog-still"></button></div></div>
        <div class="dog-scene"><div class="dog-world"></div><div class="dog-play"></div><svg class="dog-ch" viewBox="-40 -70 80 100" aria-hidden="true">${MS.svg}</svg><div class="dog-fx" aria-hidden="true"></div></div>
        <div class="dog-bub" aria-live="polite"></div>
        <div class="dog-act"></div>
        <div class="dog-tch"></div>
      </div>`;
    const dg = document.getElementById('dg'), q = s => dg.querySelector(s), play = q('.dog-play'), ch = q('.dog-ch');
    document.getElementById('dgQuit').onclick = back;
    const say = h => { const b = q('.dog-bub'); b.innerHTML = `<span class="dog-who">${MS.name}:</span> ${h}`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
    const act = h => { q('.dog-act').innerHTML = h; };
    const mood = m => { ch.setAttribute('class', 'dog-ch' + (m ? ' ' + m : '')); if (m && m !== 'idle') setTimeout(() => { if (ch.getAttribute('class').includes(m)) ch.setAttribute('class', 'dog-ch'); }, 1300); };
    const stillBtn = () => { const b = q('.dog-still'); b.textContent = U.still() ? '🐢 בלי תנועה: פועל' : '🐢 בלי תנועה'; b.setAttribute('aria-pressed', U.still()); dg.classList.toggle('dog-noanim', U.still()); };
    q('.dog-still').onclick = () => { U.setStill(!U.still()); stillBtn(); };
    stillBtn();
    const map = () => { q('.dog-map').innerHTML = GM.stages.map((s, i) => `<span class="dog-dot${i < G.si ? ' done' : i === G.si ? ' cur' : ''}" title="${s.name}">${s.icon}</span>`).join('<i></i>') + `<span class="dog-tk">${G.ti < TASKS ? `משימה ${G.ti + 1}/${TASKS}` : ''}</span>`; q('.dog-stars b').textContent = G.stars; };
    function confetti(n = 28) {
      if (U.still()) return;
      const fx = q('.dog-fx'), cols = ['#ff7aa8', '#ffd84d', '#5ab8ec', '#72c45c', '#ff9a4d', '#a98bff'];
      for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--dx:${(Math.random() * 2 - 1) * 70}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * 0.3}s`; fx.appendChild(s); setTimeout(() => s.remove(), 1800); }
    }
    const starBump = () => { const s = q('.dog-stars'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); };
    // משימה הסתיימה: first = בלי טעות ובלי רמז
    function win(first, msg) {
      tchClear();
      G.total++; if (first) { G.stars++; G.stageStars[G.si] = (G.stageStars[G.si] || 0) + 1; starBump(); } else G.fixed++;
      map(); mood('cheer'); confetti(first ? 22 : 10);
      say(`${first ? '⭐ ' : ''}${msg || 'נכון!'}`);
      G.tower++; world();
      act(`<div class="dog-btns"><button type="button" class="dog-go" id="dogNext">${G.ti + 1 < TASKS ? 'למשימה הבאה ←' : G.si + 1 < GM.stages.length ? 'סיום השלב ←' : 'לסיכום ←'}</button></div>`);
      q('#dogNext').onclick = () => { G.ti++; if (G.ti < TASKS) task(); else stageEnd(); };
      q('#dogNext').focus();
    }
    // יצירת תרגיל חדש לשלב (בלי חזרות)
    function gen(s) { if (WH) { for (let t = 0; t < 40; t++) { const P = DOP.makeW(WH, 0, s.wi); const k = JSON.stringify([P.a, P.b, P.c]); if (!G.used.has(k)) { G.used.add(k); return P; } } return DOP.makeW(WH, 0, s.wi); } for (let t = 0; t < 40; t++) { const P = DOP.make(skill, s.lv, s.fam); const k = JSON.stringify([P.a, P.b, P.c, P.n, P.d]); if (!G.used.has(k)) { G.used.add(k); return P; } } return DOP.make(skill, s.lv, s.fam); }
    function world() { q('.dog-world').innerHTML = WORLD[skill](G); }
    // ---------- מסכים ----------
    function intro() {
      tchClear();
      G.si = 0; G.ti = 0; map(); world(); play.innerHTML = ''; mood('wave');
      say(`<b>שלום! אני ${MS.name}.</b> ${GM.goal}`);
      act(`<div class="dog-how">${GM.stages.map((s, i) => `<div><b>${s.icon} שלב ${i + 1}</b><span>${s.name}</span></div>`).join('')}</div>
        <p class="dog-note">${GM.stages.length} שלבים, ${TASKS} משימות בכל שלב, בלי שעון. טעות? מקבלים רמז ומנסים שוב – ואפשר גם לפתור יחד.</p>
        <div class="dog-btns"><button type="button" class="dog-go" id="dogStart">▶ מתחילים!</button></div>`);
      q('#dogStart').onclick = () => startStage(0);
      tr(WH ? 'חיבור במאונך: משחק' : 'עשרוניים: משחק', `${GM.title} · ${WH ? 'כיתה ' + String(WH).replace('3b', '3').replace(/^(\d)$/, '$1') + ' · ' : ''}כניסה`);
    }
    function startStage(i) {
      G.si = i; G.ti = 0; map();
      const s = GM.stages[i];
      play.innerHTML = `<div class="dog-banner"><span>${s.icon}</span><b>שלב ${i + 1}: ${s.name}</b></div>`;
      say(WH ? WSAY[i] || '' : STAGE_SAY[skill][i] || ''); act('');
      setTimeout(task, U.still() ? 50 : 1300);
    }
    function stageEnd() {
      tchClear();
      const s = GM.stages[G.si], k = G.stageStars[G.si] || 0;
      confetti(40); mood('cheer'); map();
      play.innerHTML = `<div class="dog-banner end"><span>${s.icon}</span><b>סיימתם את שלב ${G.si + 1}!</b><em>${'⭐'.repeat(k)}${'☆'.repeat(TASKS - k)}</em></div>`;
      say(k === TASKS ? 'מושלם! כל המשימות בניסיון הראשון.' : k ? 'יופי! למדנו גם מהטעויות.' : 'סיימנו את השלב – וזה מה שחשוב. בשלב הבא נשתמש במה שלמדנו.');
      if (G.si + 1 < GM.stages.length) { act(`<div class="dog-btns"><button type="button" class="dog-go" id="dogNs">לשלב ${G.si + 2}: ${GM.stages[G.si + 1].name} ←</button><button type="button" class="secondary" id="dogRs">↺ לשחק שוב בשלב הזה</button></div>`); q('#dogNs').onclick = () => startStage(G.si + 1); q('#dogRs').onclick = () => { G.stars -= k; G.stageStars[G.si] = 0; startStage(G.si); }; }
      else final();
    }
    function final() {
      tchClear();
      G.si = GM.stages.length; map(); mood('cheer'); confetti(60);
      play.innerHTML = `<div class="dog-banner end big"><span>🏆</span><b>כל הכבוד! סיימתם את ${GM.title}</b><em>⭐ ${G.stars} מתוך ${GM.stages.length * TASKS}</em></div>`;
      say(G.stars >= GM.stages.length * TASKS - 2 ? 'אלופים! כמעט הכול בניסיון הראשון.' : `סיימתם את כל השלבים! ${G.fixed ? `${G.fixed} משימות פתרתם אחרי רמז – ככה לומדים.` : ''}`);
      act(`<div class="dog-btns"><button type="button" class="dog-go" id="dogAgain">↺ משחק חדש</button>${TOP && !WH ? '<button type="button" class="secondary" id="dogLes">📖 לשיעור</button>' : ''}<button type="button" class="secondary" id="dogBack">${backT}</button></div>`);
      q('#dogAgain').onclick = () => { G.stars = 0; G.fixed = 0; G.total = 0; G.stageStars = []; G.used.clear(); G.tower = 0; intro(); };
      if (q('#dogLes')) q('#dogLes').onclick = () => { if (typeof W.startLesson === 'function') { try { topicBack = SK.topic; } catch (e) { /* */ } W.startLesson(SK.topic); } };
      q('#dogBack').onclick = back;
      tr(WH ? 'חיבור במאונך: משחק' : 'עשרוניים: משחק', `${GM.title} · סיום · ⭐${G.stars}/${GM.stages.length * TASKS}`);
    }
    // מורה: הצגת הפתרון ודילוג בלי לפתור (לא נספר בכוכבים ולא בונה את המגדל)
    const isT = () => { try { return typeof teacherOn === 'function' && !!teacherOn(); } catch (e) { return false; } };
    const tchClear = () => { q('.dog-tch').innerHTML = ''; };
    function tchBar(P) {
      if (!isT()) return;
      q('.dog-tch').innerHTML = `<span class="dog-tch-l">👩‍🏫 למורה:</span><button type="button" class="secondary" id="dogTSol">👁️ הצגת הפתרון</button><button type="button" class="secondary" id="dogTSkip">⏭ דילוג למשימה הבאה</button><button type="button" class="secondary" id="dogTStage">⏭⏭ דילוג לשלב הבא</button>`;
      q('#dogTSol').onclick = () => {
        const ans = P.ans != null ? P.ans : P.x, steps = (P.way || []).map(w => w.say || (w.e && M(U.disp(w.e)))).filter(Boolean);
        say(`<b>הפתרון:</b> ${ans != null ? M(U.disp(ans)) : ''}${steps.length ? `<br>${steps.join('<br>')}` : ''}`);
      };
      q('#dogTSkip').onclick = () => { G.ti++; tchClear(); if (G.ti < TASKS) task(); else stageEnd(); };
      q('#dogTStage').onclick = () => { tchClear(); if (G.si + 1 < GM.stages.length) startStage(G.si + 1); else final(); };
    }
    function task() { map(); mood(''); const s = GM.stages[G.si], P = gen(s); dg.dopP = P; PLAY[skill](P, s, T); tchBar(P); } // dopP – לבדיקות האוטומטיות
    const T = { say, act, play, q, dg, win, mood, confetti, G, still: U.still, wait: U.wait };
    intro();
  };

  // ---------- עולמות (רקע לפי מיומנות; משתנה עם ההתקדמות) ----------
  const WORLD = {
    addV: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#cfe9ff"/><rect y="98" width="400" height="22" fill="#c7a26b"/>${Array.from({ length: Math.min(G.tower, 15) }, (_, i) => `<rect x="${340 - (i % 3) * 18}" y="${92 - Math.floor(i / 3) * 12}" width="16" height="10" fill="${['#ff8a3d', '#ffc21a', '#5ab8ec'][i % 3]}" stroke="#3b2a1a" stroke-width="1"/>`).join('')}<path d="M40 98 V20 H190 M40 20 L70 34" stroke="#ffb000" stroke-width="5" fill="none"/><line x1="170" y1="20" x2="170" y2="44" stroke="#555" stroke-width="2" class="dog-hook"/></svg>`,
    subV: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#3a3346"/><path d="M0 0 Q60 30 120 10 T260 18 T400 6 V0Z" fill="#2a2433"/><rect y="100" width="400" height="20" fill="#5b4b3a"/>${Array.from({ length: Math.min(G.tower, 15) }, (_, i) => `<polygon points="${30 + i * 24},96 ${36 + i * 24},84 ${42 + i * 24},96" fill="${['#7fe0ff', '#c58bff', '#7dffb0'][i % 3]}" stroke="#fff" stroke-width=".8"/>`).join('')}</svg>`,
    addH: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#ffe7b3"/><circle cx="340" cy="26" r="16" fill="#ffb347"/><path d="M0 90 Q100 70 200 88 T400 84 V120 H0Z" fill="#d8b45a"/><ellipse cx="370" cy="100" rx="26" ry="7" fill="#5ab8ec" opacity="${0.4 + Math.min(G.tower, 15) / 25}"/><path d="M60 88 V60 M50 66 Q60 50 72 66" stroke="#6b8e23" stroke-width="4" fill="none"/></svg>`,
    subH: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#d8f0ff"/><path d="M0 80 Q120 50 220 74 T400 64 V120 H0Z" fill="#9fd38a"/>${Array.from({ length: Math.min(G.tower, 15) }, (_, i) => `<circle cx="${20 + i * 25}" cy="16" r="5" fill="#fff" opacity=".8"/>`).join('')}</svg>`,
    mul: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#e6f7d9"/><rect y="96" width="400" height="24" fill="#a3773f"/>${Array.from({ length: Math.min(G.tower, 15) }, (_, i) => `<g transform="translate(${18 + i * 25},92)"><path d="M0 0 V-12" stroke="#2f8f55" stroke-width="2"/><circle cy="-14" r="4" fill="${['#ff5d8f', '#ffd84d', '#ff9a4d'][i % 3]}"/></g>`).join('')}</svg>`,
    conv: G => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" class="dog-bg"><rect width="400" height="120" fill="#e3f7f8"/><rect x="300" y="30" width="80" height="70" rx="8" fill="#7fd6dd" stroke="#0b3d42" stroke-width="2"/><circle cx="340" cy="65" r="14" fill="#fff" stroke="#0b3d42" stroke-width="2" class="dog-gear"/>${Array.from({ length: Math.min(G.tower, 15) }, (_, i) => `<rect x="${12 + i * 19}" y="100" width="15" height="10" rx="2" fill="#00838f" opacity=".7"/>`).join('')}</svg>`
  };
  const WSAY = ['מחברים מימין לשמאל: יחידות, עשרות, מאות… כשהסכום בעמודה הוא 10 או יותר – כותבים את האחדות ומעבירים 1.', 'עכשיו יש העברה! כתבו את האחדות של הסכום, והמנוף יעלה 1 לעמודה הבאה.', 'המספרים לא באותו אורך. <b>יחידות מתחת ליחידות</b> – יישרו קודם, ואז מחברים.', 'שלושה מחוברים – אותו כלל, עוד שורה בעמודה. ההעברה יכולה להיות גדולה מ-1.', 'סיפור! קודם מבינים מה מחברים, כותבים במאונך ומחברים.'];
  function wholeGM(key) {
    const g = GAMES.addV;
    return Object.assign({}, g, { goal: 'לבנות מגדל: כל תרגיל נכון = קומה חדשה. מיישרים ומחברים עמודה אחרי עמודה, וכשיש 10 או יותר – מעבירים הלאה.', stages: DOP.WSTAGES[key].map((st, i) => ST(st.name, st.icon, 1, 'whole', { wi: i })) });
  }
  const STAGE_SAY = {
    addV: ['מחברים מספרים עם אותו מספר ספרות אחרי הנקודה. זכרו: מימין לשמאל, ו-10 עוברים הלאה.', 'עכשיו למספרים יש <b>מספר שונה</b> של ספרות אחרי הנקודה. קודם מיישרים – ואז משלימים אפס.', 'מספר שלם? הנקודה שלו מסתתרת אחרי האחדות: 7 = 7.00.', 'שלושה מחוברים – אותו כלל, עוד שורה.', 'עד האלפיות! ההעברה יכולה לעבור כמה עמודות.'],
    subV: ['מחסרים מימין לשמאל. אין מספיק בעמודה? מכים בגביש משמאל – הוא נשבר ל-10.', 'בעמודה העליונה חסרה ספרה – משלימים 0 ואז פורטים.', 'מחסרים משלם: 14 = 14.00.', 'פריטה מעבר לאפסים: 0 לא יכול לתת – ממשיכים שמאלה, וכל 0 בדרך הופך ל-9.', 'המערה העמוקה: מספרים שלמים פחות אלפיות.'],
    addH: ['מפרקים את המספר השני כך שחלק ממנו ישלים לשלם.', 'שלמים עם שלמים, עשיריות עם עשיריות – ואם יש יותר מ-10 עשיריות, זה עוד שלם.', 'מאיות: מה משלים ל-1? למשל 0.65 + 0.35 = 1.', 'מספר כמו 2.9 או 4.98 קרוב לשלם – מחברים את השלם, ואז מורידים את מה שהוספנו.', 'שלושה מספרים – מחפשים זוג שמשלים לשלם.'],
    subH: ['נוסעים אחורה: קודם לתחנת השלם, ואז עוד.', 'מחסרים משלם: 3 − 0.4 → תחנה 2 ועוד 0.6.', 'הפעם נוסעים <b>קדימה</b>: מהמחסר עד המחוסר. כמה נסענו? זה ההפרש.', 'מורידים שלם שלם (קל!), ואז מחזירים את מה שהורדנו יותר מדי.', 'הקו המהיר: סופרים קדימה דרך תחנת השלם – גם עם מאיות.'],
    mul: ['כל ריבוע הוא שלם אחד, וכל משבצת – מאית. שותלים לרוחב ולגובה, והקציר הוא מה ששתול פעמיים.', 'עשרוני × מספר שלם: כמה שורות של עשיריות? מקבצים לשלמים.', 'כופלים בלי נקודות, ואז נקודון קופץ: כמה ספרות אחרי הנקודה בשני הגורמים – כמה קפיצות.', 'לפעמים צריך להוסיף אפסים משמאל כדי שיהיה לנקודה לאן לקפוץ.', 'אומדן: איזו תשובה סבירה? אחר כך מוודאים בחישוב.'],
    conv: ['מרחיבים: באיזה מספר לכפול כדי שהמכנה יהיה 10 או 100?', 'יש מכנים שמגיעים ל-1000 – למשל 8 × 125.', 'כשלא נוח להרחיב – המכונה מחלקת: מונה : מכנה, ספרה אחרי ספרה.', 'שימו לב לשאריות! כשהשארית חוזרת – הספרות חוזרות בלי סוף.', 'ממיינים: איזה שבר ייגמר ואיזה ימשיך במחזור?']
  };

  // ======================================================================
  // משחקי המאונך (חיבור/חיסור) – לוח עמודות + מקשים + סולם עזרה
  // ======================================================================
  function playV(P, s, T, op) {
    const nums = [P.a, P.b, P.c].filter(x => x != null), sym = op === '+' ? '+' : '−';
    let miss = 0, colMiss = 0, helped = false, est = false;
    const bo = P.whole ? { whole: true, misalign: P.misalign } : {};
    T.play.innerHTML = `${P.text ? `<p class="dog-word">${P.text}</p>` : ''}<div class="dog-q">${M(nums.join(` ${sym} `))}</div><div class="dog-boardw ${op === '+' ? 'crane' : 'mine'}${P.whole ? ' sq' : ''}"><div class="dog-hookv" aria-hidden="true"></div><div class="dog-board"></div></div>`;
    const askEst = () => { // אומדן לפני הפתרון (במשימה הראשונה בכל שלב)
      U.board(T.q('.dog-board'), nums, op, Object.assign({ mode: 'demo' }, bo)); // התרגיל כפי שנכתב – עוד לא מיושר
      const v = P.est.v, unit = P.whole ? Math.max(10, 10 ** (String(v).length - 2)) : 10, opts = DOP.shuf([v, DOP.str(DOP.add(DOP.parse(v), DOP.parse(String(unit)))), op === '+' ? DOP.str(DOP.parse(String(Math.max(1, Math.round(DOP.num(v) / 10))))) : DOP.str(DOP.add(DOP.parse(v), DOP.parse('5')))]).filter((x, i, a) => a.indexOf(x) === i);
      T.say(`לפני שמתחילים – <b>אומדן</b>: בערך כמה ${op === '+' ? 'הסכום' : 'ההפרש'}?`);
      T.act(`<div class="dog-opts">${opts.map(o => `<button type="button" class="dog-opt" data-o="${o}">בערך ${M(o)}</button>`).join('')}</div>`);
      T.q('.dog-opts').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === v) { est = true; b.classList.add('ok'); T.say(`נכון: ${M(`${U.disp(P.est.t)} = ${v}`)}. נזכור את זה לבדיקה בסוף.`); setTimeout(solve, U.still() ? 50 : 900); } else { b.classList.add('bad'); b.disabled = true; miss++; T.say(`מעגלים כל מספר לשלם הקרוב: ${M(U.disp(P.est.t))}.`); } };
    };
    const solve = () => {
      const hook = T.q('.dog-hookv');
      const B = U.board(T.q('.dog-board'), nums, op, Object.assign({ mode: 'solve' }, bo, {
        onPhase: ph => { colMiss = 0; T.say(ph === 'align' ? (P.whole ? 'המנוף הביא את המספרים – אבל <b>היחידות לא אחת מתחת לשנייה</b>. לחצו על השורה שצריך להזיז.' : op === '+' ? 'המנוף הביא את המספרים – אבל <b>הנקודות לא אחת מתחת לשנייה</b>. לחצו על השורה שצריך להזיז.' : 'הנקודות לא מיושרות! לחצו על השורה שצריך להזיז.') : ph === 'pad' ? 'יש משבצת ריקה – לחצו עליה כדי להשלים <b>0</b>.' : ph === 'calc' ? `מתחילים מימין: ה${B.names[B.state().k]}.` : ''); },
        onMove: (t, k) => { colMiss = 0; T.mood('hop'); if (hook) { hook.classList.remove('go'); void hook.offsetWidth; hook.classList.add('go'); }
          if (t === 'borrow') { T.mood('strike'); shards(T.q('.dog-board'), k); T.say('💥 פרטנו! עכשיו יש מספיק בעמודה.'); }
          else if (t === 'col' && B.state().phase === 'calc') { const c = B.state().carry[k]; T.say(c ? `✔ ו-1 עולה בווי המנוף ל${B.names[k - 1]}.` : `✔ עכשיו ה${B.names[B.state().k]}.`); } },
        onWrong: (w, d) => { miss++; colMiss++; T.mood('oops'); vibrate();
          if (colMiss >= 3 && w !== 'alignFirst' && w !== 'padFirst') { helped = true; T.say(`🤝 פותרים יחד: ${U.HINT(B, P.skill)}`); B.help(); colMiss = 0; return; }
          T.say(colMiss >= 2 ? `💡 ${U.HINT(B, P.skill)}` : U.WRONG(w, d, B, P.skill)); },
        onDone: () => T.win(!miss && !helped, `${M(`${nums.join(` ${sym} `)} = ${P.ans}`)}${est ? ` – קרוב לאומדן ${M(P.est.v)} ✔` : ''}`) }));
      T.act(`${U.pad10()}<div class="dog-btns"><button type="button" class="secondary" id="dogHint">💡 רמז</button><button type="button" class="secondary" id="dogTog">🤝 פותרים יחד צעד אחד</button></div>`);
      T.q('.dpad').onclick = e => { const b = e.target.closest('[data-d]'); if (b) B.enter(b.dataset.d); };
      T.q('#dogHint').onclick = () => { miss++; T.say(`💡 ${U.HINT(B, P.skill)}`); };
      T.q('#dogTog').onclick = () => { helped = true; B.help(); };
      T.dg.onkeydown = e => { if (/^\d$/.test(e.key)) B.enter(e.key); };
    };
    if (T.G.ti === 0) askEst(); else solve();
  }
  // ======================================================================
  // כלי המחשה למורות – חיבור במאונך במספרים שלמים (כיתות ב'–ה'): מקלידים מחוברים, מציגים צעד אחרי צעד על דף משבצות
  // ======================================================================
  root.lvToolOpen = function lvToolOpen(key) {
    try { state = null; } catch (e) { /* */ }
    try { lessonView = null; } catch (e) { /* */ }
    if (typeof W.stopSpeak === 'function') W.stopSpeak();
    if (typeof W.navPush === 'function') W.navPush('lvtool');
    window.scrollTo(0, 0);
    const app = document.getElementById('app'), E = U.esc || (x => x);
    app.innerHTML = `<div class="topbar"><span class="title">🏗️ חיבור וחיסור במאונך – כלי המחשה</span><button class="ghost navhome" id="lvBack">${typeof W.ic === 'function' ? W.ic('back') : '→'} חזרה</button></div>
      <div class="lvt" id="lvt">
        <div class="lvt-op" role="radiogroup" aria-label="פעולה"><label><input type="radio" name="lvop" value="+" checked> ➕ חיבור (מנוף הספרות)</label><label><input type="radio" name="lvop" value="-"> ➖ חיסור (מכרה הפריטה)</label></div>
        <div class="lvt-in"><label id="lvLA">מחובר ראשון <input id="lvA" inputmode="numeric" maxlength="8" autocomplete="off" value=""></label><span class="lvt-pl" id="lvS1">+</span><label id="lvLB">מחובר שני <input id="lvB" inputmode="numeric" maxlength="8" autocomplete="off"></label><span class="lvt-pl" id="lvS2">+</span><label id="lvLC">שלישי (לא חובה) <input id="lvC" inputmode="numeric" maxlength="8" autocomplete="off"></label>
          <button type="button" class="dog-go" id="lvShow">הצגה</button><button type="button" class="secondary" id="lvRnd">🎲 תרגיל לדוגמה</button></div>
        <label class="lvt-mis"><input type="checkbox" id="lvMis" checked> המספר הקצר כתוב בצד הלא נכון (מיישרים בהדגמה)</label>
        <div class="lvt-err" id="lvErr" role="alert"></div>
        <div class="lvt-ctl" hidden><button type="button" class="secondary" id="lvPrev">→ הקודם</button><button type="button" class="dog-go" id="lvNext">הבא ←</button><button type="button" class="secondary" id="lvAll">הצגת הכול</button><button type="button" class="secondary" id="lvRst">↺ מההתחלה</button><button type="button" class="secondary" id="lvSolve">✏️ הכיתה פותרת</button><span class="lvt-z"><button type="button" class="secondary" id="lvZm" aria-label="הקטנה">−</button><button type="button" class="secondary" id="lvZp" aria-label="הגדלה">+</button></span></div>
        <div class="lvt-say" id="lvSay" aria-live="polite"></div>
        <div class="dog-boardw sq"><div class="lvt-b" id="lvB1"></div></div>
        <div class="lvt-pad" id="lvPad"></div>
      </div>`;
    const $ = id => document.getElementById(id), spec = DOP.WSTAGES[key] || DOP.WSTAGES[3];
    let nums = [], B = null, A = [], idx = 0, z = 1, busy = false, mode = 'demo', op = '+';
    const syncOp = () => { op = document.querySelector('input[name=lvop]:checked').value; $('lvLA').firstChild.textContent = op === '+' ? 'מחובר ראשון ' : 'מחוסר (למעלה) '; $('lvLB').firstChild.textContent = op === '+' ? 'מחובר שני ' : 'מחסר (למטה) '; $('lvS1').textContent = op === '+' ? '+' : '−'; $('lvS2').hidden = $('lvLC').hidden = op === '-'; };
    document.querySelectorAll('input[name=lvop]').forEach(r => { r.onchange = () => { syncOp(); nums = []; $('lvt').querySelector('.lvt-ctl').hidden = true; $('lvB1').innerHTML = ''; $('lvPad').innerHTML = ''; say(''); err(''); }; });
    $('lvBack').onclick = () => { if (typeof W.home === 'function') W.home(); };
    const say = h => { $('lvSay').innerHTML = h; };
    const err = h => { $('lvErr').textContent = h; };
    const bo = () => ({ whole: true, misalign: $('lvMis').checked && nums.some(x => x.length !== nums[0].length) });
    function build(n, still) { // n צעדים כבר בוצעו
      mode = 'demo'; $('lvPad').innerHTML = '';
      B = U.board($('lvB1'), nums, op, Object.assign({ mode: 'demo' }, bo()));
      A = B.script();
      return (async () => { for (let i = 0; i < n; i++) await B.apply(A[i], false); idx = n; ctl(); void still; })();
    }
    function ctl() { $('lvPrev').disabled = idx <= 0 || mode !== 'demo'; $('lvNext').disabled = idx >= A.length || mode !== 'demo'; $('lvAll').disabled = idx >= A.length || mode !== 'demo'; }
    const sym = () => (op === '+' ? '+' : '−');
    const sayAt = i => say(i <= 0 ? `${op === '+' ? 'נחבר' : 'נחסר'}: ${M(nums.join(` ${sym()} `))}. ${bo().misalign ? 'קודם מיישרים – ' : ''}מתחילים מעמודת האחדות ומתקדמים שמאלה.${op === '-' ? ' כשהספרה שלמעלה קטנה – פורטים.' : ''}` : A[i - 1].say);
    async function show() {
      const v = ['lvA', 'lvB', 'lvC'].map(i => $(i).value.replace(/[^\d]/g, '')).filter(x => x !== '');
      if (op === '-') v.length = Math.min(v.length, 2);
      if (v.length < 2) { err('כתבו לפחות שני מספרים.'); return; }
      if (op === '-' && Number(v[0]) < Number(v[1])) { err('במאונך מחסרים את הקטן מהגדול – המחוסר (למעלה) צריך להיות גדול מהמחסר.'); return; }
      if (v.some(x => x.length > 7) || (op === '+' && v.reduce((a, x) => a + Number(x), 0) > 99999999)) { err('המספרים גדולים מדי – עד 7 ספרות.'); return; }
      err(''); nums = v.map(x => String(Number(x)));
      $('lvt').querySelector('.lvt-ctl').hidden = false; await build(0); sayAt(0);
    }
    $('lvShow').onclick = show;
    ['lvA', 'lvB', 'lvC'].forEach(i => { $(i).onkeydown = e => { if (e.key === 'Enter') show(); }; });
    $('lvRnd').onclick = () => { const P = op === '-' ? DOP.subW(key) : DOP.makeW(key, 0, DOP.R(0, spec.length - 2)); $('lvA').value = P.a; $('lvB').value = P.b; $('lvC').value = P.c || ''; show(); };
    $('lvMis').onchange = () => { if (nums.length) { build(0).then(() => sayAt(0)); } };
    $('lvNext').onclick = async () => { if (busy || idx >= A.length) return; busy = true; await B.apply(A[idx], true); idx++; sayAt(idx); busy = false; ctl(); };
    $('lvPrev').onclick = async () => { if (busy || idx <= 0) return; busy = true; await build(idx - 1); sayAt(idx); busy = false; };
    $('lvAll').onclick = async () => { if (busy) return; busy = true; await build(A.length); sayAt(idx); busy = false; };
    $('lvRst').onclick = async () => { if (busy) return; busy = true; await build(0); sayAt(0); busy = false; };
    const zoom = d => { z = Math.max(0.8, Math.min(2.2, Math.round((z + d) * 10) / 10)); $('lvB1').style.zoom = z; };
    $('lvZp').onclick = () => zoom(0.2); $('lvZm').onclick = () => zoom(-0.2);
    $('lvSolve').onclick = () => {
      mode = 'solve'; ctl(); let miss = 0;
      B = U.board($('lvB1'), nums, op, Object.assign({ mode: 'solve',
        onPhase: ph => say(ph === 'align' ? 'המספרים לא ישרים. לחצו על השורה שצריך להזיז – יחידות מתחת ליחידות.' : `מתחילים מימין: ה${B.names[B.state().k]}.`),
        onMove: (t, k) => { if (t === 'col' && B.state().phase === 'calc') say(`✔ עכשיו ה${B.names[B.state().k]}.`); void k; },
        onWrong: (w, d) => { miss++; say(U.WRONG(w, d, B, op === '+' ? 'addV' : 'subV')); },
        onDone: () => say(`🎉 ${M(`${nums.join(` ${sym()} `)} = ${DOP.str(nums.map(DOP.parse).reduce(op === '+' ? DOP.add : DOP.sub))}`)}${miss ? '' : ' – בלי טעות!'}`) }, bo()));
      $('lvPad').innerHTML = `${U.pad10()}<div class="dog-btns"><button type="button" class="secondary" id="lvHint">💡 רמז</button><button type="button" class="secondary" id="lvHelp">🤝 צעד אחד יחד</button></div>`;
      $('lvPad').querySelector('.dpad').onclick = e => { const b = e.target.closest('[data-d]'); if (b) B.enter(b.dataset.d); };
      $('lvHint').onclick = () => say(`💡 ${U.HINT(B, op === '+' ? 'addV' : 'subV')}`); $('lvHelp').onclick = () => B.help();
    };
    document.getElementById('lvt').onkeydown = e => { if (mode === 'solve' && /^\d$/.test(e.key) && !/INPUT/.test(e.target.tagName)) B.enter(e.key); };
    syncOp();
    tr('חיבור במאונך: כלי המחשה', 'כניסה');
  };
  // רסיסים: הגביש שמשמאל נשבר ל-10 ועובר ימינה
  function shards(boardEl, k) {
    if (U.still()) return;
    const cs = boardEl.querySelectorAll('.dcb-row.r0 .c'), c = cs[k]; if (!c) return;
    for (let i = 0; i < 10; i++) { const s = document.createElement('i'); s.className = 'dog-shard'; s.style.cssText = `--dx:${-30 - Math.random() * 20}px;--dy:${-20 + Math.random() * 40}px;animation-delay:${i * 25}ms`; c.appendChild(s); setTimeout(() => s.remove(), 900); }
  }
  const vibrate = () => { try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { /* */ } };

  // ======================================================================
  // משחקי המאוזן – בוחרים פירוק, הדמות קופצת/נוסעת, מרכיבים תשובה
  // ======================================================================
  function playH(P, s, T, skill) {
    const sym = skill === 'addH' ? '+' : '−', nums = [P.a, P.b, P.c].filter(x => x != null);
    const isUp = P.strat === 'countup';
    // אפשרויות פירוק: הנכונה (לפי הדרך) ושתי מסיחות שלא מגיעות לשלם / לא שומרות על הערך
    const opts = splitOptions(P, skill);
    let miss = 0, helped = false;
    const vals = (skill === 'addH' ? [DOP.num(P.a), DOP.num(P.ans)] : [DOP.num(P.a), DOP.num(P.ans), DOP.num(P.b)]).concat(P.c ? [DOP.num(P.c)] : []);
    const R0 = U.rangeFor(vals.concat(P.way.filter(w => w.e).flatMap(w => w.e.split(' ').filter(x => /^[\d.]+$/.test(x)).map(Number).filter(x => x >= Math.min(...vals) - 1 && x <= Math.max(...vals) + 1))), 0.1);
    T.play.innerHTML = `<div class="dog-q">${M(`${nums.join(` ${sym} `)} = ?`)}</div><div class="dog-line ${skill}"></div><div class="dog-strat"></div>`;
    const L = U.line(T.q('.dog-line'), { lo: R0.lo, hi: R0.hi, tick: R0.hi - R0.lo > 5 ? 0.5 : 0.1, h: 150 });
    const start = isUp ? P.b : P.a;
    L.set(DOP.num(start), start, 'ch');
    T.say(INTRO_H(P, skill));
    T.act(`<div class="dog-opts col">${opts.map((o, i) => `<button type="button" class="dog-opt wide" data-i="${i}">${o.html}</button>`).join('')}</div>
      <div class="dog-btns"><button type="button" class="secondary" id="dogHint">💡 רמז</button></div>`);
    T.q('#dogHint').onclick = () => { miss++; T.say(`💡 ${P.way[0].say || 'חפשו כמה חסר עד השלם הקרוב.'}`); };
    T.q('.dog-opts').onclick = async e => {
      const b = e.target.closest('[data-i]'); if (!b) return; const o = opts[Number(b.dataset.i)];
      if (!o.ok) { miss++; b.classList.add('bad'); b.disabled = true; T.mood('oops'); T.say(o.why); if (miss >= 3) { helped = true; T.say(`🤝 הדרך החכמה: ${opts.find(x => x.ok).html}`); } return; }
      b.classList.add('ok'); T.q('.dog-opts').querySelectorAll('button').forEach(x => { x.disabled = true; });
      T.say(`יופי! ${o.say || ''}`);
      await runJumps(P, L, T, skill);
      askAns();
    };
    function askAns() {
      T.say(`ולאן הגענו? כתבו את התשובה של ${M(`${nums.join(` ${sym} `)}`)}.`);
      T.act(`<div class="dog-ans"><input class="ans" id="dogIn" inputmode="decimal" autocomplete="off" aria-label="תשובה"><button type="button" class="dog-go" id="dogCk">בדיקה ✓</button></div>${decPad()}`);
      const inp = T.q('#dogIn'); inp.focus();
      wirePad(T, inp);
      let tries = 0;
      const ck = () => { const v = (inp.value || '').trim().replace(/,/g, '.'); if (!v) return; let ok = false; try { ok = DOP.str(DOP.parse(v)) === P.ans; } catch (e) { ok = false; }
        if (ok) { L.set(DOP.num(isUp ? P.a : P.ans), isUp ? `ההפרש ${P.ans}` : P.ans, 'ok'); T.win(!miss && !helped && !tries, `${M(`${nums.join(` ${sym} `)} = ${P.ans}`)}. ${P.est ? `אומדן ${M(`${U.disp(P.est.t)} = ${P.est.v}`)} ✔` : ''}`); return; }
        tries++; T.mood('oops'); const m = (P.mist || []).find(x => { try { return x.v === DOP.str(DOP.parse(v)); } catch (er) { return false; } });
        T.say(tries >= 2 ? `🤝 נסתכל על הקפיצות: ${P.way.filter(w => w.e).map(w => U.ME(w.e)).join(' → ')} = ${M(P.ans)}. כתבו אותה.` : m ? `🤔 ${m.why}` : `🤔 לא בדיוק. בדקו מול האומדן ${M(P.est.v)} ומול הקפיצות על הישר.`);
        if (tries >= 2) helped = true; };
      T.q('#dogCk').onclick = ck; inp.onkeydown = e => { if (e.key === 'Enter') ck(); };
    }
  }
  function INTRO_H(P, skill) {
    if (skill === 'addH') return P.strat === 'comp' ? 'אחד המספרים קרוב מאוד לשלם. איך כדאי לחשב?' : P.strat === 'pair' ? 'שלושה מספרים! איזה סדר הכי נוח?' : P.strat === 'split' ? 'איך מפרקים את התרגיל?' : `כמה חסר ל-${M(P.a)} עד השלם? איך כדאי לפרק את ${M(P.b)}?`;
    return P.strat === 'countup' ? `הפעם נוסעים <b>קדימה</b> מ-${M(P.b)} עד ${M(P.a)}. איך נוסעים?` : P.strat === 'comp' ? `${M(P.b)} קרוב לשלם. איך כדאי לחשב?` : P.strat === 'split' ? 'איך מפרקים?' : `כמה צריך לנסוע אחורה מ-${M(P.a)} עד תחנת השלם?`;
  }
  // אפשרויות פירוק לבחירה, לפי הדרך של התרגיל
  function splitOptions(P, skill) {
    const out = [], w = P.way.filter(x => x.e), e0 = w[0] ? w[0].e : '';
    const show = e => U.ME(e);
    if (P.strat === 'whole' || P.strat === 'back') {
      out.push({ ok: true, html: show(e0), say: P.way[0].say });
      // מסיחים: פירוק שלא מגיע לשלם, ופירוק ששומר את הערך אבל לא עוזר
      const parts = e0.split(' '), b = P.b, x = parts[2], y = parts[4];
      if (x && y) {
        const wrong1 = skill === 'addH' ? DOP.S(x, '0.1', '+') : DOP.S(x, '0.1', '+');
        const rest1 = DOP.cmp(DOP.parse(b), DOP.parse(wrong1)) > 0 ? DOP.S(b, wrong1, '-') : null;
        if (rest1 && rest1 !== '0') out.push({ ok: false, html: show(`${parts[0]} ${parts[1]} ${wrong1} ${parts[3]} ${rest1}`), why: `${M(`${parts[0]} ${parts[1] === '+' ? '+' : '−'} ${wrong1}`)} לא יוצא שלם – בדקו כמה בדיוק חסר עד השלם.` });
        out.push({ ok: false, html: show(`${parts[0]} ${parts[1]} ${b} ${parts[1]} ${b}`), why: `כך ${skill === 'addH' ? 'מחברים' : 'מורידים'} את ${M(b)} <b>פעמיים</b>. הפירוק צריך לשמור על הערך: החלקים יחד = ${M(b)}.` });
      }
    } else if (P.strat === 'split') {
      out.push({ ok: true, html: show(e0), say: 'שלמים לחוד ושברים לחוד.' });
      const ip = s => DOP.intPart(s), fp = s => DOP.fracPart(s), sg = skill === 'addH' ? '+' : '-';
      out.push({ ok: false, html: show(`${ip(P.a)} ${sg} ${fp(P.b)} + ${fp(P.a)} ${sg} ${ip(P.b)}`), why: 'מחברים/מחסרים שלמים עם שלמים, ועשיריות עם עשיריות – לא לערבב.' });
      if (skill === 'subH') out.push({ ok: false, html: show(`${ip(P.a)} - ${ip(P.b)} + ${fp(P.b)} - ${fp(P.a)}`), why: 'בחלק העשרוני – מהמחוסר מורידים את המחסר, לא להפך.' });
      else out.push({ ok: false, html: show(`${P.a} + ${ip(P.b)}`), why: `שכחתם את החלק העשרוני של ${M(P.b)}.` });
    } else if (P.strat === 'comp') {
      out.push({ ok: true, html: show(e0), say: P.way[0].say });
      const p = e0.split(' ');
      out.push({ ok: false, html: show(`${p[0]} ${p[1]} ${p[2]} ${p[3] === '-' ? '+' : '-'} ${p[4]}`), why: skill === 'addH' ? 'הוספנו יותר מדי – לכן <b>מורידים</b> בחזרה, לא מוסיפים.' : 'הורדנו יותר מדי – לכן <b>מחזירים</b> (מוסיפים), לא מורידים עוד.' });
      out.push({ ok: false, html: show(`${p[0]} ${p[1]} ${p[2]}`), why: 'עיגלנו – ושכחנו לתקן. צריך להחזיר את ההפרש.' });
    } else if (P.strat === 'countup') {
      out.push({ ok: true, html: `${show(w[0].e)} = ${M(w[0].v)}, ואז ${show(w[1].e)} = ${M(w[1].v)}`, say: 'סופרים קדימה דרך השלם.' });
      out.push({ ok: false, html: `${show(`${P.a} + ${P.b}`)}`, why: 'מחברים את שני המספרים? מחפשים את המרחק <b>ביניהם</b>.' });
      const W0 = w[0] && w[0].v; if (W0) out.push({ ok: false, html: `${show(`${P.b} + 1`)}, ואז ${show(`${DOP.S(P.b, '1', '+')} + ${DOP.S(P.a, DOP.S(P.b, '1', '+'), '-').replace(/^-.*/, '1')}`)}`, why: `קפיצה של 1 עוברת את תחנת השלם ${M(W0)}. קופצים קודם בדיוק עד התחנה.` });
    } else if (P.strat === 'pair') {
      out.push({ ok: true, html: show(e0), say: P.way[0].say });
      out.push({ ok: false, html: show(`${P.a} + ${P.b} + ${P.c}`), why: 'אפשר – אבל יש סדר קל יותר. חפשו שניים שיחד שלם.' });
      out.push({ ok: false, html: show(`${P.b} + ${P.c} + ${P.a}`), why: `${M(`${P.b} + ${P.c}`)} לא יוצא שלם. מי משלים את מי?` });
    }
    return DOP.shuf(out.filter(o => o.html));
  }
  // הקפיצות על הישר לפי שלבי הדרך
  async function runJumps(P, L, T, skill) {
    const w = P.way.filter(x => x.e); let at = DOP.num(P.strat === 'countup' ? P.b : P.a);
    const fm = v => DOP.str(DOP.parse(String(Math.round(v * 1000) / 1000)));
    T.mood('hop');
    if (P.strat === 'countup') {
      for (const s of w.slice(0, 2)) { const to = DOP.num(s.v), d = fm(to - at); await L.jump(at, to, '+' + d, 'j' + (w.indexOf(s) + 1)); at = to; L.set(at, s.v, 'ch'); }
      return;
    }
    if (P.strat === 'comp') { // מעגלים: קפיצה גדולה ואז תיקון
      const p = w[0].e.split(' '), big = DOP.num(p[0]), other = DOP.num(p[2]), corr = DOP.num(p[4]);
      const mid = skill === 'addH' ? big + other : DOP.num(P.a) - big;
      if (skill === 'addH') { L.set(other, p[2], 'ch'); await L.jump(other, mid, '+' + p[0], 'j1'); await L.jump(mid, mid - corr, '−' + p[4], 'j3', true); L.set(mid - corr, fm(mid - corr), 'ch'); }
      else { await L.jump(at, DOP.num(P.a) - other, '−' + p[2], 'j1', true); await L.jump(DOP.num(P.a) - other, DOP.num(P.a) - other + corr, '+' + p[4], 'j3'); L.set(DOP.num(P.ans), P.ans, 'ch'); }
      return;
    }
    if (P.fam === 'wholeMinus' && skill === 'subH') { // 3 − 0.4: קודם קופצים אחורה 1 (לתחנה שלפני), ואז מחזירים את מה שהורדנו יותר מדי
      const A0 = DOP.num(P.a), b0 = DOP.num(P.b), back = fm(1 - b0), mid = A0 - 1, end = mid + (1 - b0);
      L.set(A0, P.a, 'ch'); await L.jump(A0, mid, '−1', 'j1', true); L.set(mid, fm(mid), 'ch');
      await L.jump(mid, end, '+' + back, 'j2'); L.set(DOP.num(P.ans), P.ans, 'ch'); return;
    }
    const e0 = w[0].e.split(' '); // a ± x ± y
    if (P.strat === 'split') { const sg = skill === 'addH' ? 1 : -1, wi = DOP.num(e0[2]), fr = sg * DOP.num(e0[6] || '0'); const t1 = at + sg * wi; await L.jump(at, t1, (sg > 0 ? '+' : '−') + e0[2], 'j1', sg < 0); L.set(t1, fm(t1), 'ch'); const t2 = t1 + fr; await L.jump(t1, t2, (sg > 0 ? '+' : '−') + e0[6], 'j2', sg < 0); L.set(t2, fm(t2), 'ch'); return; }
    if (P.strat === 'pair') { const s1 = DOP.num(e0[0]) + DOP.num(e0[2]); L.set(DOP.num(e0[0]), e0[0], 'ch'); await L.jump(DOP.num(e0[0]), s1, '+' + e0[2], 'j1'); await L.jump(s1, s1 + DOP.num(e0[4]), '+' + e0[4], 'j2'); L.set(DOP.num(P.ans), P.ans, 'ch'); return; }
    // whole/back: שתי קפיצות דרך השלם
    const sg = e0[1] === '+' ? 1 : -1;
    for (const k of [2, 4]) { if (!e0[k]) continue; const d = DOP.num(e0[k]), to = at + sg * d; await L.jump(at, to, (sg > 0 ? '+' : '−') + e0[k], k === 2 ? 'j1' : 'j2', sg < 0); at = to; L.set(at, fm(at), 'ch'); }
  }
  const decPad = () => `<div class="dpad dec" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0, '⌫'].map(d => `<button type="button" data-d="${d}">${d}</button>`).join('')}</div>`;
  function wirePad(T, inp) { T.q('.dpad.dec').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = b.dataset.d; if (d === '⌫') inp.value = inp.value.slice(0, -1); else inp.value += d; inp.focus(); }; }

  // ======================================================================
  // כפל – חוות הנקודה
  // ======================================================================
  function playMul(P, s, T) {
    let miss = 0, helped = false;
    const mode = s.mode;
    T.play.innerHTML = `<div class="dog-q">${M(`${P.a} × ${P.b} = ?`)}</div><div class="dog-farm"></div><div class="dog-pt"></div>`;
    const farm = T.q('.dog-farm');
    const choose = (opts, ok, onOk, whyOf) => {
      T.act(`<div class="dog-opts">${opts.map(o => `<button type="button" class="dog-opt" data-o="${o}">${M(o)}</button>`).join('')}</div>`);
      T.q('.dog-opts').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === ok) { b.classList.add('ok'); onOk(); } else { miss++; b.classList.add('bad'); b.disabled = true; T.mood('oops'); T.say(whyOf(b.dataset.o)); } };
    };
    const mistOpts = () => DOP.shuf([P.ans].concat(P.mist.slice(0, 3).map(m => m.v)));
    const whyM = v => { const m = P.mist.find(x => x.v === v); return `🤔 ${m ? m.why : 'בדקו מול האומדן.'}`; };
    if (mode === 'area' && P.area) {
      const A = U.area(farm, P.a, P.b);
      T.say(`השדה הוא ריבוע של שלם אחד (100 משבצות). נשתול ${M(P.a)} לרוחב ו-${M(P.b)} לגובה. לחצו "שותלים".`);
      T.act('<div class="dog-btns"><button type="button" class="dog-go" id="dogPl">🌱 שותלים!</button></div>');
      T.q('#dogPl').onclick = async () => {
        T.q('#dogPl').disabled = true; T.mood('hop'); await A.cols(); await A.rows(); await A.both();
        T.say('כמה משבצות שתולות <b>פעמיים</b> (בירוק)? כתבו מספר.');
        T.act(`<div class="dog-ans"><input class="ans" id="dogIn" inputmode="numeric" aria-label="מספר משבצות"><button type="button" class="dog-go" id="dogCk">בדיקה ✓</button></div>`);
        const inp = T.q('#dogIn'); inp.focus(); let t = 0;
        const ck = () => { if (Number(inp.value) === A.cells) { A.count(); T.say(`${A.cells} משבצות = ${A.cells} <b>מאיות</b>. אז ${M(`${P.a} × ${P.b}`)} = ?`); choose(mistOpts(), P.ans, () => T.win(!miss && !helped, `${M(`${P.a} × ${P.b} = ${P.ans}`)} – עשיריות × עשיריות = מאיות.`), whyM); }
          else { t++; miss++; T.say(t >= 2 ? `🤝 ${M(`${Math.round(DOP.num(P.a) * 10)} × ${Math.round(DOP.num(P.b) * 10)}`)} = ${A.cells}. כתבו ${A.cells}.` : 'ספרו את המשבצות הירוקות: כמה עמודות × כמה שורות?'); } };
        T.q('#dogCk').onclick = ck; inp.onkeydown = e => { if (e.key === 'Enter') ck(); };
      };
      return;
    }
    if (mode === 'strips') {
      const whole = Number.isInteger(DOP.num(P.b)) ? P.b : P.a, dec = whole === P.b ? P.a : P.b, n = Number(whole);
      if (DOP.dp(dec) === 1 && n <= 9) U.strips(farm, dec, n);
      T.say(`${n} שורות, ובכל אחת ${M(dec)}. כמה ביחד?`);
      T.act(`<div class="dog-ans"><input class="ans" id="dogIn" inputmode="decimal" aria-label="תשובה"><button type="button" class="dog-go" id="dogCk">בדיקה ✓</button></div>${decPad()}`);
      const inp = T.q('#dogIn'); wirePad(T, inp); let t = 0;
      const ck = () => { const v = inp.value.trim(); let ok = false; try { ok = DOP.str(DOP.parse(v)) === P.ans; } catch (e) { ok = false; }
        if (ok) { T.win(!miss && !t, `${M(`${dec} × ${n} = ${P.ans}`)}: ${M(`${P.int.a} × ${P.int.b} = ${P.int.prod}`)} ${DOP.dp(dec) === 1 ? 'עשיריות' : 'מאיות'} = ${M(P.ans)}.`); return; }
        t++; miss++; const m = P.mist.find(x => { try { return x.v === DOP.str(DOP.parse(v)); } catch (er) { return false; } });
        T.say(t >= 2 ? `🤝 ${M(`${P.int.a} × ${P.int.b} = ${P.int.prod}`)} ${DOP.dp(dec) === 1 ? 'עשיריות' : 'מאיות'} → ${M(P.ans)}.` : m ? `🤔 ${m.why}` : `🤔 ספרו: כמה ${DOP.dp(dec) === 1 ? 'עשיריות' : 'מאיות'} יש בכל השורות?`); };
      T.q('#dogCk').onclick = ck; inp.onkeydown = e => { if (e.key === 'Enter') ck(); };
      return;
    }
    if (mode === 'point') {
      T.say(`שלב 1: כופלים בלי נקודות – ${M(`${P.int.a} × ${P.int.b}`)} = ?`);
      T.act(`<div class="dog-ans"><input class="ans" id="dogIn" inputmode="numeric" aria-label="מכפלה בלי נקודה"><button type="button" class="dog-go" id="dogCk">בדיקה ✓</button></div>`);
      const inp = T.q('#dogIn'); inp.focus(); let t = 0;
      const ck = () => { if (inp.value.trim() === P.int.prod) { stepPoint(); return; } t++; miss++; T.say(t >= 2 ? `🤝 ${M(`${P.int.a} × ${P.int.b} = ${P.int.prod}`)}.` : 'כופלים כמו במספרים שלמים – בלי לחשוב על הנקודה.'); if (t >= 2) { inp.value = P.int.prod; helped = true; } };
      T.q('#dogCk').onclick = ck; inp.onkeydown = e => { if (e.key === 'Enter') ck(); };
      function stepPoint() {
        T.say(`${M(P.int.prod)} ✔. עכשיו – כמה ספרות אחרי הנקודה ב-${M(P.a)} וב-${M(P.b)} יחד? כל כך קפיצות יקפוץ נקודון מסוף המספר. <b>לחצו איפה הנקודה נוחתת.</b>`);
        T.act(''); let w = 0;
        const pt = U.point(T.q('.dog-pt'), P, { onPick: ok => { if (ok) { pt.show(); T.mood('hop'); setTimeout(() => T.win(!miss && !helped && !w, `${M(`${P.a} × ${P.b} = ${P.ans}`)}${P.int.raw !== P.ans ? ` (${M(`${P.int.raw} = ${P.ans}`)})` : ''} – ${DOP.dp(P.a)} + ${DOP.dp(P.b)} = ${P.int.places} ספרות אחרי הנקודה.`), U.still() ? 50 : 900); }
          else { w++; T.mood('oops'); T.say(w >= 2 ? `🤝 ${DOP.dp(P.a)} + ${DOP.dp(P.b)} = ${P.int.places}: ${P.int.places} קפיצות מימין${P.int.raw.startsWith('0.0') ? ' – ומוסיפים אפסים משמאל' : ''}.` : `סופרים: ${M(P.a)} – ${DOP.dp(P.a)}, ${M(P.b)} – ${DOP.dp(P.b)}. מתחילים מסוף המספר (מימין).`); if (w >= 2) { helped = true; pt.show(); setTimeout(() => T.win(false, `${M(`${P.a} × ${P.b} = ${P.ans}`)}`), U.still() ? 50 : 1200); } } } });
      }
      return;
    }
    // est – אומדן ואז בחירה
    T.say(`לפני שמחשבים: ${M(`${P.a} × ${P.b}`)} ≈ ?`);
    const ev = P.est.v, eo = DOP.shuf([ev, DOP.str(DOP.mul(DOP.parse(ev), DOP.parse('10'))), DOP.str(DOP.mul(DOP.parse(ev), DOP.parse('0.1')))]);
    choose(eo, ev, () => { T.say(`נכון: ${M(`${U.disp(P.est.t)} = ${ev}`)}. עכשיו בחרו את התשובה המדויקת – רק אחת קרובה לאומדן.`); choose(mistOpts(), P.ans, () => T.win(!miss && !helped, `${M(`${P.a} × ${P.b} = ${P.ans}`)} – קרוב ל-${M(ev)} ✔`), whyM); }, () => `מעגלים כל גורם: ${M(U.disp(P.est.t))}.`);
  }

  // ======================================================================
  // המרה – מכונת ההמרה
  // ======================================================================
  function playConv(P, s, T) {
    let miss = 0, helped = false;
    const mode = s.mode, e = DOP.expTo(P.d);
    T.play.innerHTML = `<div class="dog-q">${F(P.n, P.d)} → ?</div><div class="dog-mach"><div class="dog-vis"></div></div>`;
    const vis = T.q('.dog-vis');
    const typeAns = (want, msg, onOk) => {
      T.act(`<div class="dog-ans"><input class="ans" id="dogIn" inputmode="decimal" aria-label="תשובה"><button type="button" class="dog-go" id="dogCk">בדיקה ✓</button></div>${decPad()}`);
      const inp = T.q('#dogIn'); wirePad(T, inp); let t = 0;
      const ck = () => { const v = inp.value.trim().replace(/,/g, '.'); let ok = false; try { ok = DOP.str(DOP.parse(v)) === want; } catch (er) { ok = false; }
        if (ok) { onOk(); return; } t++; miss++; T.mood('oops'); const m = (P.mist || []).find(x => { try { return x.v === DOP.str(DOP.parse(v)); } catch (er) { return false; } });
        T.say(t >= 2 ? `🤝 ${msg}` : m ? `🤔 ${m.why}` : '🤔 כמה ספרות אחרי הנקודה? 10 → אחת, 100 → שתיים, 1000 → שלוש.'); if (t >= 2) helped = true; };
      T.q('#dogCk').onclick = ck; inp.onkeydown = ev => { if (ev.key === 'Enter') ck(); };
    };
    if (mode === 'exp' && e) {
      const S = U.strip(vis, P.n, P.d);
      T.say(`השבר ${F(P.n, P.d)}. <b>באיזה מספר נכפול</b> את המכנה כדי לקבל 10, 100 או 1000?`);
      const opts = DOP.shuf([e.k, ...[2, 4, 5, 10, 20, 25, 50, 125].filter(k => k !== e.k && ![10, 100, 1000].includes(P.d * k)).slice(0, 3)]);
      T.act(`<div class="dog-opts">${opts.map(k => `<button type="button" class="dog-opt" data-k="${k}">× ${k}</button>`).join('')}</div>`);
      T.q('.dog-opts').onclick = async ev => {
        const b = ev.target.closest('[data-k]'); if (!b) return; const k = Number(b.dataset.k);
        if (k !== e.k) { miss++; b.classList.add('bad'); b.disabled = true; T.mood('oops'); T.say(`${M(`${P.d} × ${k} = ${P.d * k}`)} – זה לא 10, 100 או 1000. נסו שוב.`); return; }
        b.classList.add('ok'); T.mood('hop'); T.say(`${M(`${P.d} × ${e.k} = ${e.t}`)} ✔. המכונה מחלקת כל חלק ל-${e.k}… ומרחיבה גם את המונה.`);
        if (e.t === 100) U.hund(vis, P.n * e.k); else await S.refine(e.k);
        T.say(`${F(P.n, P.d)} = ${F(P.n * e.k, e.t)}. ועכשיו – כשבר עשרוני:`);
        typeAns(P.ans, `${F(P.n * e.k, e.t)} = ${M(P.ans)}.`, () => T.win(!miss && !helped, `${F(P.n, P.d)} = ${F(P.n * e.k, e.t)} = ${M(P.ans)}`));
      };
      return;
    }
    if (mode === 'div' || mode === 'rep') {
      const dv = U.divm(vis, P.n, P.d), x = dv.x, digs = (x.pre + x.rep).split('');
      let i = 0;
      T.say(`המכונה מחלקת ${M(`${P.n} : ${P.d}`)}. בכל שלב: השארית × 10, ומחלקים ב-${P.d}. <b>איזו ספרה יוצאת?</b>`);
      const askDig = () => {
        const r = x.rems[i];
        T.act(`<p class="dog-note">${M(`${r * 10} : ${P.d}`)} = ? (רק הספרה – בלי השארית)</p>${U.pad10()}`);
        T.q('.dpad').onclick = async ev => { const b = ev.target.closest('[data-d]'); if (!b) return; let t = Number(b.dataset.d);
          if (t !== Math.floor(r * 10 / P.d)) { miss++; T.mood('oops'); T.say(`${M(`${P.d} × ${t} = ${P.d * t}`)}${P.d * t > r * 10 ? ` – יותר מ-${r * 10}` : ` – אפשר עוד`}. כמה פעמים ${P.d} נכנס ב-${r * 10}?`); return; }
          await dv.step(); i++;
          // במחזורי: אחרי שהשארית חוזרת – עוצרים ושואלים
          if (mode === 'rep' && !x.term && i === digs.length) return askLoop();
          if (i >= digs.length) { T.say(`השארית 0 – נגמר! ${F(P.n, P.d)} = ${M(P.ans)}`); setTimeout(() => T.win(!miss && !helped, `${F(P.n, P.d)} = ${M(P.ans)} – שבר עשרוני מסתיים.`), U.still() ? 50 : 700); return; }
          T.say(`✔ ${t}. נשארה שארית ${x.rems[i]}. ממשיכים.`); askDig(); };
      };
      const askLoop = () => {
        T.mood('think');
        T.say(`רגע! השארית <b>${x.rems[x.pre.length]}</b> כבר הופיעה. מה יקרה אם נמשיך?`);
        const right = x.rep, opts = DOP.shuf([`הספרות ${right} יחזרו שוב ושוב`, 'החילוק ייגמר בשלב הבא', 'יופיעו ספרות חדשות לגמרי']);
        T.act(`<div class="dog-opts col">${opts.map(o => `<button type="button" class="dog-opt wide" data-o="${o}">${o}</button>`).join('')}</div>`);
        T.q('.dog-opts').onclick = ev => { const b = ev.target.closest('[data-o]'); if (!b) return;
          if (!b.dataset.o.startsWith('הספרות')) { miss++; b.classList.add('bad'); b.disabled = true; T.say('אותה שארית → אותו חישוב בדיוק → אותה ספרה. מה יקרה?'); return; }
          b.classList.add('ok');
          const no = DOP.shuf([U.repHTML(x), M(`${x.int}.${x.pre}${x.rep}`), M(`${x.int}.${x.pre}${x.rep.slice(0, 1)}`)]).filter((v, k, a) => a.indexOf(v) === k);
          T.say('ואיך כותבים את זה נכון?');
          T.act(`<div class="dog-opts">${no.map((h, k) => `<button type="button" class="dog-opt" data-k="${h === U.repHTML(x) ? 1 : 0}">${h}</button>`).join('')}</div>`);
          T.q('.dog-opts').onclick = ev2 => { const bb = ev2.target.closest('[data-k]'); if (!bb) return; if (bb.dataset.k === '1') T.win(!miss && !helped, `${F(P.n, P.d)} = ${U.repHTML(x)} – שבר עשרוני מחזורי. בקירוב למאיות: ${M(DOP.D(Math.round(P.n / P.d * 100), 2))}.`); else { miss++; bb.classList.add('bad'); bb.disabled = true; T.say('זה רק <b>חלק</b> מהמספר – הוא ממשיך. צריך לסמן שהספרות חוזרות (… וקו מעל המחזור).'); } };
        };
      };
      askDig();
      return;
    }
    if (mode === 'cls') {
      // שלושה שברים למיון: מסתיים / מחזורי
      const pool = DOP.shuf([[1, 3], [1, 8], [2, 5], [5, 6], [3, 20], [1, 9], [7, 25], [1, 7], [3, 16], [4, 15], [9, 40], [2, 3], [1, 12], [5, 8], [7, 10]]);
      const three = [[P.n, P.d]].concat(pool.filter(([a, b]) => a !== P.n || b !== P.d).slice(0, 2));
      const isT = ([a, b]) => DOP.divDec(a, b).term;
      let left = three.slice();
      vis.innerHTML = `<div class="dog-bins"><div class="bin" data-b="t"><b>מסתיים</b><span></span></div><div class="cards">${three.map(([a, b], k) => `<button type="button" class="dog-card" data-k="${k}">${F(a, b)}</button>`).join('')}</div><div class="bin" data-b="r"><b>מחזורי</b><span></span></div></div>`;
      T.say('לחצו על שבר, ואז על הסל המתאים. רמז: מכנה שבנוי רק מ-2 ומ-5 → מסתיים.');
      let sel = null;
      vis.querySelectorAll('.dog-card').forEach(c => c.onclick = () => { vis.querySelectorAll('.dog-card').forEach(x => x.classList.remove('on')); c.classList.add('on'); sel = Number(c.dataset.k); });
      vis.querySelectorAll('.bin').forEach(bn => bn.onclick = () => {
        if (sel == null) { T.say('קודם בוחרים שבר 🙂'); return; }
        const fr = three[sel], want = isT(fr) ? 't' : 'r';
        if (bn.dataset.b !== want) { miss++; T.mood('oops'); const d = fr[1]; T.say(`${F(fr[0], d)}: המכנה ${d} = ${factorStr(d)}. ${want === 't' ? 'רק 2 ו-5 → אפשר להרחיב ל-10/100/1000 → מסתיים.' : 'יש בו גורם שאינו 2 או 5 → החילוק לא נגמר → מחזורי.'}`); return; }
        const card = vis.querySelector(`.dog-card[data-k="${sel}"]`); card.remove(); bn.querySelector('span').insertAdjacentHTML('beforeend', `<i>${F(fr[0], fr[1])} = ${isT(fr) ? M(DOP.repKey(DOP.divDec(fr[0], fr[1]))) : U.repHTML(DOP.divDec(fr[0], fr[1]))}</i>`);
        left = left.filter(x => x !== fr); sel = null; T.mood('hop');
        if (!left.length) T.win(!miss, 'כל השברים במקום!'); else T.say('✔ ועוד אחד.');
      });
      T.act('');
      return;
    }
    // ברירת מחדל: הקלדה
    typeAns(P.ans, `${F(P.n, P.d)} = ${M(P.ans)}`, () => T.win(!miss && !helped, `${F(P.n, P.d)} = ${M(P.ans)}`));
  }
  function factorStr(d) { const f = []; let x = d; for (let p = 2; p <= x; p++) while (x % p === 0) { f.push(p); x /= p; } return f.join(' × ') || String(d); }

  const PLAY = { addV: (P, s, T) => playV(P, s, T, '+'), subV: (P, s, T) => playV(P, s, T, '-'), addH: (P, s, T) => playH(P, s, T, 'addH'), subH: (P, s, T) => playH(P, s, T, 'subH'), mul: playMul, conv: playConv };

  // ======================================================================
  // מרכז המשחקים (מלשונית המשחקים): 6 מיומנויות, לכל אחת שיעור ומשחק נפרדים
  // ======================================================================
  let hubFrom = 'games';
  function dopHub(from) {
    if (from) hubFrom = from; from = hubFrom;
    const app = document.getElementById('app');
    if (typeof W.navPush === 'function') W.navPush('dophub');
    try { state = null; } catch (e) { /* */ }
    window.scrollTo(0, 0);
    app.innerHTML = `<div class="topbar"><span class="title">🎮 פעולות בשברים עשרוניים – שיעור ומשחק לכל מיומנות</span><button class="ghost navhome" id="dhQuit">${typeof W.ic === 'function' ? W.ic('back') : '→'} ${from === 'class' ? 'למשחק לכל הכיתה' : 'למשחקים'}</button></div>
      <div class="dog-hub">${DOP.ORDER.map(k => { const S = DOP.SKILLS[k], g = GAMES[k]; return `<div class="dog-hc" style="--gc:${S.color}"><div class="dog-hi">${g.icon}</div><b>${S.name}</b><span>${g.title} · ${MASC[k].name}</span>
        <div class="dog-hb"><button type="button" class="dog-go s" data-g="${k}">🎮 למשחק</button><button type="button" class="secondary" data-l="${k}">📖 לשיעור</button><button type="button" class="secondary" data-t="${k}">✏️ לנושא</button></div></div>`; }).join('')}</div>`;
    document.getElementById('dhQuit').onclick = () => { if (from === 'class' && typeof W.classSub === 'function') W.classSub('games'); else { try { homeTab = 'games'; } catch (e) { /* */ } W.home(); } };
    app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => root.dopGameOpen(b.dataset.g, 'hub'));
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { try { topicBack = DOP.SKILLS[b.dataset.l].topic; } catch (e) { /* */ } W.startLesson(DOP.SKILLS[b.dataset.l].topic); });
    app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => W.topicHome(DOP.SKILLS[b.dataset.t].topic));
  }
  root.dopHub = dopHub;
  root.DOPG = { GAMES, MASC, splitOptions, playH };
})(typeof window !== 'undefined' ? window : globalThis);
