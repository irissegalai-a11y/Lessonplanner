/* =========================================================
   שמונה לילות של חשיבה – משחק כיתתי לחנוכה (כיתה ו'), אזור המורה → משחק לכל הכיתה
   כל לילה = סבב. כל הקבוצות עונות יחד על לוח קטן (קודם אומדן, אחר כך תרגיל ותשובה),
   המורה חושפת פתרון בשתי דרכים ומסמנת מי צדקה → נר לקבוצה. ⭐ על הסבר.
   משחק מלא: סביבון בתחילת כל לילה (נ נס – רמז · ג גדול – רמה +1 ונרות כפולים · ה חצי – חצי זמן · פ פה – הסבר בעל פה).
   יעד כיתתי משותף: מספיק תשובות נכונות של כל הקבוצות יחד → "נס" – נר בונוס לכל קבוצה.
   תוכן: cgames/hk-content.js (CG.HK). ממשק קבוצות משותף: window.CGUI (cgames/games.js).
   ========================================================= */
(function () {
  if (typeof app === 'undefined' || typeof CG === 'undefined' || !CG.HK || !window.CGUI) return;
  const U = window.CGUI, HK = CG.HK;
  const ON = () => GRADE === 6; // תוכן כיתה ו'
  let tmr = null;
  const stopT = () => { if (tmr) clearInterval(tmr); tmr = null; };

  // החנוכייה של הכיתה: lit = כמה נרות דולקים (0–8), השמש תמיד דולק
  function menorah(lit, cls = '') {
    const xs = [40, 85, 130, 175, 285, 330, 375, 420]; let h = '';
    xs.forEach((x, i) => { const on = i >= 8 - lit; // הנרות מימין לשמאל
      h += `<rect x="${x - 9}" y="95" width="18" height="45" rx="3" fill="${on ? '#f4f1ff' : '#e3e3ea'}" stroke="#aaa"/>` + (on ? `<circle cx="${x}" cy="78" r="26" fill="url(#hkgl)"/><path class="hk-flame" d="M${x} 62 q10 16 0 30 q-10 -14 0 -30z" fill="#ff9d1c"/>` : ''); });
    return `<svg class="hk-menorah ${cls}" viewBox="0 0 460 250" role="img" aria-label="חנוכייה: ${lit} נרות דולקים">
      <defs><radialGradient id="hkgl"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>
      <rect x="215" y="150" width="30" height="80" fill="#c9a23a"/><rect x="150" y="226" width="160" height="14" rx="6" fill="#b58e2a"/><rect x="20" y="140" width="420" height="12" rx="6" fill="#c9a23a"/>
      ${h}<rect x="221" y="55" width="18" height="45" rx="3" fill="#f4f1ff" stroke="#aaa"/><rect x="215" y="100" width="30" height="50" fill="#c9a23a"/><circle cx="230" cy="38" r="26" fill="url(#hkgl)"/><path class="hk-flame" d="M230 22 q10 16 0 30 q-10 -14 0 -30z" fill="#ff9d1c"/></svg>`;
  }
  const dreidelSvg = l => `<svg class="hk-dr" viewBox="0 0 100 130" aria-hidden="true"><rect x="44" y="2" width="12" height="26" rx="5" fill="#8a5cd1"/><path d="M14 28 h72 v52 l-36 46 l-36 -46z" fill="#b48cf0" stroke="#6b3fbf" stroke-width="3"/><text x="50" y="72" text-anchor="middle" font-size="40" font-weight="800" fill="#fff">${l || '?'}</text></svg>`;
  const candlesOf = t => `🕯️ ${t.score}`;
  const litNow = G => Math.min(8, Math.round((G.k + 1) * 8 / G.nights.length));

  function hkHome() {
    if (!ON()) return;
    let lv = 2, nights = HK.NIGHTS.map(n => n.id), secs = 180;
    const nightChips = () => `<div class="hk-nights">${HK.NIGHTS.map(n => `<button data-hkn="${n.id}" class="${nights.includes(n.id) ? 'sel' : ''}"><span>${n.icon}</span><b>${n.id}. ${n.name}</b><small>${n.topic}</small></button>`).join('')}</div>
      <div class="name-row" style="justify-content:center"><button class="ghost small" id="hkAll">כל 8 הלילות (כ-40 דקות)</button><button class="ghost small" id="hkShort">גרסה קצרה – 4 לילות (כ-20 דקות)</button></div>`;
    U.cgSetup({ game: 'hk', icon: '🕎', title: 'שמונה לילות של חשיבה', counts: [2, 3, 4, 5, 6], n: 4,
      how: 'כל סבב הוא לילה של חנוכה – ובחנוכייה של הכיתה נדלק נר. <b>כל הקבוצות עונות באותו זמן</b> על לוח קטן: קודם אומדן, אחר כך תרגיל ותשובה. המורה חושפת פתרון בשתי דרכים ומסמנת מי צדקה – נר לקבוצה. ⭐ על הסבר טוב. ויש גם יעד משותף לכל הכיתה: מספיק תשובות נכונות של כולם יחד – ו<b>נס!</b> נר בונוס לכל קבוצה.',
      simple: 'בלי סביבון. תשובה נכונה – נר. ⭐ הסבר – עוד נר. יעד כיתתי משותף.',
      full: 'בתחילת כל לילה מסובבים סביבון: נ נס – רמז חינם · ג גדול – שאלה קשה יותר ונרות כפולים · ה חצי – חצי זמן · פ פה – מסבירים בעל פה.',
      opts: () => `<h2>רמה</h2><div class="name-row" style="justify-content:center">${U.chips('hkl', [['1', 'מבססים'], ['2', 'מיישמים'], ['3', 'מאתגרים']], String(lv))}</div>
        <h2>אילו לילות?</h2><div id="hkNw">${nightChips()}</div>
        <h2>שעון לכל לילה</h2><div class="name-row" style="justify-content:center">${U.chips('hks', [['0', 'בלי שעון'], ['120', '2 דקות'], ['180', '3 דקות'], ['300', '5 דקות']], String(secs))}</div>`,
      bind: () => {
        U.bindChips('hkl', false, v => { lv = Number(v[0]); }); U.bindChips('hks', false, v => { secs = Number(v[0]); });
        const nb = () => { app.querySelectorAll('[data-hkn]').forEach(b => b.onclick = () => { const id = Number(b.dataset.hkn); nights = nights.includes(id) ? nights.filter(x => x !== id) : nights.concat(id).sort((a, c) => a - c); if (!nights.length) nights = [id]; $('hkNw').innerHTML = nightChips(); nb(); });
          $('hkAll').onclick = () => { nights = HK.NIGHTS.map(n => n.id); $('hkNw').innerHTML = nightChips(); nb(); };
          $('hkShort').onclick = () => { nights = [1, 3, 5, 8]; $('hkNw').innerHTML = nightChips(); nb(); }; };
        nb();
      },
      start: (teams, mode) => {
        const items = nights.map(id => HK.item(id, lv));
        U.cgBegin('hk', teams, mode, { lv, nights, secs, items, k: 0, ph: 0, dr: null, hint: false, ok: teams.map(() => 0), coop: 0, goal: HK.coopGoal(teams.length, nights.length), miracle: false, tLeft: null });
      } });
  }

  // ph: 0 – פתיחת הלילה (סביבון במשחק מלא) · 1 – השאלה · 2 – הפתרון והסימון
  U.RENDER.hk = function hkDraw() {
    stopT(); navPush('cls');
    const G = U.cg, it = G.items[G.k], full = U.FULL(), D = G.dr != null ? HK.DREIDEL[G.dr] : null, big = D && D.eff === 'big';
    const secs = G.secs ? (D && D.eff === 'half' ? Math.round(G.secs / 2) : G.secs) : 0, last = G.k + 1 >= G.items.length;
    const pts = big ? 2 : 1, showHint = G.hint || (D && D.eff === 'hint');
    const lit = litNow(G), title = `לילה ${G.nights[G.k]}${G.nights.length < 8 ? ` (סבב ${G.k + 1} מתוך ${G.nights.length})` : ' מתוך 8'}`;
    const drBox = D ? `<div class="hk-drbox"><div class="l">${D.l}</div><div><b>הסביבון נפל על ${D.l} – ${D.name}!</b><br>${D.txt}</div></div>` : '';
    const coopP = Math.min(100, Math.round(G.coop / G.goal * 100));
    app.innerHTML = `${U.topbar('🕎', 'שמונה לילות של חשיבה', `<span class="cg-badge">${U.modeName(G.mode)} · ${HK.LV_NAME[G.lv]}</span>`)}
      <div class="hk-grid">
        <div class="card hk-side">
          <h2 class="hk-h">החנוכייה של הכיתה</h2>
          ${menorah(lit)}
          <div class="muted center">${lit} נרות דולקים + שמש</div>
          <div class="cg-meter hk-coop"><span>🤝 יעד כיתתי: ${G.coop} מתוך ${G.goal} תשובות נכונות ${G.miracle ? '– ✨ נס! כל קבוצה קיבלה נר בונוס' : '→ נס: נר בונוס לכולם'}</span><i style="--p:${coopP}%"></i></div>
        </div>
        <div class="card hk-main">
          <div class="md-head"><b>${it.icon} ${title} · ${it.name}</b><span class="muted">${it.topic}${it.lv !== G.lv ? ` · ${HK.LV_NAME[it.lv]}` : ''}</span></div>
          ${G.ph === 0 ? `<p class="hk-story">${it.story}</p>
            ${full ? `<div class="hk-spin">${dreidelSvg(D ? D.l : '')}${D ? drBox : `<button class="race-go" id="hkSpin">🌀 מסובבים סביבון</button>`}</div>` : ''}
            ${!full || D ? `<div class="actions" style="justify-content:center"><button class="race-go" id="hkShow">לשאלה ←</button></div>` : ''}`
          : `${drBox}<p class="hk-story">${it.story}</p><div class="hk-q">${it.q}</div>${it.fig ? `<div class="hk-figw">${it.fig}</div>` : ''}
            ${G.ph === 1 && it.est ? `<p class="hk-est">✍️ <b>קודם אומדן:</b> ${it.est}</p>` : ''}
            ${showHint && G.ph === 1 ? `<div class="fb hint"><b>💡 רמז:</b> ${it.hint}</div>` : ''}
            ${G.ph === 1 ? `<ol class="hk-steps"><li>כל קבוצה כותבת על הלוח: אומדן, תרגיל ותשובה.</li><li>כשכולם מוכנים – חושפים.</li></ol>
              <div class="actions" style="justify-content:center">${secs ? `<button class="secondary" id="hkT">⏱ <span id="hkTl">${Math.floor((G.tLeft ?? secs) / 60)}:${String((G.tLeft ?? secs) % 60).padStart(2, '0')}</span></button>` : ''}${showHint ? '' : '<button class="secondary" id="hkHint">💡 רמז</button>'}<button class="race-go" id="hkRev">👁 חושפים תשובה</button></div>` : ''}
            ${G.ph === 2 ? `<div class="fb ok hk-ans"><b>התשובה:</b> ${it.ans}</div>
              <div class="hk-ways">${it.ways.map(w => `<div class="hk-way"><b>${w.t}</b><ol>${w.s.map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('')}</div>
              <p class="muted small center">גם דרך אחרת נכונה – אם היא מתאימה לשאלה. ${D && D.eff === 'oral' ? '<b>פ – פה:</b> כל קבוצה מסבירה בעל פה, ⭐ להסבר טוב.' : ''}</p>
              <div class="hk-mark"><b>מי צדקה?</b> (${pts === 2 ? '2 נרות לתשובה – ג גדול!' : 'נר לתשובה נכונה'})
                <div class="hk-mrow">${G.teams.map((t, i) => `<button class="cg-tg${G.ok[i] ? ' on' : ''}" data-hok="${i}" style="--tc:${t.color}">${G.ok[i] ? '✓' : '○'} ${esc(t.name)}</button>`).join('')}</div></div>
              <div class="actions" style="justify-content:center"><button class="race-go" id="hkNext">${last ? 'מדליקים את הנר האחרון – לסיום ←' : 'ללילה הבא ←'}</button></div>` : ''}`}
        </div>
      </div>
      ${U.tmBar({ noTurn: true, val: candlesOf })}`;
    U.bindTop(); U.tmBind(U.RENDER.hk, { noTurn: true });
    const ex = $('cgExit'); if (ex) { const f = ex.onclick; ex.onclick = () => { stopT(); f(); }; }
    if ($('hkSpin')) $('hkSpin').onclick = () => {
      const b = $('hkSpin'); b.disabled = true; const svg = app.querySelector('.hk-dr'); svg.classList.add('spin');
      const r = Math.floor(Math.random() * 4);
      setTimeout(() => { U.cgPush(); G.dr = r; if (HK.DREIDEL[r].eff === 'big') { if (G.lv < 3) G.items[G.k] = HK.item(G.nights[G.k], G.lv + 1); } U.cgSave(); U.RENDER.hk(); }, 1300);
    };
    if ($('hkShow')) $('hkShow').onclick = () => { G.ph = 1; G.tLeft = null; U.cgSave(); U.RENDER.hk(); };
    if ($('hkHint')) $('hkHint').onclick = () => { G.hint = true; U.cgSave(); U.RENDER.hk(); };
    if ($('hkT')) $('hkT').onclick = () => {
      if (tmr) { stopT(); return; }
      if (G.tLeft == null || G.tLeft <= 0) G.tLeft = secs;
      const tick = () => { const el = $('hkTl'); if (!el) return stopT(); G.tLeft = Math.max(0, G.tLeft - 1); el.textContent = `${Math.floor(G.tLeft / 60)}:${String(G.tLeft % 60).padStart(2, '0')}`; if (!G.tLeft) { stopT(); el.textContent = 'נגמר הזמן!'; $('hkT').classList.add('hk-over'); } };
      tmr = setInterval(tick, 1000);
    };
    if ($('hkRev')) $('hkRev').onclick = () => { stopT(); U.cgPush(); G.ph = 2; U.cgSave(); U.RENDER.hk(); };
    app.querySelectorAll('[data-hok]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.hok); U.cgPush();
      if (G.ok[i]) { G.teams[i].score -= G.ok[i]; G.ok[i] = 0; G.coop--; U.stAdd(i, 'ok', -1); }
      else { G.ok[i] = pts; G.teams[i].score += pts; G.coop++; U.stAdd(i, 'ok'); }
      if (!G.miracle && G.coop >= G.goal) { G.miracle = true; G.teams.forEach(t => { t.score += 1; }); U.cgSave(); U.RENDER.hk(); return miracleShow(); }
      U.cgSave(); U.RENDER.hk();
    });
    if ($('hkNext')) $('hkNext').onclick = () => {
      U.cgPush();
      if (last) { U.cgSave(); return hkEnd(); }
      G.k++; G.ph = 0; G.dr = null; G.hint = false; G.ok = G.teams.map(() => 0); G.tLeft = null; U.cgSave(); U.RENDER.hk(); window.scrollTo(0, 0);
    };
  };
  function miracleShow() {
    const ov = U.cgModal(`<div class="hk-miracle">${menorah(8, 'glow')}<h3>✨ נס גדול היה פה! ✨</h3><p>כל הכיתה יחד הגיעה ליעד – <b>כל קבוצה מקבלת נר בונוס!</b></p></div><div class="actions" style="justify-content:center"><button data-x>ממשיכים ←</button></div>`, 'hk-mmodal');
    void ov;
  }
  function hkEnd() {
    stopT();
    const G = U.cg;
    U.tmEnd('🕎', 'שמונה לילות של חשיבה', { show: candlesOf, again: hkHome,
      banner: `<div class="hk-endm">${menorah(8, 'glow')}</div><p class="hk-story center">כל הנרות דולקים – חג חנוכה שמח!</p>`,
      class: G.miracle ? `🤝 היעד הכיתתי הושג (${G.coop} מתוך ${G.goal}) – נס חנוכה כיתתי!` : `🤝 יעד כיתתי: ${G.coop} מתוך ${G.goal}. בפעם הבאה – נס!` });
  }

  window.hkCardHTML = () => ON() ? `<h3 class="games-sub">🕎 מיוחד לחנוכה</h3>
    <button class="game-card hk-card" id="hkGo"><span class="gc-ic" style="--gw:rgba(243,195,74,0.7)">🕎</span><span class="gc-nm">שמונה לילות של חשיבה</span><span class="gc-ds">משחק חנוכה לכל הכיתה: 8 לילות, 8 סוגי חשיבה (חילוק שברים, תבניות, עשרוניים, מנסרות, אומדן, היגיון). סביבון, חנוכייה כיתתית ויעד משותף.</span></button>` : '';
  window.hkCardBind = () => { if ($('hkGo')) $('hkGo').onclick = hkHome; };
  window.hkHome = hkHome;

  // קישור ישיר (ממתחם החנוכה): math6.html?grade=6&cg=hk – רק במצב מורה
  try {
    if (new URLSearchParams(location.search).get('cg') === 'hk') {
      const go = () => setTimeout(() => { if (ON() && typeof teacherOn === 'function' && teacherOn()) hkHome(); }, 200);
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
  } catch (e) { /* לא חובה */ }
})();
