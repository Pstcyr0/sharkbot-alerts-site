import { Pool } from "pg";

// A single shared pool, reused across requests (Next.js keeps this module
// warm between invocations on the same server instance).
declare global {
  // eslint-disable-next-line no-var
  var _sharkbotAlertsPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Add a Postgres plugin in Railway (or set it locally) before using the database."
    );
  }
  if (!global._sharkbotAlertsPool) {
    global._sharkbotAlertsPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Railway's internal Postgres doesn't need SSL; a public/external
      // connection string usually does. Toggle with PGSSL=true if needed.
      ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined,
    });
  }
  return global._sharkbotAlertsPool;
}

export type Subscriber = {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  date_of_birth: string | null;
  phone_number: string | null;
  marketing_consent: boolean;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: "none" | "trialing" | "active" | "past_due" | "canceled";
  created_at: string;
  updated_at: string;
};

export async function findSubscriberByEmail(email: string): Promise<Subscriber | null> {
  const { rows } = await getPool().query<Subscriber>(
    "select * from subscribers where email = $1",
    [email.toLowerCase().trim()]
  );
  return rows[0] ?? null;
}

export async function findSubscriberById(id: string): Promise<Subscriber | null> {
  const { rows } = await getPool().query<Subscriber>(
    "select * from subscribers where id = $1",
    [id]
  );
  return rows[0] ?? null;
}

export async function createSubscriber(
  email: string,
  passwordHash: string,
  fullName: string,
  dateOfBirth: string,
  phoneNumber: string | null = null,
  marketingConsent = false
): Promise<Subscriber> {
  const { rows } = await getPool().query<Subscriber>(
    `insert into subscribers (email, password_hash, full_name, date_of_birth, phone_number, marketing_consent)
     values ($1, $2, $3, $4, $5, $6) returning *`,
    [
      email.toLowerCase().trim(),
      passwordHash,
      fullName.trim(),
      dateOfBirth,
      phoneNumber ? phoneNumber.trim() : null,
      marketingConsent,
    ]
  );
  return rows[0];
}

// Every subscriber's contact info, newest first. Used only by the token-gated
// /api/admin/export route — never exposed to subscribers themselves.
export async function listSubscribersForExport(): Promise<
  Pick<
    Subscriber,
    | "id"
    | "email"
    | "full_name"
    | "phone_number"
    | "marketing_consent"
    | "subscription_status"
    | "created_at"
  >[]
> {
  const { rows } = await getPool().query(
    `select id, email, full_name, phone_number, marketing_consent, subscription_status, created_at
     from subscribers
     order by created_at desc`
  );
  return rows;
}

export async function setStripeCustomerId(id: string, stripeCustomerId: string): Promise<void> {
  await getPool().query(
    "update subscribers set stripe_customer_id = $2, updated_at = now() where id = $1",
    [id, stripeCustomerId]
  );
}

export async function updateSubscriptionByCustomerId(
  stripeCustomerId: string,
  fields: { stripe_subscription_id?: string | null; subscription_status?: string }
): Promise<void> {
  await getPool().query(
    `update subscribers
     set stripe_subscription_id = coalesce($2, stripe_subscription_id),
         subscription_status = coalesce($3, subscription_status),
         updated_at = now()
     where stripe_customer_id = $1`,
    [stripeCustomerId, fields.stripe_subscription_id ?? null, fields.subscription_status ?? null]
  );
}
