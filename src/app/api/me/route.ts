import { NextResponse } from 'next/server';
import { getTelegramUser } from '@/lib/telegram-auth';
import { readPlayer, writePlayer, type Player } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const telegram = getTelegramUser(request);
  if (!telegram) return NextResponse.json({ error: 'Telegram authentication failed. Open this app from its Telegram bot.' }, { status: 401 });
  const player = await readPlayer(telegram.id);
  return NextResponse.json({ player });
}

export async function POST(request: Request) {
  const telegram = getTelegramUser(request);
  if (!telegram) return NextResponse.json({ error: 'Telegram authentication failed.' }, { status: 401 });

  let body: { gameNick?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const gameNick = typeof body.gameNick === 'string' ? body.gameNick.trim() : '';
  if (gameNick.length < 2 || gameNick.length > 32) {
    return NextResponse.json({ error: 'Игровой ник должен содержать от 2 до 32 символов.' }, { status: 400 });
  }

  const current = await readPlayer(telegram.id);
  const now = new Date().toISOString();
  const player: Player = {
    telegramId: telegram.id,
    username: telegram.username || null,
    displayName: [telegram.first_name, telegram.last_name].filter(Boolean).join(' '),
    gameNick,
    verificationStatus: current?.verificationStatus === 'verified' ? 'verified' : 'pending',
    elo5v5: current?.elo5v5 ?? 1000,
    elo2v2: current?.elo2v2 ?? 1000,
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  };
  await writePlayer(player);
  return NextResponse.json({ player, message: 'Заявка на проверку ника отправлена.' });
}
