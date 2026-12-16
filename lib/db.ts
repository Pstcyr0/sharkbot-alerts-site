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
  telegram_user_id: string | null;
  telegram_username: string | null;
  telegram_link_code: string | null;
  telegram_link_code_expires: string | null;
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

const TELEGRAM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I, less copy-paste confusion
const TELEGRAM_CODE_TTL_MINUTES = 30;

function randomTelegramCode(): string {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += TELEGRAM_CODE_ALPHABET[Math.floor(Math.random() * TELEGRAM_CODE_ALPHABET.length)];
  }
  return code;
}

// Returns a fresh one-time code to link this subscriber's Telegram account,
// reusing their current code if it's still valid instead of minting a new one
// on every page load (the dashboard calls this every render).
export async function getOrCreateTelegramLinkCode(subscriberId: string): Promise<string> {
  const { rows } = await getPool().query<{ telegram_link_code: string | null; telegram_link_code_expires: string | null }>(
    "select telegram_link_code, telegram_link_code_expires from subscribers where id = $1",
    [subscriberId]
  );
  const existing = rows[0];
  if (
    existing?.telegram_link_code &&
    existing.telegram_link_code_expires &&
    new Date(existing.telegram_link_code_expires).getTime() > Date.now()
  ) {
    return existing.telegram_link_code;
  }
  const code = randomTelegramCode();
  const expires = new Date(Date.now() + TELEGRAM_CODE_TTL_MINUTES * 60_000).toISOString();
  await getPool().query(
    "update subscribers set telegram_link_code = $2, telegram_link_code_expires = $3, updated_at = now() where id = $1",
    [subscriberId, code, expires]
  );
  return code;
}

// Called by the Telegram bot when someone DMs /start <code>. Consumes the
// code (one-time use) and records their Telegram account on the subscriber.
export async function linkTelegramAccountByCode(
  code: string,
  telegramUserId: string,
  telegramUsername: string | null
): Promise<Subscriber | null> {
  const { rows } = await getPool().query<Subscriber>(
    `update subscribers
     set telegram_user_id = $2,
         telegram_username = $3,
         telegram_link_code = null,
         telegram_link_code_expires = null,
         updated_at = now()
     where telegram_link_code = $1
       and telegram_link_code_expires > now()
     returning *`,
    [code.trim().toUpperCase(), telegramUserId, telegramUsername]
  );
  return rows[0] ?? null;
}

export async function findSubscriberByTelegramUserId(telegramUserId: string): Promise<Subscriber | null> {
  const { rows } = await getPool().query<Subscriber>(
    "select * from subscribers where telegram_user_id = $1",
    [telegramUserId]
  );
  return rows[0] ?? null;
}

// Every subscriber who has linked a Telegram account, with just enough to
// drive the bot's join-approval and periodic access sweep.
export async function listTelegramRoster(): Promise<
  Pick<Subscriber, "telegram_user_id" | "subscription_status" | "full_name" | "email">[]
> {
  const { rows } = await getPool().query(
    `select telegram_user_id, subscription_status, full_name, email
     from subscribers
     where telegram_user_id is not null`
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
