/* מריצים את כל הבדיקות לפני כל פרסום: node tests/run-all.js [--quick]
 * --quick: פחות שאלות לכל מחולל ובלי ניווט בטלפון (לבדיקה מהירה בזמן עבודה). לפני פרסום – בלי --quick.
 * יוצא עם קוד 1 אם משהו נכשל. סיכום נשמר ב-tests/out/summary.txt */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const quick = process.argv.includes('--quick');
// [שם, קובץ, ארגומנטים, איך מזהים כישלון כשהסקריפט לא מחזיר קוד יציאה]
const RUNS = [
  ['מתמטיקה: נכונות, התאמה לכיתה, מחוללים, רגרסיה', 'tests/suites/math.test.js', [quick ? '--n=15' : '--n=120']],
  ['הרשאות וגישה ישירה לכתובות', 'tests/suites/auth.test.js', []],
  ['פרטיות ואיסוף נתונים', 'tests/suites/privacy.test.js', []],
  ['ניווט ותצוגה, מחשב וטלפון, RTL', 'tests/suites/tech.test.js', quick ? ['--quick'] : []],
  ['הדפסה', 'tests/suites/print.test.js', []],
  ['עימוד חוברות ודפי עבודה (מחשב = טלפון, בלי עמודים ריקים)', 'tests/suites/booklet.test.js', quick ? ['--grades=6'] : []],
  ['כרטיסי יציאה ומבדקי הצלחה – כל הנושאים', 'tests/suites/exit-succ.test.js', []],
  ['אתגר המוח וחגים (ניווט, כיתות, בלי כפילות)', 'tests/suites/brain-holidays.test.js', []],
  ['כפולות במעגלים (כניסה אחת, משחק עד הסוף, בלי חפיפה בסיבוב, פרטיות)', 'tests/suites/kspin.test.js', []],
  ['צפיפות – דפי הדפסה (חישוב בלתי תלוי, עמודים, PDF)', 'tests/suites/dense.test.js', [quick ? '--n=60' : '--n=300']],
  ['צפיפות – משחק "מתרגלים במשחק" (בודק בלתי תלוי)', 'tests/suites/dense-game.test.js', [quick ? '--n=300' : '--n=2000']],
  ['צפיפות – משחק "בונים דרך בין המספרים" (בודק בלתי תלוי)', 'tests/suites/dense-bridge.test.js', [quick ? '--n=300' : '--n=2000']],
  ['פעולות בעשרוניים – מנוע (בודק בלתי תלוי)', 'tests/suites/decops.test.js', [quick ? '--n=60' : '--n=300']],
  ['פעולות בעשרוניים – ממשק, משחקים עד הסוף, הדפסה', 'tests/suites/decops-ui.test.js', quick ? ['--quick'] : []],
  ['מנוף הספרות – מספרים שלמים בכיתות ב׳–ה׳', 'tests/suites/lever-grades.test.js', quick ? ['--quick'] : []],
  ['מסלולי כניסה, קישורים ישנים וחותמת גרסה', 'tests/suites/routes.test.js', []],
  ['גופים – מנוע תלת-ממד', 'geo6/tests/qa-engine.js', [], /FAILURES/],
  ['גופים – מחוללים', 'geo6/tests/qa-gen.js', [quick ? '60' : '300']],
  ['משחקי כיתה – תוכן', 'cgames/tests/qa-content.js', [quick ? '60' : '300']],
  ['משחק חנוכה כיתתי – חישובים', 'cgames/tests/qa-hk.js', [quick ? '60' : '300']],
  ['חנוכה – חישובים', 'hanukkah/tests/qa-math.js', []],
  ['חנוכה – עמודים', 'hanukkah/tests/qa-pages.js', []],
  ['אתגרי חשיבה – מאגר (פותרים בלתי תלויים)', 'think/tests/qa-bank.js', []],
  ['שאלות מחוננים – מאגר (פותרים בלתי תלויים)', 'gifted/tests/qa-bank.js', []],
  ['אתגר המוח – לוח (חפיפה, כיסוי 2..60, ערבוב)', 'brain/tests/qa-layout.js', []],
  ['כפולות במעגלים – לוח (כל הלוחות והרמות, בלי חפיפה בשום זווית)', 'kspin/tests/qa-layout.js', [quick ? '60' : '300']],
  ['מהאינטרנט לטקסט מידעי – מנוע (ניקוי, משפטים, סימונים, העתקה, Word)', 'meida/tests/qa-core.js', []],
  ['מהאינטרנט לטקסט מידעי – כל המסלול, מחשב וטלפון', 'tests/suites/meida.test.js', []],
  ['סודוקו – מאמן', 'sudoku/tests/qa-coach.js', [quick ? '5' : '20'], /bad [1-9]/],
];
const lines = [], t0 = Date.now(); let bad = 0;
for (const [name, file, args, failRe] of RUNS) {
  const t = Date.now();
  const r = spawnSync(process.execPath, [file, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 30 * 60e3 });
  const out = (r.stdout || '') + (r.stderr || '');
  const failed = r.status !== 0 || (failRe && failRe.test(out));
  if (failed) bad++;
  const line = `${failed ? '✘' : '✔'} ${name} (${Math.round((Date.now() - t) / 1000)} שנ')`;
  console.log(line); lines.push(line);
  if (failed) { const tail = out.trim().split('\n').slice(-25).join('\n'); console.log(tail); lines.push(tail); }
}
const sum = `${bad ? '✘' : '✔'} סה"כ: ${RUNS.length - bad}/${RUNS.length} חבילות עברו · ${Math.round((Date.now() - t0) / 60000)} דק'${quick ? ' (מהיר)' : ''}`;
console.log('\n' + sum); lines.push('', sum);
fs.mkdirSync(path.join(ROOT, 'tests/out'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tests/out/summary.txt'), lines.join('\n') + '\n');
process.exit(bad ? 1 : 0);
