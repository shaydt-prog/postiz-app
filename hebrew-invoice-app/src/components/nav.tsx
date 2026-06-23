'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { sendJson } from '@/lib/fetcher';

const links = [
  { href: '/dashboard', label: 'בית', icon: '🏠' },
  { href: '/invoices', label: 'חשבוניות', icon: '🧾' },
  { href: '/invoices/new', label: 'חדשה', icon: '➕' },
  { href: '/customers', label: 'לקוחות', icon: '👥' },
  { href: '/settings', label: 'הגדרות', icon: '⚙️' },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await sendJson('/api/auth/logout', 'POST');
    router.replace('/login');
    router.refresh();
  }

  function isActive(href: string) {
    if (href === '/invoices') return pathname === '/invoices';
    return pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <>
      {/* סרגל עליון (דסקטופ) */}
      <header className="no-print sticky top-0 z-20 hidden border-b border-gray-200 bg-white/90 backdrop-blur md:block">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              ₪
            </span>
            <span className="text-lg font-bold">חשבוניות — עוסק פטור</span>
          </div>
          <nav className="flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive(l.href)
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {l.label}
              </Link>
            ))}
            <button onClick={logout} className="mr-2 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100">
              יציאה
            </button>
          </nav>
        </div>
      </header>

      {/* ניווט תחתון (מובייל) */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white md:hidden">
        <div className="grid grid-cols-5">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
                isActive(l.href) ? 'text-brand-700' : 'text-gray-500'
              }`}
            >
              <span className="text-lg leading-none">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
