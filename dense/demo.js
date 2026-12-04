/* הדגמה לכיתה – צפיפות: ממאיות לאלפיות (כיתה ו', נושא decDense, 4.12, איריס)
 * מסך אחד עם שתי תצוגות שמראות את אותה דוגמה: לוח מאה (45 משבצות = 0.45, המשבצת ה-46 נפתחת ל-10 רצועות = אלפיות)
 * וישר המספרים הקיים (zoomLab במצב הדגמה: ערכי הביניים מוסתרים עד "הצגת ערכי השנתות", סימון שנתה, הנקודה מהלוח).
 * נטען אחרי הסקריפט הראשי של math6 ומשתמש בו (zoomLab, ic, track, lzFsEl, lzFullExit). */
(function () {
  'use strict';
  if (typeof zoomLab !== 'function') return;
  const STILL_KEY = 'dn-still';
  const sysStill = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // "בלי תנועה" – משותף להדגמה ולמשחק; ברירת מחדל לפי הגדרת המערכת
  function still() { try { const v = localStorage.getItem(STILL_KEY); if (v != null) return v === '1'; } catch (e) { /* */ } return sysStill(); }
  function setStill(v) { try { localStorage.setItem(STILL_KEY, v ? '1' : '0'); } catch (e) { /* */ } }
  window.DN_STILL = { get: still, set: setStill };
  // מספר עשרוני מיחידות של 10^-p (pad = עם אפסים בסוף)
  function ds(k, p, pad) {
    const u = 10 ** p, w = Math.floor(k / u), r = String(k % u).padStart(p, '0'), t = pad ? r : r.replace(/0+$/, '');
    return t ? `${w}.${t}` : String(w);
  }
  window.DN_DS = ds;
  const N = t => `<span class="dn-n" dir="ltr">${t}</span>`;

  window.dnDemoOpen = function dnDemoOpen() {
    const ov = document.createElement('div');
    ov.className = 'dm-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'הדגמה לכיתה – צפיפות');
    ov.innerHTML = `<div class="dm-top">
        <h2>🔍 הדגמה לכיתה – ממאיות לאלפיות</h2>
        <div class="dm-tabs" role="tablist"><button type="button" role="tab" data-v="grid">🟩 לוח מאה</button><button type="button" role="tab" data-v="line">📏 ישר המספרים</button></div>
        <div class="dm-tools"><button type="button" class="ghost" data-x="still"></button><button type="button" class="ghost dm-fullb" data-x="full">🖥️ מסך מלא</button><button type="button" class="ghost" data-x="reset">↺ איפוס</button><button type="button" class="ghost" data-x="close">✕ סגירה</button></div>
      </div>
      <div class="dm-body">
        <section class="dm-grid">
          <div class="dm-q" aria-live="polite"></div>
          <div class="dm-fig"></div>
          <div class="dm-legend" hidden><span><i class="sq"></i>משבצת אחת = מאית אחת = ${N('0.01')}</span><span><i class="st"></i>רצועה אחת = אלפית אחת = ${N('0.001')}</span></div>
          <div class="dm-calc" aria-live="polite"></div>
          <div class="dm-btns"><button type="button" data-g="zoom">🔍 הגדלת המשבצת</button><button type="button" class="secondary" data-g="calc">🧮 הצגת החישוב</button><button type="button" class="secondary" data-g="line">📏 הצגה על הישר</button></div>
        </section>
        <section class="dm-line" hidden>
          <div class="dm-q dm-lq"></div>
          <div class="dm-zl"></div>
          <div class="dm-btns"><button type="button" class="secondary" data-g="back">🟩 חזרה ללוח המאה</button></div>
        </section>
      </div>`;
    document.body.appendChild(ov);
    document.documentElement.classList.add('dm-open');
    const q = sel => ov.querySelector(sel);
    const st = { view: 'grid', zoom: 0, strips: Array(10).fill(false), calc: false, busy: false };
    const nOn = () => st.strips.filter(Boolean).length;
    const narrow = () => (q('.dm-fig').clientWidth || innerWidth) < 560;

    // ---------- לוח המאה ----------
    // t = התקדמות ההגדלה: 0 = רק הלוח, 1 = התקריב לצד הלוח (הממדים של המסגרת וה-viewBox עוברים בהדרגה)
    function gridSVG(t) {
      const C = 30, G0 = 10, nar = narrow(), BS = 270;
      const bx = nar ? 25 : 375, by = nar ? 352 : 25, vw = nar ? 320 : 660, vh = nar ? 640 : 320;
      const W = 320 + (vw - 320) * t, H = 320 + (vh - 320) * t;
      const sx = G0 + 4 * C, sy = G0 + 5 * C; // המשבצת ה-46: עמודה 5, שורה 6 (הצביעה עמודה אחרי עמודה, משמאל לימין)
      let g = '';
      for (let col = 0; col < 10; col++) for (let r = 0; r < 10; r++) {
        const i = col * 10 + r;
        g += `<rect x="${G0 + col * C}" y="${G0 + r * C}" width="${C}" height="${C}" class="${i < 45 ? 'dm-on' : 'dm-off'}"/>`;
      }
      // הרצועות הצבועות גם בתוך המשבצת הקטנה
      st.strips.forEach((on, j) => { if (on) g += `<rect x="${sx + j * C / 10}" y="${sy}" width="${C / 10}" height="${C}" class="dm-st"/>`; });
      g += `<rect x="${G0}" y="${G0}" width="${10 * C}" height="${10 * C}" class="dm-frame"/>`;
      g += `<rect x="${sx}" y="${sy}" width="${C}" height="${C}" class="dm-next${t ? '' : ' dm-pulse'}"/>`;
      if (t > 0) {
        // התקריב "יוצא" מהמשבצת וגדל למקומו
        const e = t, x = sx + (bx - sx) * e, y = sy + (by - sy) * e, sz = C + (BS - C) * e, w = sz / 10;
        const op = Math.min(1, t * 1.6);
        const cs = nar ? [[sx, sy + C, x, y], [sx + C, sy + C, x + sz, y]] : [[sx + C, sy, x, y], [sx + C, sy + C, x, y + sz]];
        g += cs.map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="dm-con" opacity="${op}"/>`).join('');
        g += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" class="dm-big"/>`;
        st.strips.forEach((on, j) => { if (on) g += `<rect x="${x + j * w}" y="${y}" width="${w}" height="${sz}" class="dm-st"/>`; });
        const lo = Math.max(0, Math.min(1, (t - 0.55) / 0.45)); // קווי הרצועות מופיעים בסוף
        for (let j = 1; j < 10; j++) g += `<line x1="${x + j * w}" y1="${y}" x2="${x + j * w}" y2="${y + sz}" class="dm-sl" opacity="${lo}"/>`;
        g += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" class="dm-bigf"/>`;
        if (t >= 1) {
          for (let j = 0; j < 10; j++) g += `<rect x="${x + j * w}" y="${y}" width="${w}" height="${sz}" class="dm-hit" data-s="${j}" tabindex="0" role="button" aria-pressed="${st.strips[j]}" aria-label="רצועה ${j + 1}"/>`;
          // סוגריים: כל המשבצת = 0.01, רצועה אחת = 0.001
          g += `<path d="M${x} ${y - 6} v-8 H${x + sz} v8" class="dm-br"/><text x="${x + sz / 2}" y="${y - 20}" text-anchor="middle" class="dm-brt">0.01</text>`;
          g += `<path d="M${x} ${y + sz + 6} v8 H${x + w} v-8" class="dm-br dm-br2"/><text x="${x + w / 2}" y="${y + sz + 32}" text-anchor="middle" class="dm-brt dm-brt2">0.001</text>`;
        }
      }
      const pad = t > 0 ? 34 : 0;
      return `<svg viewBox="0 ${-pad} ${W} ${H + pad * 2}" dir="ltr" role="img" aria-label="לוח מאה${t ? ' ותקריב של המשבצת' : ''}">${g}</svg>`;
    }
    function drawGrid() {
      q('.dm-fig').innerHTML = gridSVG(st.zoom);
      ov.querySelectorAll('.dm-hit').forEach(h => {
        const tg = () => { if (st.busy) return; const j = +h.dataset.s; st.strips[j] = !st.strips[j]; st.calc = false; paintGrid(); const nh = ov.querySelector(`.dm-hit[data-s="${j}"]`); if (nh && document.activeElement === document.body) nh.focus({ preventScroll: true }); };
        h.addEventListener('click', tg);
        h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } });
      });
    }
    function calcHTML(n) {
      const tot = 450 + n;
      const eq2 = `0.450 + ${ds(n, 3, true)} = ${ds(tot, 3, true)}${n === 10 ? ' = 0.46' : ''}`;
      return `<div class="dm-eq" dir="ltr">0.45 = 0.450</div>
        <div class="dm-eq dm-eq2" dir="ltr">${eq2}</div>
        <div class="dm-why">45 מאיות = 450 אלפיות, ועוד ${n === 1 ? 'אלפית אחת' : n + ' אלפיות'} = ${tot} אלפיות${n === 10 ? ' = 46 מאיות' : ''}</div>`;
    }
    function paintGrid() {
      drawGrid();
      const n = nOn();
      let t;
      if (!st.zoom) t = `הלוח כולו = ${N('1')}. צבועות 45 משבצות מתוך 100: <b class="dm-val">${N('0.45')}</b><div class="dm-ask">מה נקבל אם נצבע רק חלק מהמשבצת הבאה?</div>`;
      else if (!n) t = `המשבצת הוגדלה וחולקה ל-10 רצועות שוות. <b>לחצו על רצועות כדי לצבוע אותן</b> (לחיצה נוספת מבטלת).`;
      else t = `צבועות 45 משבצות ועוד ${n === 1 ? 'רצועה אחת' : n + ' רצועות'}.<div class="dm-ask">כמה צבוע עכשיו בסך הכול? <b class="dm-val dm-tot">${st.calc ? N(ds(450 + n, 3)) : '?'}</b></div>`;
      q('.dm-grid .dm-q').innerHTML = t;
      q('.dm-legend').hidden = !st.zoom;
      q('.dm-calc').innerHTML = st.calc && n ? calcHTML(n) : '';
      q('.dm-calc').classList.toggle('still', still());
      q('[data-g="zoom"]').hidden = !!st.zoom;
      q('[data-g="zoom"]').disabled = st.busy;
      q('[data-g="calc"]').hidden = !st.zoom;
      q('[data-g="calc"]').disabled = st.busy || !n || st.calc;
      q('[data-g="line"]').disabled = st.busy;
      linePoint();
    }
    function zoomIn() {
      if (st.zoom || st.busy) return;
      const dur = still() ? 0 : 1400, t0 = performance.now();
      st.busy = true; paintGrid();
      const step = now => {
        const k = dur ? Math.min(1, (now - t0) / dur) : 1;
        st.zoom = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        if (k < 1) { drawGrid(); requestAnimationFrame(step); } else { st.zoom = 1; st.busy = false; paintGrid(); }
      };
      requestAnimationFrame(step);
    }

    // ---------- ישר המספרים (הישר הקיים, במצב הדגמה) ----------
    const zl = zoomLab(q('.dm-zl'), { only: true, still, demo: { startAt: 1, path: [{ Q: 10, A: 0, B: 10 }, { Q: 100, A: 40, B: 50 }, { Q: 1000, A: 450, B: 460 }] } });
    function linePoint() {
      const n = nOn();
      zl.setPoint({ k: 450 + n, Q: 1000, txt: ds(450 + n, 3), shown: st.calc && n > 0 });
    }
    function setView(v) {
      st.view = v;
      q('.dm-grid').hidden = v !== 'grid';
      q('.dm-line').hidden = v !== 'line';
      ov.querySelectorAll('[data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-selected', b.dataset.v === v); });
      if (v === 'grid') paintGrid();
      else {
        const n = nOn();
        q('.dm-lq').innerHTML = `אותה דוגמה על ישר המספרים: <b class="dm-blue">הנקודה הכחולה</b> = מה שצבוע בלוח המאה${n ? ` (45 משבצות ועוד ${n === 1 ? 'רצועה אחת' : n + ' רצועות'})` : ` (${N('0.45')})`}.`;
        linePoint();
      }
    }
    function toLine() {
      if (st.busy) return;
      setView('line');
      // פותחים את הקטע 0.45–0.46: מהמאיות (0.4–0.5) מגדילים את הקטע שבין 0.45 ל-0.46
      zl.go(1); linePoint();
      setTimeout(() => zl.zoomSeg(45), still() ? 0 : 350);
    }
    function reset() {
      st.zoom = 0; st.strips = Array(10).fill(false); st.calc = false; st.busy = false;
      zl.go(1); setView('grid');
    }
    function stillBtn() { q('[data-x="still"]').textContent = still() ? '🐢 בלי תנועה: פועל' : '🐢 בלי תנועה'; q('[data-x="still"]').setAttribute('aria-pressed', still()); }
    function fullTxt() { const b = q('[data-x="full"]'); if (b) b.textContent = (typeof lzFsEl === 'function' && lzFsEl()) ? '🖥️ יציאה ממסך מלא' : '🖥️ מסך מלא'; }
    q('[data-g="zoom"]').onclick = zoomIn;
    q('[data-g="calc"]').onclick = () => { if (!nOn()) return; st.calc = true; paintGrid(); };
    q('[data-g="line"]').onclick = toLine;
    q('[data-g="back"]').onclick = () => setView('grid');
    ov.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (!st.busy) setView(b.dataset.v); });
    q('[data-x="reset"]').onclick = reset;
    q('[data-x="still"]').onclick = () => { setStill(!still()); stillBtn(); };
    q('[data-x="full"]').onclick = () => {
      if (typeof lzFsEl === 'function' && lzFsEl()) return lzFullExit();
      const el = window.frameElement || document.documentElement;
      try { Promise.resolve(el.requestFullscreen()).catch(() => { q('[data-x="full"]').textContent = 'לחצו F11 למסך מלא'; }); } catch (e) { q('[data-x="full"]').textContent = 'לחצו F11 למסך מלא'; }
    };
    const onFs = () => setTimeout(() => { fullTxt(); if (st.view === 'grid' && !st.busy) paintGrid(); }, 120);
    document.addEventListener('fullscreenchange', onFs);
    try { if (window.frameElement) window.frameElement.ownerDocument.addEventListener('fullscreenchange', onFs); } catch (e) { /* */ }
    let rt; const onRs = () => { clearTimeout(rt); rt = setTimeout(() => { if (st.view === 'grid' && !st.busy) drawGrid(); }, 150); };
    addEventListener('resize', onRs);
    const close = () => {
      if (typeof lzFullExit === 'function') lzFullExit();
      ov.remove(); document.documentElement.classList.remove('dm-open');
      document.removeEventListener('keydown', esc); document.removeEventListener('fullscreenchange', onFs); removeEventListener('resize', onRs);
      try { if (window.frameElement) window.frameElement.ownerDocument.removeEventListener('fullscreenchange', onFs); } catch (e) { /* */ }
    };
    const esc = e => { if (e.key === 'Escape' && !(typeof lzFsEl === 'function' && lzFsEl())) close(); };
    q('[data-x="close"]').onclick = close;
    document.addEventListener('keydown', esc);
    stillBtn(); fullTxt();
    setView('grid');
    if (typeof track === 'function') track('צפיפות: הדגמה לכיתה');
    window.__dnDemo = { st, zl, toLine, reset, setView, zoomIn, close };
    return window.__dnDemo;
  };
})();
