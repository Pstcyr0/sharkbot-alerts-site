import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

// Shared secret between this site and the Sharkbot Telegram bot
// (railway-monitor). The bot sends it as x-telegram-bridge-secret on every
// call to /api/telegram/*; this site never calls the bot, only the reverse.
export function bridgeSecretValid(req: NextRequest): boolean {
  const expected = process.env.TELEGRAM_BRIDGE_SECRET;
  if (!expected) return false;
  const provided = req.headers.get("x-telegram-bridge-secret") ?? "";
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
