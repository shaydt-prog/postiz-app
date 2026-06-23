import { NextResponse } from 'next/server';
import { createCustomer, listCustomers } from '@/lib/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const customers = await listCustomers();
    return NextResponse.json({ customers });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = (body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'יש להזין שם לקוח' }, { status: 400 });
    }
    const customer = await createCustomer({
      name,
      taxId: (body.taxId || '').trim(),
      phone: (body.phone || '').trim(),
      email: (body.email || '').trim(),
      address: (body.address || '').trim(),
      notes: (body.notes || '').trim(),
    });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'שגיאה לא צפויה';
}
