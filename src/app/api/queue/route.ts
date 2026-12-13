import { NextResponse } from 'next/server';
import { getTelegramUser } from '@/lib/telegram-auth';
import { readPlayer, saveQueueEntry, countQueue } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const telegram = getTelegramUser(request);
  if (!telegram) return NextResponse.json({ error: 'Открой Mini App через Telegram-бота.' }, { status: 401 });
  let body: { mode?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  if (body.mode !== '2v2' && body.mode !== '5v5') return NextResponse.json({ error: 'Неизвестный режим.' }, { status: 400 });

  const player = await readPlayer(telegram.id);
  if (!player || player.verificationStatus !== 'verified') {
    return NextResponse.json({ error: 'Сначала нужно подтвердить игровой ник Standoff 2.' }, { status: 403 });
  }
  await saveQueueEntry(body.mode, telegram.id, player.gameNick || player.displayName);
  const waiting = await countQueue(body.mode);
  return NextResponse.json({
    status: 'queued',
    mode: body.mode,
    waiting,
    message: 'Ты добавлен в очередь. Подбор команд будет активирован после настройки капитанов и подтверждения результатов.',
  });
}
