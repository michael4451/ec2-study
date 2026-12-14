/* Help: "?" button in the top bar. Short usage guide; the section for the current page opens first. */
(function (EC) {
  'use strict';
  const EN = [
    { id: 'start', t: '🏠 Getting started', h: `<ul>
      <li>Pick a code on the home page: <b>EN 1990</b>, <b>1991</b>, <b>1992</b> or <b>1998</b>.</li>
      <li><b>☰</b> opens the menu of that code: tools, reading, missions, flashcards and the library.</li>
      <li>The top-bar icons are shortcuts: 📖 Read · 🕹 Missions · 🃏 Flashcards · ∑ Formulas.</li>
      <li>The app remembers where you were: <b>↻ Continue</b> on the home page.</li></ul>` },
    { id: 'calc', t: '🧮 Calculators', h: `<ul>
      <li><b>Change a value:</b> drag the number left/right, hold <b>+ / −</b> to run fast, or tap the number to type.</li>
      <li>Results, checks (green ✓ / red ✗ with η) and the drawing update live.</li>
      <li><b>Step-by-step</b> shows the full working with formula numbers. Tap a blue reference (e.g. <span class="chip">8.27</span>) to see the formula, figure or table.</li>
      <li><b>🖼 Original</b> shows the formula as printed in the standard.</li>
      <li><b>Learn the method</b> tab: the theory behind the tool.</li>
      <li><b>Reset</b> restores the default inputs.</li></ul>` },
    { id: 'quiz', t: '🎯 Challenge', h: `<ul>
      <li>In a calculator press <b>🎯 Challenge</b>: you get a random case and the steps are hidden.</li>
      <li>Solve by hand, type your answers into the highlighted results, then <b>Check</b> (±3% tolerance) or <b>Reveal</b>.</li></ul>` },
    { id: 'missions', t: '🕹 Design missions', h: `<ul>
      <li>A design puzzle: most inputs are locked, 1–2 controls are free.</li>
      <li>Find the lightest / largest / exact design, then <b>✔ Submit</b>.</li>
      <li><b>💡 Hint</b> helps; a second hint narrows the range. <b>👁 Show solution</b> gives the answer (no stars).</li>
      <li>Up to 3 ★ per mission — fewer hints and attempts give more stars.</li></ul>` },
    { id: 'read', t: '📖 Read & the standard PDFs', h: `<ul>
      <li><b>Study notes</b>: short chapters for each code (EC2 uses the Learn pages and the Hebrew guide).</li>
      <li><b>📄 The standard</b>: load your own PDF files once (from Files / OneDrive). They stay only on this device and work offline.</li>
      <li>Open a chapter to see only that chapter; <b>§ Sections</b> jumps to a clause.</li>
      <li>In a formula / figure pop-up, <b>📄 Show in the standard</b> opens the right page.</li></ul>` },
    { id: 'cards', t: '🃏 Flashcards', h: `<ul>
      <li><b>Recall</b>: read the description, write the formula from memory, then reveal.</li>
      <li><b>Identify</b>: see the picture, say what it is and where it is used.</li>
      <li>Rate yourself (Again / Hard / Good / Easy). Cards you miss come back sooner.</li>
      <li>Choose the deck (formulas, figures, tables) and core or all chapters.</li></ul>` },
    { id: 'library', t: '∑ Library', h: `<ul>
      <li>All formulas, figures and tables of the code, grouped by chapter.</li>
      <li>Search by clause, title or symbol. Tap an item to enlarge; ‹ › moves to the neighbours.</li>
      <li><span class="chip">NDP</span> = nationally determined parameter; <span class="chip">IL</span> = Israeli provision.</li></ul>` },
    { id: 'examples', t: '📘 Worked examples', h: `<ul>
      <li>Examples from two books (EN 1992-1-1:2004).</li>
      <li><b>✍️ Trainer</b>: solve step by step; ✓ unlocks the next step.</li>
      <li><b>📖 Book pages</b> with <b>Cover</b>: slide the sheet down line by line.</li>
      <li><b>⚖️ 2023</b>: opens the 2023 calculator with the same data.</li></ul>` },
    { id: 'more', t: '⚙️ Language, theme & offline', h: `<ul>
      <li><b>עב / EN</b> switches between Hebrew and English.</li>
      <li><b>◐</b> switches light / dark.</li>
      <li>iPad: Safari → Share → <b>Add to Home Screen</b>. The app then works offline; to keep all images offline use <b>Download everything</b> on the home page.</li>
      <li>This is a learning tool, not a substitute for verified design software.</li></ul>` }
  ];
  const HE = [
    { id: 'start', t: '🏠 איך מתחילים', h: `<ul>
      <li>בחר תקן בדף הבית: <b>EN 1990</b>, <b>1991</b>, <b>1992</b> או <b>1998</b>.</li>
      <li><b>☰</b> פותח את התפריט של התקן: כלים, קריאה, משימות, כרטיסיות וספרייה.</li>
      <li>האייקונים בסרגל העליון הם קיצורי דרך: 📖 קריאה · 🕹 משימות · 🃏 כרטיסיות · ∑ נוסחאות.</li>
      <li>האפליקציה זוכרת איפה היית: <b>↻ המשך</b> בדף הבית.</li></ul>` },
    { id: 'calc', t: '🧮 מחשבונים', h: `<ul>
      <li><b>שינוי ערך:</b> גרור את המספר ימינה/שמאלה, החזק <b>+ / −</b> לשינוי מהיר, או הקש על המספר כדי להקליד.</li>
      <li>התוצאות, הבדיקות (✓ ירוק / ✗ אדום עם η) והשרטוט מתעדכנים מיד.</li>
      <li><b>שלב אחר שלב</b> מציג את כל החישוב עם מספרי הנוסחאות. הקש על הפניה כחולה (למשל <span class="chip">8.27</span>) כדי לראות את הנוסחה, האיור או הטבלה.</li>
      <li><b>🖼 מקור</b> מציג את הנוסחה כפי שהודפסה בתקן.</li>
      <li>לשונית <b>לימוד השיטה</b>: התאוריה שמאחורי הכלי.</li>
      <li><b>איפוס</b> מחזיר את ערכי ברירת המחדל.</li></ul>` },
    { id: 'quiz', t: '🎯 אתגר', h: `<ul>
      <li>במחשבון לחץ <b>🎯 אתגר</b>: מתקבל מקרה אקראי והשלבים מוסתרים.</li>
      <li>פתור ידנית, הקלד את התשובות בתוצאות המסומנות, ואז <b>בדוק</b> (סבולת ±3%) או <b>גלה</b>.</li></ul>` },
    { id: 'missions', t: '🕹 משימות תכן', h: `<ul>
      <li>חידת תכן: רוב הנתונים נעולים, 1–2 פקדים חופשיים.</li>
      <li>מצא את התכן הקל / הגדול / המדויק ביותר, ואז <b>✔ הגש</b>.</li>
      <li><b>💡 רמז</b> עוזר; רמז שני מצמצם את התחום. <b>👁 הצג פתרון</b> נותן את התשובה (בלי כוכבים).</li>
      <li>עד 3 ★ למשימה — פחות רמזים וניסיונות נותנים יותר כוכבים.</li></ul>` },
    { id: 'read', t: '📖 קריאה וקובצי התקנים', h: `<ul>
      <li><b>סיכומי לימוד</b>: פרקים קצרים לכל תקן (ב-EC2 משתמשים בדפי הלימוד ובמדריך בעברית).</li>
      <li><b>📄 התקן עצמו</b>: טען פעם אחת את קובצי ה-PDF שלך (מ-Files / OneDrive). הם נשמרים רק במכשיר ועובדים גם בלי רשת.</li>
      <li>פתח פרק כדי לראות רק אותו; <b>§ סעיפים</b> קופץ לסעיף.</li>
      <li>בחלון של נוסחה / איור, <b>📄 הצג בתקן</b> פותח את העמוד הנכון.</li></ul>` },
    { id: 'cards', t: '🃏 כרטיסיות', h: `<ul>
      <li><b>שליפה</b>: קרא את התיאור, כתוב את הנוסחה מהזיכרון, ואז גלה.</li>
      <li><b>זיהוי</b>: ראה את התמונה, אמור מה זה ואיפה משתמשים בזה.</li>
      <li>דרג את עצמך (שוב / קשה / טוב / קל). כרטיסים שטעית בהם חוזרים מוקדם יותר.</li>
      <li>בחר חפיסה (נוסחאות, איורים, טבלאות) ופרקי עיקר או הכול.</li></ul>` },
    { id: 'library', t: '∑ ספרייה', h: `<ul>
      <li>כל הנוסחאות, האיורים והטבלאות של התקן, לפי פרקים.</li>
      <li>חיפוש לפי סעיף, כותרת או סימן. הקש על פריט להגדלה; ‹ › עובר לשכנים.</li>
      <li><span class="chip">NDP</span> = פרמטר שנקבע לאומית; <span class="chip">IL</span> = הוראה ישראלית.</li></ul>` },
    { id: 'examples', t: '📘 דוגמאות פתורות', h: `<ul>
      <li>דוגמאות משני ספרים (EN 1992-1-1:2004).</li>
      <li><b>✍️ מאמן</b>: פתור שלב אחר שלב; ✓ פותח את השלב הבא.</li>
      <li><b>📖 עמודי הספר</b> עם <b>כיסוי</b>: הורד את הדף שורה אחר שורה.</li>
      <li><b>⚖️ 2023</b>: פותח את מחשבון 2023 עם אותם נתונים.</li></ul>` },
    { id: 'more', t: '⚙️ שפה, ערכת צבעים ושימוש לא מקוון', h: `<ul>
      <li><b>עב / EN</b> מחליף בין עברית לאנגלית.</li>
      <li><b>◐</b> מחליף בין בהיר לכהה.</li>
      <li>iPad: ‏Safari ← שיתוף ← <b>הוסף למסך הבית</b>. כך האפליקציה עובדת בלי רשת; כדי לשמור את כל התמונות לחץ <b>הורד הכול</b> בדף הבית.</li>
      <li>זהו כלי לימוד, לא תחליף לתוכנת תכן מאומתת.</li></ul>` }
  ];

  const pageSection = () => {
    const h = location.hash;
    if (/^#\/calc\//.test(h)) return /mission=/.test(h) ? 'missions' : 'calc';
    if (/\/missions/.test(h)) return 'missions';
    if (/\/(read|std|guide)/.test(h)) return 'read';
    if (/\/cards/.test(h)) return 'cards';
    if (/\/library/.test(h)) return 'library';
    if (/^#\/ex/.test(h)) return 'examples';
    return 'start';
  };

  EC.showHelp = function () {
    const he = EC.isHe && EC.isHe(), S = he ? HE : EN, cur = pageSection();
    const m = document.getElementById('modal');
    m.innerHTML = `<div class="modal-card help-card" role="dialog" data-notr>
      <div class="modal-head"><div class="mk">❓ ${he ? 'עזרה' : 'Help'}</div><button class="x" data-close aria-label="Close">✕</button></div>
      ${S.map(s => `<details class="help-sec"${s.id === cur ? ' open' : ''}><summary>${s.t}</summary>${s.h}</details>`).join('')}
    </div>`;
    m.hidden = false;
    m.onclick = ev => { if (ev.target === m || ev.target.closest('[data-close]')) m.hidden = true; };
  };
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('help');
    if (b) b.addEventListener('click', EC.showHelp);
  });
})(window.EC = window.EC || {});
