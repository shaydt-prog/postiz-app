'use client';

import { useState } from 'react';
import { useCustomers } from '@/hooks/use-data';
import { sendJson } from '@/lib/fetcher';
import type { Customer } from '@/lib/types';

type FormState = Omit<Customer, 'id' | 'createdAt'>;

const emptyForm: FormState = {
  name: '',
  taxId: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};

export default function CustomersPage() {
  const { data, mutate, isLoading } = useCustomers();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const customers = (data?.customers ?? []).filter((c) =>
    [c.name, c.phone, c.taxId, c.email].join(' ').toLowerCase().includes(search.toLowerCase()),
  );

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setOpen(true);
  }

  function startEdit(c: Customer) {
    setEditingId(c.id);
    setForm({
      name: c.name,
      taxId: c.taxId,
      phone: c.phone,
      email: c.email,
      address: c.address,
      notes: c.notes,
    });
    setError('');
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('יש להזין שם לקוח');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await sendJson(`/api/customers/${editingId}`, 'PUT', form);
      } else {
        await sendJson('/api/customers', 'POST', form);
      }
      await mutate();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה');
    } finally {
      setSaving(false);
    }
  }

  async function remove(c: Customer) {
    if (!confirm(`למחוק את הלקוח "${c.name}"?`)) return;
    await sendJson(`/api/customers/${c.id}`, 'DELETE');
    await mutate();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">לקוחות</h1>
        <button onClick={startAdd} className="btn-primary">
          ➕ לקוח חדש
        </button>
      </div>

      <input
        className="field"
        placeholder="חיפוש לפי שם, טלפון או ת.ז…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {open && (
        <form onSubmit={save} className="card space-y-3">
          <h2 className="text-lg font-bold">{editingId ? 'עריכת לקוח' : 'לקוח חדש'}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="שם לקוח / עסק *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            <Field label="ת.ז / ח.פ" value={form.taxId} onChange={(v) => setForm({ ...form, taxId: v })} />
            <Field label="טלפון" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Field label="אימייל" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            <Field label="כתובת" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
            <Field label="הערות" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'שומר…' : 'שמירה'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              ביטול
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-gray-400">טוען…</p>
      ) : customers.length === 0 ? (
        <p className="card py-8 text-center text-gray-400">אין לקוחות עדיין</p>
      ) : (
        <ul className="space-y-2">
          {customers.map((c) => (
            <li key={c.id} className="card flex items-center justify-between">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-gray-500">
                  {[c.taxId && `ת.ז ${c.taxId}`, c.phone, c.email].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(c)} className="rounded-lg px-3 py-2 text-sm text-brand-700 hover:bg-brand-50">
                  עריכה
                </button>
                <button onClick={() => remove(c)} className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                  מחיקה
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
