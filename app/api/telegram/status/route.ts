import { NextRequest, NextResponse } from "next/server";
import { bridgeSecretValid } from "@/lib/telegram-bridge";
import { findSubscriberByTelegramUserId } from "@/lib/db";

const ACTIVE_STATUSES = new Set(["trialing", "active"]);

// Called by the bot at the moment someone requests to join the group, to
// decide whether to approve or decline the join request.
export async function GET(req: NextRequest) {
  if (!bridgeSecretValid(req)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }
  const telegramUserId = req.nextUrl.searchParams.get("telegramUserId");
  if (!telegramUserId) {
    return NextResponse.json({ error: "Missing telegramUserId." }, { status: 400 });
  }

  const subscriber = await findSubscriberByTelegramUserId(telegramUserId);
  if (!subscriber) {
    return NextResponse.json({ linked: false, active: false });
  }
  return NextResponse.json({
    linked: true,
    active: ACTIVE_STATUSES.has(subscriber.subscription_status),
    subscriptionStatus: subscriber.subscription_status,
    fullName: subscriber.full_name,
  });
}
