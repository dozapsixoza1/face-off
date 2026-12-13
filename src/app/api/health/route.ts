import { NextResponse } from 'next/server';
import { checkDatabase } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  let database = false;
  try {
    database = await checkDatabase();
  } catch {
    database = false;
  }

  return NextResponse.json({
    ok: database,
    service: 'FACE-OFF FACEIT',
    database: database ? 'connected' : 'unavailable',
    telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  }, { status: database ? 200 : 503 });
}
