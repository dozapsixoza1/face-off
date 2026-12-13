import { NextRequest,NextResponse } from 'next/server';
import { Bot,webhookCallback } from 'grammy';
export const runtime='nodejs';
const token=process.env.TELEGRAM_BOT_TOKEN; const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
export async function POST(req:NextRequest){
 if(!token)return NextResponse.json({error:'TELEGRAM_BOT_TOKEN is not configured'},{status:503});
 const supplied=req.headers.get('x-telegram-bot-api-secret-token');
 if(secret&&supplied!==secret)return NextResponse.json({error:'Unauthorized'},{status:401});
 const bot=new Bot(token);
 bot.command('start',async ctx=>ctx.reply('FACE-OFF — Standoff 2 competitive platform. Открой Mini App через кнопку меню бота.'));
 bot.command('verify',async ctx=>ctx.reply('Верификация игрового ника будет доступна после подключения базы и модерации.'));
 return webhookCallback(bot,'std/http')(req);
}
