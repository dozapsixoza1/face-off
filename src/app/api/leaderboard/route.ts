import { NextResponse } from 'next/server';
import { getPlayers } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const players = await getPlayers();
  return NextResponse.json({
    players: players
      .filter((player) => player.verificationStatus === 'verified')
      .sort((a, b) => b.elo5v5 - a.elo5v5)
      .slice(0, 100)
      .map(({ telegramId, username, displayName, gameNick, elo5v5, elo2v2 }) => ({
        telegramId, username, displayName, gameNick, elo5v5, elo2v2,
      })),
  });
}
