'use client';

import { useEffect, useState } from 'react';
import { useSettings } from '@/hooks/use-data';
import { sendJson } from '@/lib/fetcher';
import type { BusinessProfile } from '@/lib/types';

export default function SettingsPage() {
  const { data, mutate } = useSettings();
  const [form, setForm] = useState<Partial<BusinessProfile>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (data?.settings) {
      const { lastDocNumber, ...rest } = data.settings;
      void lastDocNumber;
      setForm(rest);
    }
  }, [data]);

  function set(key: keyof BusinessProfile, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await sendJson('/api/settings', 'PUT', form);
      await mutate();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <h1 className="text-2xl font-bold">הגדרות העסק</h1>
      <p className="text-sm text-gray-500">
        הפרטים האלה מופיעים בראש כל חשבונית. ודאו שהם נכונים ותואמים לרישומכם כעוסק פטור.
      </p>

      <div className="card grid gap-3 md:grid-cols-2">
        <Field label="שם העסק *" value={form.businessName} onChange={(v) => set('businessName', v)} />
        <Field label="שם בעל/ת העסק" value={form.ownerName} onChange={(v) => set('ownerName', v)} />
        <Field label="מספר עוסק פטור (ת.ז) *" value={form.osekId} onChange={(v) => set('osekId', v)} />
        <Field label="טלפון" value={form.phone} onChange={(v) => set('phone', v)} />
        <Field label="אימייל" value={form.email} onChange={(v) => set('email', v)} />
        <Field label="כתובת" value={form.address} onChange={(v) => set('address', v)} />
        <Field
          label="קידומת למספר מסמך (אופציונלי)"
          value={form.docPrefix}
          onChange={(v) => set('docPrefix', v)}
          placeholder='לדוגמה: "2026-"'
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-600">✅ ההגדרות נשמרו</p>}

      <button type="submit" className="btn-primary" disabled={saving}>
        {saving ? 'שומר…' : 'שמירת הגדרות'}
      </button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="field"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
