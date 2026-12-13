import { get, put, list } from '@vercel/blob';

export type Player = {
  telegramId: number;
  username: string | null;
  displayName: string;
  gameNick: string | null;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  elo5v5: number;
  elo2v2: number;
  createdAt: string;
  updatedAt: string;
};

const pathFor = (telegramId: number) => `players/${telegramId}.json`;

export async function readPlayer(telegramId: number): Promise<Player | null> {
  const file = await get(pathFor(telegramId), { access: 'private' });
  if (!file || file.statusCode !== 200) return null;
  try {
    return JSON.parse(await new Response(file.stream).text()) as Player;
  } catch {
    return null;
  }
}

export async function writePlayer(player: Player): Promise<void> {
  await put(pathFor(player.telegramId), JSON.stringify(player), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export async function getPlayers(): Promise<Player[]> {
  const { blobs } = await list({ prefix: 'players/' });
  const players: Player[] = [];
  for (const blob of blobs) {
    const file = await get(blob.pathname, { access: 'private' });
    if (!file || file.statusCode !== 200) continue;
    try {
      players.push(JSON.parse(await new Response(file.stream).text()) as Player);
    } catch {
      // Ignore malformed records rather than breaking the leaderboard.
    }
  }
  return players;
}

export async function saveQueueEntry(mode: '2v2' | '5v5', telegramId: number, displayName: string) {
  const pathname = `queues/${mode}/${telegramId}.json`;
  await put(pathname, JSON.stringify({ mode, telegramId, displayName, joinedAt: new Date().toISOString() }), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export async function countQueue(mode: '2v2' | '5v5'): Promise<number> {
  const { blobs } = await list({ prefix: `queues/${mode}/` });
  return blobs.length;
}
