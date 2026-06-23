import {
  TAB_CUSTOMERS,
  TAB_INVOICES,
  TAB_SETTINGS,
  CUSTOMER_HEADERS,
  INVOICE_HEADERS,
  SETTINGS_HEADERS,
  readTable,
  appendRow,
  updateRowById,
  deleteRowById,
} from './google-sheets';
import type {
  BusinessProfile,
  Customer,
  Invoice,
  InvoiceItem,
  PaymentMethod,
} from './types';
import { invoiceTotal } from './types';

function newId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase();
}

// ====== לקוחות ======

export async function listCustomers(): Promise<Customer[]> {
  const rows = await readTable(TAB_CUSTOMERS, CUSTOMER_HEADERS);
  return rows
    .map((r) => ({
      id: r.id,
      name: r.name,
      taxId: r.taxId,
      phone: r.phone,
      email: r.email,
      address: r.address,
      notes: r.notes,
      createdAt: r.createdAt,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'he'));
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const all = await listCustomers();
  return all.find((c) => c.id === id) ?? null;
}

export async function createCustomer(
  data: Omit<Customer, 'id' | 'createdAt'>,
): Promise<Customer> {
  const customer: Customer = {
    id: newId(),
    createdAt: new Date().toISOString(),
    ...data,
  };
  await appendRow(TAB_CUSTOMERS, CUSTOMER_HEADERS, customer as unknown as Record<string, string>);
  return customer;
}

export async function updateCustomer(
  id: string,
  data: Omit<Customer, 'id' | 'createdAt'>,
): Promise<Customer | null> {
  const existing = await getCustomer(id);
  if (!existing) return null;
  const updated: Customer = { ...existing, ...data, id, createdAt: existing.createdAt };
  const ok = await updateRowById(
    TAB_CUSTOMERS,
    CUSTOMER_HEADERS,
    id,
    updated as unknown as Record<string, string>,
  );
  return ok ? updated : null;
}

export async function deleteCustomer(id: string): Promise<boolean> {
  return deleteRowById(TAB_CUSTOMERS, id);
}

// ====== הגדרות / פרטי עסק ======

function envDefaults(): BusinessProfile {
  return {
    businessName: process.env.BUSINESS_NAME || 'העסק שלי',
    ownerName: process.env.BUSINESS_OWNER_NAME || '',
    osekId: process.env.BUSINESS_OSEK_ID || '',
    phone: process.env.BUSINESS_PHONE || '',
    email: process.env.BUSINESS_EMAIL || '',
    address: process.env.BUSINESS_ADDRESS || '',
    docPrefix: process.env.DOC_PREFIX || '',
    lastDocNumber: 0,
  };
}

export async function getSettings(): Promise<BusinessProfile> {
  const rows = await readTable(TAB_SETTINGS, SETTINGS_HEADERS);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const defaults = envDefaults();
  return {
    businessName: map.get('businessName') || defaults.businessName,
    ownerName: map.get('ownerName') || defaults.ownerName,
    osekId: map.get('osekId') || defaults.osekId,
    phone: map.get('phone') || defaults.phone,
    email: map.get('email') || defaults.email,
    address: map.get('address') || defaults.address,
    docPrefix: map.get('docPrefix') ?? defaults.docPrefix,
    lastDocNumber: Number(map.get('lastDocNumber') || defaults.lastDocNumber) || 0,
  };
}

async function setSetting(key: string, value: string | number): Promise<void> {
  const ok = await updateRowById(TAB_SETTINGS, SETTINGS_HEADERS, key, {
    key,
    value: String(value),
  });
  if (!ok) {
    await appendRow(TAB_SETTINGS, SETTINGS_HEADERS, { key, value: String(value) });
  }
}

export async function saveSettings(
  data: Partial<Omit<BusinessProfile, 'lastDocNumber'>>,
): Promise<BusinessProfile> {
  const entries = Object.entries(data).filter(([, v]) => v !== undefined);
  for (const [key, value] of entries) {
    await setSetting(key, value as string);
  }
  return getSettings();
}

// הקצאת מספר מסמך רץ (אטומי-יחסית; מתאים למשתמש יחיד).
async function allocateDocNumber(): Promise<string> {
  const settings = await getSettings();
  const next = settings.lastDocNumber + 1;
  await setSetting('lastDocNumber', next);
  return `${settings.docPrefix || ''}${next}`;
}

// ====== חשבוניות ======

function parseItems(raw: string): InvoiceItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((it) => ({
        description: String(it.description ?? ''),
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.unitPrice) || 0,
      }));
    }
  } catch {
    /* ignore */
  }
  return [];
}

function rowToInvoice(r: Record<string, string>): Invoice {
  return {
    id: r.id,
    docNumber: r.docNumber,
    issueDate: r.issueDate,
    customerId: r.customerId,
    customerName: r.customerName,
    customerTaxId: r.customerTaxId,
    customerAddress: r.customerAddress,
    items: parseItems(r.items),
    total: Number(r.total) || 0,
    paymentMethod: (r.paymentMethod || 'מזומן') as PaymentMethod,
    notes: r.notes,
    createdAt: r.createdAt,
  };
}

export async function listInvoices(): Promise<Invoice[]> {
  const rows = await readTable(TAB_INVOICES, INVOICE_HEADERS);
  return rows
    .map(rowToInvoice)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const rows = await readTable(TAB_INVOICES, INVOICE_HEADERS);
  const row = rows.find((r) => r.id === id);
  return row ? rowToInvoice(row) : null;
}

export type NewInvoiceInput = {
  issueDate: string;
  customerId: string;
  customerName: string;
  customerTaxId: string;
  customerAddress: string;
  items: InvoiceItem[];
  paymentMethod: PaymentMethod;
  notes: string;
};

export async function createInvoice(input: NewInvoiceInput): Promise<Invoice> {
  const docNumber = await allocateDocNumber();
  const total = invoiceTotal(input.items);
  const invoice: Invoice = {
    id: newId(),
    docNumber,
    issueDate: input.issueDate,
    customerId: input.customerId,
    customerName: input.customerName,
    customerTaxId: input.customerTaxId,
    customerAddress: input.customerAddress,
    items: input.items,
    total,
    paymentMethod: input.paymentMethod,
    notes: input.notes,
    createdAt: new Date().toISOString(),
  };
  await appendRow(TAB_INVOICES, INVOICE_HEADERS, {
    ...invoice,
    items: JSON.stringify(invoice.items),
    total: String(total),
  } as unknown as Record<string, string>);
  return invoice;
}
