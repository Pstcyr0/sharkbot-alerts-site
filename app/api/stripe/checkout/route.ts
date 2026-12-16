import { NextResponse } from "next/server";
import { getSessionSubscriberId } from "@/lib/auth";
import { findSubscriberById } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export async function POST() {
  const subscriberId = await getSessionSubscriberId();
  if (!subscriberId) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }

  const subscriber = await findSubscriberById(subscriberId);
  if (!subscriber) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (!process.env.STRIPE_PRICE_ID) {
    return NextResponse.json({ error: "STRIPE_PRICE_ID is not configured." }, { status: 500 });
  }

  const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    subscription_data: {
      trial_period_days: 7,
      metadata: { subscriberId: subscriber.id },
    },
    client_reference_id: subscriber.id,
    customer_email: subscriber.stripe_customer_id ? undefined : subscriber.email,
    customer: subscriber.stripe_customer_id ?? undefined,
    success_url: `${siteUrl}/dashboard?checkout=success`,
    cancel_url: `${siteUrl}/signup?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
