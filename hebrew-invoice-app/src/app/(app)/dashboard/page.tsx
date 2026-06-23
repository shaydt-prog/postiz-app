'use client';

import Link from 'next/link';
import { useInvoices, useSettings } from '@/hooks/use-data';
import { formatCurrency, formatDateHe } from '@/lib/format';

export default function DashboardPage() {
  const { data: invData } = useInvoices();
  const { data: setData } = useSettings();

  const invoices = invData?.invoices ?? [];
  const settings = setData?.settings;

  const now = new Date();
  const thisMonth = invoices.filter((inv) => {
    const d = new Date(inv.issueDate);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const monthSum = thisMonth.reduce((s, i) => s + i.total, 0);
  const yearSum = invoices
    .filter((i) => new Date(i.issueDate).getFullYear() === now.getFullYear())
    .reduce((s, i) => s + i.total, 0);

  const needsSetup =
    settings && (!settings.businessName || settings.businessName === 'העסק שלי' || !settings.osekId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">שלום{settings?.businessName ? `, ${settings.businessName}` : ''} 👋</h1>
        <p className="text-sm text-gray-500">סקירה כללית של הפעילות</p>
      </div>

      {needsSetup && (
        <Link href="/settings" className="block rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
          ⚠️ יש להשלים את פרטי העסק (שם ומספר עוסק) לפני הפקת חשבוניות תקינות. לחצו כאן להגדרות.
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="חשבוניות החודש" value={String(thisMonth.length)} />
        <Stat label="הכנסות החודש" value={formatCurrency(monthSum)} />
        <Stat label="הכנסות השנה" value={formatCurrency(yearSum)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/invoices/new" className="btn-primary">
          ➕ הפקת חשבונית חדשה
        </Link>
        <Link href="/customers" className="btn-secondary">
          👥 לקוחות
        </Link>
      </div>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">חשבוניות אחרונות</h2>
          <Link href="/invoices" className="text-sm text-brand-700">
            לכל החשבוניות
          </Link>
        </div>
        {invoices.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">עדיין לא הופקו חשבוניות</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {invoices.slice(0, 5).map((inv) => (
              <li key={inv.id}>
                <Link href={`/invoices/${inv.id}`} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{inv.customerName}</p>
                    <p className="text-xs text-gray-500">
                      מסמך {inv.docNumber} · {formatDateHe(inv.issueDate)}
                    </p>
                  </div>
                  <span className="font-semibold">{formatCurrency(inv.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
