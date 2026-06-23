import { NextResponse } from 'next/server';
import { deleteCustomer, updateCustomer } from '@/lib/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const name = (body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'יש להזין שם לקוח' }, { status: 400 });
    }
    const customer = await updateCustomer(params.id, {
      name,
      taxId: (body.taxId || '').trim(),
      phone: (body.phone || '').trim(),
      email: (body.email || '').trim(),
      address: (body.address || '').trim(),
      notes: (body.notes || '').trim(),
    });
    if (!customer) {
      return NextResponse.json({ error: 'הלקוח לא נמצא' }, { status: 404 });
    }
    return NextResponse.json({ customer });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const ok = await deleteCustomer(params.id);
    if (!ok) return NextResponse.json({ error: 'הלקוח לא נמצא' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}
