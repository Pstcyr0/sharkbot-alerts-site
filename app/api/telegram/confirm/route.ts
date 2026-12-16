import { NextRequest, NextResponse } from "next/server";
import { bridgeSecretValid } from "@/lib/telegram-bridge";
import { linkTelegramAccountByCode } from "@/lib/db";

const ACTIVE_STATUSES = new Set(["trialing", "active"]);

// Called by the bot when a subscriber DMs /start <code>. Links their
// Telegram user ID to the matching subscriber and tells the bot whether
// they're currently paid up, so the bot knows what to say back to them.
export async function POST(req: NextRequest) {
  if (!bridgeSecretValid(req)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const { code, telegramUserId, telegramUsername } = await req.json().catch(() => ({}));
  if (typeof code !== "string" || !code.trim()) {
    return NextResponse.json({ error: "Missing code." }, { status: 400 });
  }
  if (typeof telegramUserId !== "string" || !telegramUserId.trim()) {
    return NextResponse.json({ error: "Missing telegramUserId." }, { status: 400 });
  }

  const subscriber = await linkTelegramAccountByCode(
    code,
    telegramUserId.trim(),
    typeof telegramUsername === "string" ? telegramUsername.trim() : null
  );

  if (!subscriber) {
    return NextResponse.json({ ok: false, reason: "invalid_or_expired_code" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    fullName: subscriber.full_name,
    subscriptionActive: ACTIVE_STATUSES.has(subscriber.subscription_status),
    subscriptionStatus: subscriber.subscription_status,
  });
}
