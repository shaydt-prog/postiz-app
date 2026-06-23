import { NextResponse } from 'next/server';
import { createInvoice, listInvoices } from '@/lib/repository';
import { PAYMENT_METHODS, type InvoiceItem, type PaymentMethod } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const invoices = await listInvoices();
    return NextResponse.json({ invoices });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items: InvoiceItem[] = rawItems
      .map((it: Record<string, unknown>) => ({
        description: String(it.description ?? '').trim(),
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.unitPrice) || 0,
      }))
      .filter((it: InvoiceItem) => it.description !== '' && it.quantity > 0);

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'יש להוסיף לפחות שורת פריט אחת עם תיאור וכמות' },
        { status: 400 },
      );
    }

    const customerName = (body.customerName || '').trim();
    if (!customerName) {
      return NextResponse.json({ error: 'יש לבחור או להזין לקוח' }, { status: 400 });
    }

    const paymentMethod: PaymentMethod = PAYMENT_METHODS.includes(body.paymentMethod)
      ? body.paymentMethod
      : 'מזומן';

    const invoice = await createInvoice({
      issueDate: (body.issueDate || new Date().toISOString().slice(0, 10)).trim(),
      customerId: (body.customerId || '').trim(),
      customerName,
      customerTaxId: (body.customerTaxId || '').trim(),
      customerAddress: (body.customerAddress || '').trim(),
      items,
      paymentMethod,
      notes: (body.notes || '').trim(),
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}
