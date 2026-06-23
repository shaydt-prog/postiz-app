import type { BusinessProfile, Invoice } from '@/lib/types';
import { itemTotal } from '@/lib/types';
import { formatCurrency, formatDateHe } from '@/lib/format';

// מסמך החשבונית עצמו — מעוצב לעוסק פטור (חשבונית עסקה / קבלה, ללא מע"מ).
export function InvoiceDocument({
  invoice,
  business,
}: {
  invoice: Invoice;
  business: BusinessProfile;
}) {
  return (
    <div className="print-area mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white p-8 text-gray-900 shadow-sm">
      {/* כותרת עליונה: פרטי העסק */}
      <div className="flex items-start justify-between border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold">{business.businessName}</h1>
          {business.ownerName && <p className="text-sm text-gray-600">{business.ownerName}</p>}
          <p className="mt-1 inline-block rounded-md bg-gray-100 px-2 py-0.5 text-sm font-semibold text-gray-700">
            עוסק פטור · מס׳ {business.osekId}
          </p>
          <div className="mt-2 space-y-0.5 text-sm text-gray-600">
            {business.address && <p>{business.address}</p>}
            {business.phone && <p>טלפון: {business.phone}</p>}
            {business.email && <p>{business.email}</p>}
          </div>
        </div>
        <div className="text-left">
          <h2 className="text-xl font-bold text-brand-700">חשבונית עסקה / קבלה</h2>
          <p className="mt-2 text-sm">
            מספר מסמך: <span className="font-semibold">{invoice.docNumber}</span>
          </p>
          <p className="text-sm">
            תאריך: <span className="font-semibold">{formatDateHe(invoice.issueDate)}</span>
          </p>
        </div>
      </div>

      {/* פרטי הלקוח */}
      <div className="py-5">
        <p className="text-xs font-semibold uppercase text-gray-400">לכבוד</p>
        <p className="text-lg font-semibold">{invoice.customerName}</p>
        <div className="text-sm text-gray-600">
          {invoice.customerTaxId && <span>ת.ז / ח.פ: {invoice.customerTaxId} · </span>}
          {invoice.customerAddress && <span>{invoice.customerAddress}</span>}
        </div>
      </div>

      {/* טבלת פריטים */}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-gray-200 text-right text-gray-500">
            <th className="py-2 font-medium">תיאור</th>
            <th className="py-2 text-center font-medium">כמות</th>
            <th className="py-2 text-left font-medium">מחיר יחידה</th>
            <th className="py-2 text-left font-medium">סה״כ</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-2.5">{item.description}</td>
              <td className="py-2.5 text-center">{item.quantity}</td>
              <td className="py-2.5 text-left">{formatCurrency(item.unitPrice)}</td>
              <td className="py-2.5 text-left font-medium">{formatCurrency(itemTotal(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* סיכום */}
      <div className="mt-4 flex justify-end">
        <div className="w-full max-w-xs space-y-1">
          <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 text-lg font-bold text-brand-700">
            <span>סה״כ לתשלום</span>
            <span>{formatCurrency(invoice.total)}</span>
          </div>
        </div>
      </div>

      {/* הצהרת עוסק פטור + אמצעי תשלום */}
      <div className="mt-5 space-y-2 border-t border-gray-200 pt-4 text-sm text-gray-600">
        <p className="font-medium text-gray-700">
          עוסק פטור — אינו רשאי לגבות מס ערך מוסף. הסכום הנקוב אינו כולל מע״מ.
        </p>
        <p>
          התקבל באמצעות: <span className="font-medium text-gray-800">{invoice.paymentMethod}</span>
        </p>
        {invoice.notes && <p>הערות: {invoice.notes}</p>}
      </div>

      <div className="mt-8 flex items-end justify-between text-sm text-gray-500">
        <div>
          <div className="h-10 w-40 border-b border-gray-300" />
          <p className="mt-1">חתימה וחותמת</p>
        </div>
        <p className="text-xs text-gray-400">הופק באמצעות מערכת החשבוניות</p>
      </div>
    </div>
  );
}
