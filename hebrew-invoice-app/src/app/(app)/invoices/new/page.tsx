'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCustomers, useSettings } from '@/hooks/use-data';
import { sendJson } from '@/lib/fetcher';
import { formatCurrency, todayISO } from '@/lib/format';
import { PAYMENT_METHODS, invoiceTotal, itemTotal, type InvoiceItem, type Invoice } from '@/lib/types';

type Row = { description: string; quantity: string; unitPrice: string };

const emptyRow: Row = { description: '', quantity: '1', unitPrice: '' };

export default function NewInvoicePage() {
  const router = useRouter();
  const { data: custData } = useCustomers();
  const { data: setData } = useSettings();
  const customers = custData?.customers ?? [];
  const settings = setData?.settings;

  const [issueDate, setIssueDate] = useState(todayISO());
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerTaxId, setCustomerTaxId] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([{ ...emptyRow }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function onPickCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerTaxId(c.taxId);
      setCustomerAddress(c.address);
    }
  }

  function updateRow(i: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addRow() {
    setRows((prev) => [...prev, { ...emptyRow }]);
  }
  function removeRow(i: number) {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }

  const items: InvoiceItem[] = rows.map((r) => ({
    description: r.description.trim(),
    quantity: Number(r.quantity) || 0,
    unitPrice: Number(r.unitPrice) || 0,
  }));
  const total = invoiceTotal(items);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!customerName.trim()) {
      setError('יש לבחור לקוח קיים או להזין שם לקוח');
      return;
    }
    const validItems = items.filter((it) => it.description && it.quantity > 0);
    if (validItems.length === 0) {
      setError('יש להוסיף לפחות שורה אחת עם תיאור וכמות');
      return;
    }
    setSaving(true);
    try {
      const res = await sendJson<{ invoice: Invoice }>('/api/invoices', 'POST', {
        issueDate,
        customerId,
        customerName: customerName.trim(),
        customerTaxId: customerTaxId.trim(),
        customerAddress: customerAddress.trim(),
        items: validItems,
        paymentMethod,
        notes: notes.trim(),
      });
      router.replace(`/invoices/${res.invoice.id}?created=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה');
      setSaving(false);
    }
  }

  const needsSetup = settings && (!settings.osekId || settings.businessName === 'העסק שלי');

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">חשבונית עסקה / קבלה חדשה</h1>

      {needsSetup && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          ⚠️ מומלץ להשלים את פרטי העסק במסך ההגדרות לפני ההפקה (שם העסק ומספר עוסק פטור יופיעו על המסמך).
        </p>
      )}

      {/* פרטי מסמך */}
      <div className="card grid gap-3 md:grid-cols-2">
        <div>
          <label className="label">תאריך</label>
          <input type="date" className="field" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </div>
        <div>
          <label className="label">אמצעי תשלום</label>
          <select className="field" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* לקוח */}
      <div className="card space-y-3">
        <h2 className="font-bold">פרטי הלקוח</h2>
        {customers.length > 0 && (
          <div>
            <label className="label">בחירת לקוח קיים</label>
            <select className="field" value={customerId} onChange={(e) => onPickCustomer(e.target.value)}>
              <option value="">— לקוח חדש / חד פעמי —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="label">שם הלקוח *</label>
            <input className="field" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>
          <div>
            <label className="label">ת.ז / ח.פ</label>
            <input className="field" value={customerTaxId} onChange={(e) => setCustomerTaxId(e.target.value)} />
          </div>
          <div>
            <label className="label">כתובת</label>
            <input className="field" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
          </div>
        </div>
      </div>

      {/* פריטים */}
      <div className="card space-y-3">
        <h2 className="font-bold">פריטים / שירותים</h2>
        <div className="space-y-3">
          {rows.map((row, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-3">
              <div className="grid gap-2 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label className="label">תיאור</label>
                  <input
                    className="field"
                    value={row.description}
                    onChange={(e) => updateRow(i, { description: e.target.value })}
                    placeholder="תיאור השירות / המוצר"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">כמות</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    className="field"
                    value={row.quantity}
                    onChange={(e) => updateRow(i, { quantity: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">מחיר יח׳ (₪)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    className="field"
                    value={row.unitPrice}
                    onChange={(e) => updateRow(i, { unitPrice: e.target.value })}
                  />
                </div>
                <div className="flex items-end md:col-span-2">
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-medium">
                      {formatCurrency(itemTotal(items[i]))}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="rounded-lg px-2 py-1 text-sm text-red-600 hover:bg-red-50"
                      aria-label="מחיקת שורה"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addRow} className="btn-secondary">
          ➕ הוספת שורה
        </button>
      </div>

      {/* הערות + סיכום */}
      <div className="card space-y-3">
        <div>
          <label className="label">הערות (אופציונלי)</label>
          <textarea className="field" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 text-lg font-bold text-brand-700">
          <span>סה״כ לתשלום (ללא מע״מ)</span>
          <span>{formatCurrency(total)}</span>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'מפיק…' : 'הפקת חשבונית'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          ביטול
        </button>
      </div>
    </form>
  );
}
