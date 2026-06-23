'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useInvoices } from '@/hooks/use-data';
import { formatCurrency, formatDateHe } from '@/lib/format';

export default function InvoicesPage() {
  const { data, isLoading } = useInvoices();
  const [search, setSearch] = useState('');

  const invoices = (data?.invoices ?? []).filter((inv) =>
    [inv.customerName, inv.docNumber].join(' ').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">חשבוניות</h1>
        <Link href="/invoices/new" className="btn-primary">
          ➕ חדשה
        </Link>
      </div>

      <input
        className="field"
        placeholder="חיפוש לפי לקוח או מספר מסמך…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {isLoading ? (
        <p className="py-8 text-center text-gray-400">טוען…</p>
      ) : invoices.length === 0 ? (
        <p className="card py-8 text-center text-gray-400">אין חשבוניות עדיין</p>
      ) : (
        <ul className="space-y-2">
          {invoices.map((inv) => (
            <li key={inv.id}>
              <Link href={`/invoices/${inv.id}`} className="card flex items-center justify-between">
                <div>
                  <p className="font-semibold">{inv.customerName}</p>
                  <p className="text-xs text-gray-500">
                    מסמך {inv.docNumber} · {formatDateHe(inv.issueDate)} · {inv.paymentMethod}
                  </p>
                </div>
                <span className="font-bold">{formatCurrency(inv.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
