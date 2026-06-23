import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';

// נתיבים ציבוריים שאינם דורשים התחברות.
const PUBLIC_PATHS = ['/login'];
const PUBLIC_API = ['/api/auth/login'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // משאבים סטטיים / PWA — תמיד מותרים.
  if (
    pathname.startsWith('/_next') ||
    pathname === '/sw.js' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  const isLoggedIn = !!session;

  const isPublicPage = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
  const isPublicApi = PUBLIC_API.some((p) => pathname === p);

  if (isPublicApi) return NextResponse.next();

  // מחובר ומנסה להגיע לדף ההתחברות — נווט לדשבורד.
  if (isLoggedIn && isPublicPage) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  if (isPublicPage) return NextResponse.next();

  // לא מחובר — חסום.
  if (!isLoggedIn) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });
    }
    const loginUrl = new URL('/login', req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
