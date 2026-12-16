import { NextResponse } from "next/server";
import { getSessionSubscriberId } from "@/lib/auth";
import { findSubscriberById, getOrCreateTelegramLinkCode } from "@/lib/db";

// Subscriber-authenticated: called from the dashboard to get (or refresh)
// this subscriber's one-time Telegram linking code and deep link.
export async function POST() {
  const subscriberId = await getSessionSubscriberId();
  if (!subscriberId) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }
  const subscriber = await findSubscriberById(subscriberId);
  if (!subscriber) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  if (subscriber.telegram_user_id) {
    return NextResponse.json({ linked: true });
  }

  const code = await getOrCreateTelegramLinkCode(subscriberId);
  const botUsername = process.env.TELEGRAM_BOT_USERNAME;
  const deepLink = botUsername ? `https://t.me/${botUsername}?start=${code}` : null;

  return NextResponse.json({ linked: false, code, deepLink, botUsername: botUsername ?? null });
}
