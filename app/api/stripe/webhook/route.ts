import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { setStripeCustomerId, updateSubscriptionByCustomerId } from "@/lib/db";

// Stripe needs the raw request body to verify the webhook signature, so this
// route must not run through Next's JSON body parser.
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 500 });
  }

  const rawBody = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Signature verification failed: ${message}` }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const subscriberId = session.client_reference_id;
      const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
      if (subscriberId && customerId) {
        await setStripeCustomerId(subscriberId, customerId);
        await updateSubscriptionByCustomerId(customerId, {
          stripe_subscription_id:
            typeof session.subscription === "string" ? session.subscription : session.subscription?.id,
          subscription_status: "trialing",
        });
      }
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      await updateSubscriptionByCustomerId(customerId, {
        stripe_subscription_id: subscription.id,
        subscription_status: subscription.status,
      });
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      await updateSubscriptionByCustomerId(customerId, {
        subscription_status: "canceled",
      });
      break;
    }

    default:
      // Other events are fine to ignore for now.
      break;
  }

  return NextResponse.json({ received: true });
}
