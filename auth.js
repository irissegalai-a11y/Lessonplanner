/* MathInClass – הרשאות (שלב 1, 29.11)
 * שלושה תפקידים נפרדים:
 *   admin – מנהלת האתר (איריס): אזור המורה המלא, בלי דיווח מהמכשיר.
 *   staff – מורה עם קוד המורים: אזור המורה, הדיווח בלי שם.
 *   book  – קוד החוברות: רק חוברות והדפסה בלי מגבלה יומית. לעולם לא מורה ולא מנהלת.
 * אין כאן קודים. ב-auth-config.js נשמרות רק "טביעות אצבע" (SHA-256 של מפתח PBKDF2),
 * שמייצרים בדף set-codes.html במכשיר של איריס. כל עוד טביעה ריקה – הקוד הישן ממשיך לעבוד
 * (תאימות לאחור), אבל גם אז קוד החוברות פותח רק חוברות.
 * חשוב: זו הפרדה בתוך הדפדפן. אין באתר עצמו נתונים סודיים – הנתונים נמצאים ב-Google Forms/Sheets,
 * ושם צריך להגן עליהם (הרשאות שיתוף).
 */
(function (W) {
  'use strict';
  // הקודים נבדקים ב-PBKDF2 (crypto.subtle), שפועל רק ב-https. כתובת http://mathinclass.com (סימניות ישנות,
  // הפניה מ-github.io) – עוברים מיד לאותה כתובת ב-https, אחרת אף קוד לא יתקבל
  try {
    if (W.location.protocol === 'http:' && /(^|\.)mathinclass\.com$/i.test(W.location.hostname)) {
      W.location.replace('https://' + W.location.host + W.location.pathname + W.location.search + W.location.hash);
    }
  } catch (e) { /* לא חובה */ }
  var CFG = W.MIC_AUTH_CONFIG || {};
  var ROLES = ['admin', 'staff', 'book'];
  // תאימות לאחור: טביעות FNV ישנות (כבר היו פומביות בקוד) – פעילות רק כשאין טביעה חדשה לתפקיד
  var LEGACY = {
    admin: { key: 'math-teacher-key', val: '3d9bf467', pre: 'math6:' },
    staff: { key: 'math-staff-key', val: '1a9e025e', pre: 'staff:' },
    book: { key: 'math-book-key', val: 'e1050f14', pre: 'book:' }
  };
  function lsGet(k) { try { return W.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { W.localStorage.setItem(k, v); } catch (e) { /* לא חובה */ } }
  function lsDel(k) { try { W.localStorage.removeItem(k); } catch (e) { /* לא חובה */ } }
  function fnv(s) { var x = 0x811c9dc5; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16); }

  // SHA-256 סינכרוני (קטן), לבדיקה מהירה של המפתח השמור בכל טעינת דף
  var KK = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8(s) { return unescape(encodeURIComponent(s)); }
  function sha256(str) { // str = מחרוזת בייטים (כל תו 0–255)
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = str.length, m = str + '\x80';
    while (m.length % 64 !== 56) m += '\x00';
    var bits = l * 8;
    m += '\x00\x00\x00\x00' + String.fromCharCode((bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
    var w = new Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var i = 0; i < 16; i++) w[i] = (m.charCodeAt(o + 4 * i) << 24) | (m.charCodeAt(o + 4 * i + 1) << 16) | (m.charCodeAt(o + 4 * i + 2) << 8) | m.charCodeAt(o + 4 * i + 3);
      for (i = 16; i < 64; i++) {
        var a0 = w[i - 15], a1 = w[i - 2];
        var s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3);
        var s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var t1 = (h + S1 + ((e & f) ^ (~e & g)) + KK[i] + w[i]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  // טביעת האצבע של תפקיד: SHA-256("mic:<role>:" + מפתח)
  function fp(role, keyHex) { return sha256(utf8('mic:' + role + ':' + keyHex)); }
  function hasNew(role) { return typeof CFG[role] === 'string' && /^[0-9a-f]{64}$/.test(CFG[role]); }

  var cache = {};
  function has(role) {
    if (role in cache) return cache[role];
    var ok;
    if (hasNew(role)) { var k = lsGet('mic-k-' + role); ok = !!k && /^[0-9a-f]{64}$/.test(k) && fp(role, k) === CFG[role]; }
    else { var L = LEGACY[role]; ok = lsGet(L.key) === L.val; }
    cache[role] = ok;
    return ok;
  }
  function reset() { cache = {}; }

  // PBKDF2 (crypto.subtle – זמין ב-https) → מפתח הקסדצימלי
  function derive(code) {
    var C = W.crypto && W.crypto.subtle;
    if (!C || !CFG.salt) return Promise.resolve(null);
    var enc = new TextEncoder();
    return C.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return C.deriveBits({ name: 'PBKDF2', salt: enc.encode(CFG.salt), iterations: CFG.iter || 310000, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) {
      return Array.prototype.map.call(new Uint8Array(bits), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }).catch(function () { return null; });
  }
  // בודק קוד ומחזיר את התפקיד ('admin' / 'staff' / 'book') או null. only = רשימת תפקידים מותרים במסך הזה
  function verify(code, only) {
    code = String(code || '').trim();
    var allowed = ROLES.filter(function (r) { return !only || only.indexOf(r) >= 0; });
    if (!code) return Promise.resolve(null);
    var needNew = allowed.some(hasNew);
    return (needNew ? derive(code) : Promise.resolve(null)).then(function (key) {
      for (var i = 0; i < allowed.length; i++) {
        var r = allowed[i];
        if (hasNew(r)) {
          if (key && fp(r, key) === CFG[r]) { lsSet('mic-k-' + r, key); reset(); return r; }
        } else if (fnv(LEGACY[r].pre + code) === LEGACY[r].val) { lsSet(LEGACY[r].key, LEGACY[r].val); reset(); return r; }
      }
      return null;
    });
  }
  // יציאה מתפקיד (או מכולם)
  function signOut(role) {
    (role ? [role] : ROLES).forEach(function (r) { lsDel('mic-k-' + r); lsDel(LEGACY[r].key); });
    reset();
  }
  // תצוגה: מורה שבחרה "תלמיד/הורה" או "תצוגת תלמיד" רואה את האתר כמו תלמיד
  function preview() { return lsGet('math-role') === 's' || lsGet('math-preview') === '1'; }
  var A = {
    isAdmin: function () { return has('admin'); },
    // קוד המורים – רק כשנבחר תפקיד מורה (כמו קודם)
    isStaff: function () { return !has('admin') && lsGet('math-role') === 't' && has('staff'); },
    teacherCred: function () { return A.isAdmin() || A.isStaff(); },
    teacherOn: function () { return A.teacherCred() && !preview(); },
    // חוברות והדפסה בלי מגבלה: מורה (בתצוגת מורה) או קוד החוברות
    bookOk: function () { return A.teacherOn() || has('book'); },
    hasBook: function () { return has('book'); },
    verify: verify, signOut: signOut, reset: reset,
    canVerify: function () { return !!(W.crypto && W.crypto.subtle); },
    configured: function () { return ROLES.filter(hasNew); },
    _sha256: function (s) { return sha256(utf8(s)); }, _fp: fp
  };
  W.MIC_AUTH = A;
  // דף אחר בלשונית אחרת התחבר/התנתק – מנקים את הזיכרון הזמני
  try { W.addEventListener('storage', reset); } catch (e) { /* לא חובה */ }
})(window);
