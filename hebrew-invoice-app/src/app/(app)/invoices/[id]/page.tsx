'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useInvoice, useSettings } from '@/hooks/use-data';
import { InvoiceDocument } from '@/components/invoice-document';

export default function InvoiceViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: invData, error, isLoading } = useInvoice(id);
  const { data: setData } = useSettings();
  const searchParams = useSearchParams();
  const justCreated = searchParams.get('created') === '1';
  const [sharing, setSharing] = useState(false);

  const invoice = invData?.invoice;
  const business = setData?.settings;

  function print() {
    window.print();
  }

  async function share() {
    if (!invoice) return;
    const url = window.location.href.split('?')[0];
    try {
      setSharing(true);
      if (navigator.share) {
        await navigator.share({
          title: `חשבונית ${invoice.docNumber}`,
          text: `חשבונית עסקה / קבלה עבור ${invoice.customerName}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert('הקישור הועתק');
      }
    } catch {
      /* בוטל ע"י המשתמש */
    } finally {
      setSharing(false);
    }
  }

  if (isLoading) return <p className="py-8 text-center text-gray-400">טוען…</p>;
  if (error || !invoice)
    return (
      <div className="card text-center">
        <p className="text-gray-500">החשבונית לא נמצאה.</p>
        <Link href="/invoices" className="mt-3 inline-block text-brand-700">
          חזרה לרשימה
        </Link>
      </div>
    );

  return (
    <div className="space-y-4">
      {justCreated && (
        <p className="no-print rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          ✅ החשבונית הופקה ונשמרה ל-Google Sheets בהצלחה.
        </p>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link href="/invoices" className="text-sm text-gray-500">
          ← חזרה לחשבוניות
        </Link>
        <div className="flex gap-2">
          <button onClick={share} className="btn-secondary" disabled={sharing}>
            🔗 שיתוף
          </button>
          <button onClick={print} className="btn-primary">
            🖨️ הדפסה / שמירה כ-PDF
          </button>
        </div>
      </div>

      {business && <InvoiceDocument invoice={invoice} business={business} />}

      <p className="no-print text-center text-xs text-gray-400">
        להורדת PDF: לחצו על &quot;הדפסה&quot; ובחרו ביעד &quot;שמירה כ-PDF&quot;.
      </p>
    </div>
  );
}
