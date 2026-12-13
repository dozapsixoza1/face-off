import { neon } from '@neondatabase/serverless';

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

type PlayerRow = {
  telegram_id: string | number;
  telegram_username: string | null;
  display_name: string;
  game_nick: string | null;
  verification_status: Player['verificationStatus'];
  elo_5v5: number;
  elo_2v2: number;
  created_at: Date | string;
  updated_at: Date | string;
};

let schemaReady: Promise<void> | null = null;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing. Connect Neon to the Vercel project.');
  return neon(url);
}

async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = db();
      await sql`CREATE TABLE IF NOT EXISTS players (
        telegram_id BIGINT PRIMARY KEY,
        telegram_username TEXT,
        display_name TEXT NOT NULL,
        game_nick TEXT,
        verification_status TEXT NOT NULL DEFAULT 'unverified'
          CHECK (verification_status IN ('unverified','pending','verified','rejected')),
        elo_5v5 INTEGER NOT NULL DEFAULT 1000,
        elo_2v2 INTEGER NOT NULL DEFAULT 1000,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS queue_entries (
        id BIGSERIAL PRIMARY KEY,
        mode TEXT NOT NULL CHECK (mode IN ('2v2','5v5')),
        telegram_id BIGINT NOT NULL REFERENCES players(telegram_id) ON DELETE CASCADE,
        display_name TEXT NOT NULL,
        joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (mode, telegram_id)
      )`;
      await sql`CREATE INDEX IF NOT EXISTS queue_entries_mode_joined_idx ON queue_entries(mode, joined_at)`;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function mapPlayer(row: PlayerRow): Player {
  return {
    telegramId: Number(row.telegram_id),
    username: row.telegram_username,
    displayName: row.display_name,
    gameNick: row.game_nick,
    verificationStatus: row.verification_status,
    elo5v5: row.elo_5v5,
    elo2v2: row.elo_2v2,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function readPlayer(telegramId: number): Promise<Player | null> {
  await ensureSchema();
  const sql = db();
  const rows = await sql`SELECT telegram_id, telegram_username, display_name, game_nick,
    verification_status, elo_5v5, elo_2v2, created_at, updated_at
    FROM players WHERE telegram_id = ${telegramId} LIMIT 1` as PlayerRow[];
  return rows[0] ? mapPlayer(rows[0]) : null;
}

export async function writePlayer(player: Player): Promise<void> {
  await ensureSchema();
  const sql = db();
  await sql`INSERT INTO players (
    telegram_id, telegram_username, display_name, game_nick, verification_status,
    elo_5v5, elo_2v2, created_at, updated_at
  ) VALUES (
    ${player.telegramId}, ${player.username}, ${player.displayName}, ${player.gameNick},
    ${player.verificationStatus}, ${player.elo5v5}, ${player.elo2v2},
    ${player.createdAt}, ${player.updatedAt}
  ) ON CONFLICT (telegram_id) DO UPDATE SET
    telegram_username = EXCLUDED.telegram_username,
    display_name = EXCLUDED.display_name,
    game_nick = EXCLUDED.game_nick,
    verification_status = EXCLUDED.verification_status,
    elo_5v5 = EXCLUDED.elo_5v5,
    elo_2v2 = EXCLUDED.elo_2v2,
    updated_at = EXCLUDED.updated_at`;
}

export async function getPlayers(): Promise<Player[]> {
  await ensureSchema();
  const sql = db();
  const rows = await sql`SELECT telegram_id, telegram_username, display_name, game_nick,
    verification_status, elo_5v5, elo_2v2, created_at, updated_at
    FROM players ORDER BY elo_5v5 DESC LIMIT 100` as PlayerRow[];
  return rows.map(mapPlayer);
}

export async function saveQueueEntry(mode: '2v2' | '5v5', telegramId: number, displayName: string) {
  await ensureSchema();
  const sql = db();
  await sql`INSERT INTO queue_entries (mode, telegram_id, display_name)
    VALUES (${mode}, ${telegramId}, ${displayName})
    ON CONFLICT (mode, telegram_id) DO UPDATE SET joined_at = NOW(), display_name = EXCLUDED.display_name`;
}

export async function countQueue(mode: '2v2' | '5v5'): Promise<number> {
  await ensureSchema();
  const sql = db();
  const rows = await sql`SELECT COUNT(*)::int AS count FROM queue_entries WHERE mode = ${mode}` as { count: number }[];
  return rows[0]?.count ?? 0;
}


export async function checkDatabase(): Promise<boolean> {
  await ensureSchema();
  const sql = db();
  const rows = await sql`SELECT 1 AS ok` as { ok: number }[];
  return Number(rows[0]?.ok) === 1;
}
