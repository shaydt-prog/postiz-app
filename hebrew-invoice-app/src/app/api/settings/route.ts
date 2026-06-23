import { NextResponse } from 'next/server';
import { getSettings, saveSettings } from '@/lib/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const settings = await saveSettings({
      businessName: str(body.businessName),
      ownerName: str(body.ownerName),
      osekId: str(body.osekId),
      phone: str(body.phone),
      email: str(body.email),
      address: str(body.address),
      docPrefix: str(body.docPrefix),
    });
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'שגיאה' },
      { status: 500 },
    );
  }
}

function str(v: unknown): string | undefined {
  return v === undefined || v === null ? undefined : String(v).trim();
}
