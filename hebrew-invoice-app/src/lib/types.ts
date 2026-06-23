// ===== טיפוסים מרכזיים של המערכת =====

export type Customer = {
  id: string;
  name: string;
  taxId: string; // ת.ז / ח.פ של הלקוח (אופציונלי)
  phone: string;
  email: string;
  address: string;
  notes: string;
  createdAt: string;
};

export type InvoiceItem = {
  description: string;
  quantity: number;
  unitPrice: number;
};

export const PAYMENT_METHODS = [
  'מזומן',
  'העברה בנקאית',
  'כרטיס אשראי',
  "צ'ק",
  'ביט / פייבוקס',
  'אחר',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// עוסק פטור מפיק "חשבונית עסקה / קבלה" — ללא מע"מ.
export type Invoice = {
  id: string;
  docNumber: string; // מספר מסמך רץ (כולל קידומת אם הוגדרה)
  issueDate: string; // yyyy-mm-dd
  customerId: string;
  customerName: string;
  customerTaxId: string;
  customerAddress: string;
  items: InvoiceItem[];
  total: number;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: string;
};

export type BusinessProfile = {
  businessName: string;
  ownerName: string;
  osekId: string; // מספר עוסק פטור (לרוב ת.ז של בעל העסק)
  phone: string;
  email: string;
  address: string;
  docPrefix: string;
  lastDocNumber: number;
};

export function itemTotal(item: InvoiceItem): number {
  const q = Number(item.quantity) || 0;
  const p = Number(item.unitPrice) || 0;
  return Math.round(q * p * 100) / 100;
}

export function invoiceTotal(items: InvoiceItem[]): number {
  const sum = items.reduce((acc, it) => acc + itemTotal(it), 0);
  return Math.round(sum * 100) / 100;
}
