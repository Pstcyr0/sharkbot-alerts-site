import { NextRequest, NextResponse } from "next/server";
import { bridgeSecretValid } from "@/lib/telegram-bridge";
import { listTelegramRoster } from "@/lib/db";

const ACTIVE_STATUSES = new Set(["trialing", "active"]);

// Called periodically by the bot's access sweep: everyone who has ever
// linked Telegram, and whether they're currently paid up. The bot compares
// this against who it's actually let into the group and kicks anyone whose
// subscription has lapsed.
export async function GET(req: NextRequest) {
  if (!bridgeSecretValid(req)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const roster = await listTelegramRoster();
  return NextResponse.json({
    subscribers: roster.map((s) => ({
      telegramUserId: s.telegram_user_id,
      active: ACTIVE_STATUSES.has(s.subscription_status),
      subscriptionStatus: s.subscription_status,
      fullName: s.full_name,
      email: s.email,
    })),
  });
}
