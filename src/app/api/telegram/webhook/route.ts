import { NextRequest, NextResponse } from 'next/server';
import { Bot, InlineKeyboard, webhookCallback } from 'grammy';

export const runtime = 'nodejs';
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://face-off-faceit.vercel.app';

export async function POST(req: NextRequest) {
  if (!token) return NextResponse.json({ error: 'TELEGRAM_BOT_TOKEN is not configured' }, { status: 503 });
  const supplied = req.headers.get('x-telegram-bot-api-secret-token');
  if (secret && supplied !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const bot = new Bot(token);
  bot.command('start', async (ctx) => {
    const keyboard = new InlineKeyboard().webApp('OPEN FACE-OFF', appUrl);
    await ctx.reply(
      'FACE-OFF FACEIT — соревновательная платформа Standoff 2.\n\nОткрой Mini App, зарегистрируй игровой ник и следи за рейтингом.',
      { reply_markup: keyboard },
    );
  });
  bot.command('help', async (ctx) => ctx.reply('Нажми /start, чтобы открыть FACE-OFF. Поддержка и правила появятся в приложении.'));
  return webhookCallback(bot, 'std/http')(req);
}
