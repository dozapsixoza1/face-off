import { NextResponse } from 'next/server';
import { getTelegramUser } from '@/lib/telegram-auth';
import { getPlayers, readPlayer, writePlayer } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAdmin(id: number) {
  const allowed = (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return allowed.includes(String(id));
}

export async function GET(request: Request) {
  const telegram = getTelegramUser(request);
  if (!telegram || !isAdmin(telegram.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const players = await getPlayers();
  return NextResponse.json({
    pending: players
      .filter((player) => player.verificationStatus === 'pending')
      .map(({ telegramId, displayName, username, gameNick, createdAt }) => ({
        telegramId, displayName, username, gameNick, createdAt,
      })),
  });
}

export async function POST(request: Request) {
  const telegram = getTelegramUser(request);
  if (!telegram || !isAdmin(telegram.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: { telegramId?: number; decision?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  if (!Number.isSafeInteger(body.telegramId) || (body.decision !== 'approve' && body.decision !== 'reject')) {
    return NextResponse.json({ error: 'Invalid moderation request.' }, { status: 400 });
  }
  const player = await readPlayer(body.telegramId as number);
  if (!player) return NextResponse.json({ error: 'Player not found.' }, { status: 404 });

  player.verificationStatus = body.decision === 'approve' ? 'verified' : 'rejected';
  player.updatedAt = new Date().toISOString();
  await writePlayer(player);
  return NextResponse.json({ ok: true, verificationStatus: player.verificationStatus });
}
