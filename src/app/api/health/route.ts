import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'FACE-OFF FACEIT',
    storage: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  });
}
