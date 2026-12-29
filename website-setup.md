# אתר מוריד השירים — גרסה 10.17
האתר הציבורי הקבוע: https://hanyna.github.io/morid/
שירות הנתונים ב-Vercel: https://morid-website-preview.vercel.app/api/website-info
תצוגת Vercel נוספת: https://morid-website-preview.vercel.app/

## מבנה
- האתר הקבוע ומדריכיו מוגשים מ-GitHub Pages. קישורי ההורדה נלקחים מ-version.json ויש גיבוי סטטי מאומת לגרסה 10.17.
- Vercel מחזיק את שירות הנתונים הציבורי ומראה נוספת של דף הבית. מדריכים, תמונות וגופנים נשארים במקור. מראה Vercel מוגדרת noindex כדי לא לפצל קידום במנועי חיפוש.
- Supabase: morid-website, טבלת website_notices לקריאה ציבורית של הודעות מפורסמות בלבד. למבקרים אין הרשאות כתיבה או מחיקה.
- משתני סביבה: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY. לעולם לא להכניס service_role או סודות לקוד.
- API מאפשר קריאה מאתר המקור באמצעות CORS; ספירת הורדות הקבצים מגיעה מ-GitHub, אינה מספר המשתמשים הייחודיים.
- דיווח תקלות בשלב זה במייל; אין עדיין קליטת לוגים אוטומטית.

## בדיקות
כל עשרת דפי ה-HTML הוגדרו lang=he ו-dir=rtl. נבדקו עוגנים פנימיים, מזהים כפולים, קישורי מתקינים ודקדוק JavaScript. בדיקת דפדפן לפריסת דף הבית ברוחבי 390, 760, 1363 פיקסלים; תפריט נייד נפתח ונסגר. אין גלישה אופקית בפריסות שנבדקו. ה-API ומסד הנתונים מספקים נתונים אמיתיים, ולא נבדקה בפועל הורדה ברשת מסוננת.

## SQL
```sql
create table public.website_notices (
  slug text primary key check (char_length(slug) between 1 and 80),
  title text not null check (char_length(title) between 1 and 140),
  body text not null check (char_length(body) between 1 and 800),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.website_notices enable row level security;
revoke all on public.website_notices from public, anon, authenticated;
grant select on public.website_notices to anon, authenticated;
create policy "Public can read published notices" on public.website_notices for select to anon, authenticated using (published);
insert into public.website_notices(slug,title,body,published) values
('release-10-17','גרסה 10.17 זמינה','שיפורים ברשתות מסוננות, המשך הורדות אוטומטי, אזור חדש מהערוצים שלך ותמיכה במספר משתמשי Windows.',true);

```

## שדרוג אתר 29.12.2026
- חיפוש מקומי במדריכים ובשאלות נפוצות; תמיכה באמצעות טיוטת דואר שאינה נשלחת אוטומטית.
- כפתורי העתקה לערכי SHA-256, הבחנה בין הורדות מתקין והורדות עדכון, מונה הורדות קבצים (לא משתמשים), תאריך עדכון בנתוני API.
- גיבוי ממשק הנתונים: ניסיון ישיר מול GitHub גם כששירות Vercel עונה באופן חלקי; קישורי 10.17 וגדלים סטטיים נשארים שימושיים ללא חיבור.
- הסרטון מופעל רק בלחיצה. בדיקות אוטומטיות מקומיות: `node --test tests/website.test.cjs` (Node.js 20 ומעלה).
- תוקן ערך SHA-256 של המתקין מול digest של קובץ הגרסה ב-GitHub. בדיקת הדפדפן כוללת 320, 390, 768 ו-1366 פיקסלים, חיפוש, תפריט נייד, העתקה, טיוטת תמיכה ותרחיש תשובה חלקית מהשרת. להפעלה: התקינו Playwright בסביבת פיתוח והריצו `node tests/browser.test.cjs`; אם Chromium מותקן בנפרד, הגדירו CHROMIUM_PATH.
