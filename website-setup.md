# אתר מוריד השירים — 10.17

ענף פיתוח בלבד; אין לפרוס על האתר הקיים עד בדיקת תצוגה.

- מקור הגרסה: version.json, כתובות ההורדה נבדקות מול שם גרסה ותבנית GitHub ידועה.
- Vercel: morid-website-preview; בשלב זה תמונות, גופנים ומדריכים קיימים מגיעים מאתר GitHub Pages.
- Supabase: morid-website, טבלת website_notices לקריאה ציבורית של הודעות מפורסמות בלבד. למבקרים אין הרשאות כתיבה או מחיקה.
- משתני סביבה ב-Vercel בלבד: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (מפתח ציבורי, לא service_role).
- ה-API מחזיר ספירת הורדות קבצים מ-GitHub ולא ספירת משתמשים ייחודיים; בבעיה מול שירות חיצוני אין מספר דמה.
- דיווח תקלות בשלב זה במייל. אין עדיין קליטת לוגים, חשבונות בודקים או מנהל תמיכה מקוון. לא שולחים נתוני מחשב אוטומטית.
- Vercel מוגדר noindex לסביבת התצוגה. להסיר בעת מעבר מאושר לייצור.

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
