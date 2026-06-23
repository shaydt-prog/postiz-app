# חשבוניות — עוסק פטור 🧾

אפליקציית ווב (PWA) להפקת **חשבונית עסקה / קבלה** לעוסק פטור בישראל, ניהול לקוחות,
ושמירת כל הנתונים ב‑**Google Sheets**. ממשק בעברית מלאה (RTL), מותאם לנייד, ניתן
להתקנה כאפליקציה על אנדרואיד, ופרוס בקלות על **Vercel**.

> ⚠️ **הערה משפטית:** המערכת בנויה לפי הכללים החלים על **עוסק פטור** — שאינו רשום
> למע״מ ולכן **אינו רשאי לגבות מע״מ** ואינו מפיק "חשבונית מס". המסמך שמופק הוא
> "חשבונית עסקה / קבלה" ללא מע״מ. אין באמור ייעוץ מס; מומלץ לאמת מול רואה החשבון שלכם
> שהשדות והניסוח תואמים לדרישות רשות המסים העדכניות.

---

## תכונות

- 🔐 התחברות עם משתמש וסיסמה **יחידים** המוגדרים כמשתני סביבה.
- 🧾 הפקת **חשבונית עסקה / קבלה** עם מספור רץ אוטומטי, ללא מע״מ.
- 👥 ניהול לקוחות (הוספה, עריכה, מחיקה, חיפוש).
- 📊 שמירת לקוחות, חשבוניות והגדרות ב‑Google Sheets (גיבוי וצפייה נוחים).
- 🖨️ הדפסה / שמירה כ‑PDF ישירות מהדפדפן (עברית מלאה, וקטורי).
- 📱 PWA — ניתן "להתקין" על מסך הבית באנדרואיד ולעבוד כמו אפליקציה.
- ⚙️ מסך הגדרות לפרטי העסק שמופיעים בראש כל מסמך.

## טכנולוגיות

Next.js 14 (App Router) · TypeScript · Tailwind CSS · Google Sheets API · jose (JWT)

---

## הקמה מקומית

```bash
npm install
cp .env.example .env.local   # מלאו את הערכים (ראו למטה)
npm run dev                  # http://localhost:3000
```

## משתני סביבה

| משתנה | תיאור |
| --- | --- |
| `APP_USERNAME` | שם המשתמש היחיד להתחברות |
| `APP_PASSWORD` | הסיסמה היחידה להתחברות |
| `SESSION_SECRET` | מחרוזת אקראית ארוכה לחתימת ה‑Cookie (`openssl rand -base64 32`) |
| `GOOGLE_SHEET_ID` | מזהה הגיליון מתוך ה‑URL |
| `GOOGLE_CLIENT_EMAIL` | אימייל ה‑Service Account |
| `GOOGLE_PRIVATE_KEY` | המפתח הפרטי (שורה אחת, עם `\n` במקום ירידות שורה) |
| `BUSINESS_NAME` ... | פרטי עסק כברירת מחדל (ניתן לשנות גם במסך ההגדרות) |

---

## הקמת חיבור ל‑Google Sheets (Service Account)

1. היכנסו ל‑[Google Cloud Console](https://console.cloud.google.com/) וצרו פרויקט.
2. הפעילו את **Google Sheets API** (APIs & Services → Enable APIs → Google Sheets API).
3. צרו **Service Account** (IAM & Admin → Service Accounts → Create).
4. בלשונית **Keys** → Add Key → **JSON** — יורד קובץ JSON. ממנו קחו:
   - `client_email` → לתוך `GOOGLE_CLIENT_EMAIL`
   - `private_key` → לתוך `GOOGLE_PRIVATE_KEY` (השאירו את ה‑`\n` כפי שהם).
5. צרו גיליון Google Sheets חדש. העתיקו את ה‑`SHEET_ID` מה‑URL:
   `https://docs.google.com/spreadsheets/d/`**`<SHEET_ID>`**`/edit`
6. **שתפו** את הגיליון עם כתובת ה‑`client_email` של ה‑Service Account, עם הרשאת **Editor**.

האפליקציה יוצרת אוטומטית את הלשוניות `Customers`, `Invoices`, `Settings` בפעם הראשונה.

> טיפ: ב‑Vercel הדביקו את `GOOGLE_PRIVATE_KEY` כולל המירכאות וה‑`\n`. אם הדבקתם מפתח
> רב‑שורתי, עטפו אותו במירכאות כפולות.

---

## פריסה ל‑Vercel

1. דחפו את הריפו ל‑GitHub.
2. ב‑[Vercel](https://vercel.com/new) → Import Project → בחרו את הריפו.
3. Framework מזוהה אוטומטית כ‑Next.js. אין צורך בשינוי הגדרות build.
4. הוסיפו את כל משתני הסביבה תחת **Settings → Environment Variables**.
5. Deploy. בסיום תקבלו כתובת `https://<app>.vercel.app`.

## התקנה על אנדרואיד (PWA)

1. פתחו את כתובת ה‑Vercel בדפדפן **Chrome** באנדרואיד.
2. תפריט (⋮) → **הוספה למסך הבית** / "התקן אפליקציה".
3. האפליקציה תיפתח במסך מלא עם אייקון משלה.

---

## מבנה הנתונים ב‑Google Sheets

- **Customers**: `id, name, taxId, phone, email, address, notes, createdAt`
- **Invoices**: `id, docNumber, issueDate, customerId, customerName, customerTaxId, customerAddress, items(JSON), total, paymentMethod, notes, createdAt`
- **Settings**: `key, value` (פרטי העסק + `lastDocNumber` למספור הרץ)

## אבטחה

- משתמש/סיסמה יחידים ממשתני סביבה; הסשן נשמר ב‑Cookie חתום (HttpOnly).
- אין לשמור סודות בקוד — השתמשו תמיד במשתני סביבה.
- מומלץ להחליף `SESSION_SECRET` חזק וייחודי.

## רישוי

שימוש פרטי. התאימו לצרכים שלכם.
