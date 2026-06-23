import { google, type sheets_v4 } from 'googleapis';

// ====== חיבור ל-Google Sheets דרך Service Account ======

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

export const TAB_CUSTOMERS = 'Customers';
export const TAB_INVOICES = 'Invoices';
export const TAB_SETTINGS = 'Settings';

export const CUSTOMER_HEADERS = [
  'id',
  'name',
  'taxId',
  'phone',
  'email',
  'address',
  'notes',
  'createdAt',
] as const;

export const INVOICE_HEADERS = [
  'id',
  'docNumber',
  'issueDate',
  'customerId',
  'customerName',
  'customerTaxId',
  'customerAddress',
  'items',
  'total',
  'paymentMethod',
  'notes',
  'createdAt',
] as const;

export const SETTINGS_HEADERS = ['key', 'value'] as const;

function getSpreadsheetId(): string {
  const id = process.env.GOOGLE_SHEET_ID;
  if (!id) throw new Error('חסר משתנה סביבה GOOGLE_SHEET_ID');
  return id;
}

let cachedClient: sheets_v4.Sheets | null = null;

function getClient(): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !rawKey) {
    throw new Error('חסרים פרטי Service Account (GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY)');
  }
  // המפתח נשמר עם \n כתווים; יש להמיר לירידות שורה אמיתיות.
  const key = rawKey.replace(/\\n/g, '\n');
  const auth = new google.auth.JWT({ email, key, scopes: SCOPES });
  cachedClient = google.sheets({ version: 'v4', auth });
  return cachedClient;
}

// מבטיח שכל הטאבים והכותרות קיימים בגיליון. נקרא לפני כל פעולה.
let structureEnsured = false;
export async function ensureStructure(): Promise<void> {
  if (structureEnsured) return;
  const sheets = getClient();
  const spreadsheetId = getSpreadsheetId();

  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existing = new Set(
    (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean) as string[],
  );

  const wanted: { title: string; headers: readonly string[] }[] = [
    { title: TAB_CUSTOMERS, headers: CUSTOMER_HEADERS },
    { title: TAB_INVOICES, headers: INVOICE_HEADERS },
    { title: TAB_SETTINGS, headers: SETTINGS_HEADERS },
  ];

  const toCreate = wanted.filter((w) => !existing.has(w.title));
  if (toCreate.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: toCreate.map((w) => ({ addSheet: { properties: { title: w.title } } })),
      },
    });
  }

  // ודא שורת כותרת בכל טאב.
  for (const w of wanted) {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${w.title}!1:1`,
    });
    const firstRow = res.data.values?.[0] ?? [];
    if (firstRow.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${w.title}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [[...w.headers]] },
      });
    }
  }

  structureEnsured = true;
}

// קריאת כל השורות של טאב כאובייקטים לפי הכותרות.
export async function readTable(
  tab: string,
  headers: readonly string[],
): Promise<Record<string, string>[]> {
  await ensureStructure();
  const sheets = getClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `${tab}!A2:Z`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] != null ? String(row[i]) : '';
      });
      return obj;
    });
}

// הוספת שורה לפי סדר הכותרות.
export async function appendRow(
  tab: string,
  headers: readonly string[],
  obj: Record<string, string | number>,
): Promise<void> {
  await ensureStructure();
  const sheets = getClient();
  const row = headers.map((h) => {
    const v = obj[h];
    return v == null ? '' : String(v);
  });
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `${tab}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });
}

// עדכון שורה לפי ערך בעמודה id (עמודה A). מחזיר true אם נמצאה ועודכנה.
export async function updateRowById(
  tab: string,
  headers: readonly string[],
  id: string,
  obj: Record<string, string | number>,
): Promise<boolean> {
  await ensureStructure();
  const sheets = getClient();
  const spreadsheetId = getSpreadsheetId();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${tab}!A2:A`,
  });
  const ids = (res.data.values ?? []).map((r) => String(r[0] ?? ''));
  const idx = ids.findIndex((v) => v === id);
  if (idx === -1) return false;
  const rowNumber = idx + 2; // +2: שורת כותרת + אינדקס 0
  const row = headers.map((h) => {
    const v = obj[h];
    return v == null ? '' : String(v);
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A${rowNumber}`,
    valueInputOption: 'RAW',
    requestBody: { values: [row] },
  });
  return true;
}

// מחיקת שורה (ניקוי תוכן) לפי id.
export async function deleteRowById(tab: string, id: string): Promise<boolean> {
  await ensureStructure();
  const sheets = getClient();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const sheet = (meta.data.sheets ?? []).find((s) => s.properties?.title === tab);
  const sheetId = sheet?.properties?.sheetId;
  if (sheetId == null) return false;

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${tab}!A2:A`,
  });
  const ids = (res.data.values ?? []).map((r) => String(r[0] ?? ''));
  const idx = ids.findIndex((v) => v === id);
  if (idx === -1) return false;
  const rowNumber = idx + 1; // אינדקס 0-based של השורה בגיליון (לאחר הכותרת)

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: 'ROWS',
              startIndex: rowNumber,
              endIndex: rowNumber + 1,
            },
          },
        },
      ],
    },
  });
  return true;
}
