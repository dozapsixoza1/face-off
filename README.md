# FACE-OFF FACEIT — Standoff 2 Mini App starter

Dark Telegram Mini App starter for FACE-OFF. This is the first code foundation, not a production-ready matchmaking service.

## Included
- Responsive black/orange Mini App interface
- Telegram WebApp detection and expansion
- 5v5 / 2v2 mode selection UI
- Demo leaderboard, profile and verification request UI
- Next.js health route and Telegram webhook starter
- PostgreSQL schema for players, verification codes, matches, match players and reports

## Run locally
1. Node.js 20+
2. npm install
3. Copy .env.example to .env.local and fill values
4. npm run dev

## Database
Run supabase/schema.sql in your PostgreSQL SQL editor. Keep the service-role key server-only.

## Environment
NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_APP_URL, ADMIN_TELEGRAM_IDS.

## Integration limits
Standoff 2 does not expose a documented public API here for a Telegram bot to join matches, read in-game chat, or create private rooms. Account ownership should initially use moderator-reviewed evidence. Captains create custom rooms in-game and submit room details in the app.

## Before production
- Verify Telegram initData server-side on every authenticated API request.
- Implement server-only DB access and authorization.
- Add atomic matchmaking, balanced teams, transactional ELO and disputes.
- Hash and expire one-time verification codes.
- Add RLS policies before browser-side database access.
