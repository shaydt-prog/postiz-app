import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'invoice_session';
const ALG = 'HS256';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 ימים

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error('חסר משתנה סביבה SESSION_SECRET');
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { user: string };

export async function createSessionToken(user: string): Promise<string> {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.user === 'string') {
      return { user: payload.user };
    }
    return null;
  } catch {
    return null;
  }
}

// בדיקת פרטי התחברות מול משתני הסביבה (משתמש יחיד).
export function checkCredentials(username: string, password: string): boolean {
  const u = process.env.APP_USERNAME;
  const p = process.env.APP_PASSWORD;
  if (!u || !p) return false;
  // השוואה פשוטה; המשתמש והסיסמה מגיעים ממשתני סביבה מאובטחים.
  return username === u && password === p;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE_SECONDS,
};

// עזר לשימוש בתוך Route Handlers / Server Components.
export async function getCurrentUser(): Promise<string | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  return session?.user ?? null;
}
