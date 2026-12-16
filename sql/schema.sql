-- Run this once against the Railway Postgres database (railway run psql $DATABASE_URL -f sql/schema.sql
-- or paste it into Railway's Query tab).

create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text not null default '',
  date_of_birth date,
  phone_number text,
  marketing_consent boolean not null default false,
  stripe_customer_id text,
  stripe_subscription_id text,
  subscription_status text not null default 'none', -- none | trialing | active | past_due | canceled
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Run these if the table already exists from an earlier version:
alter table subscribers add column if not exists full_name text not null default '';
alter table subscribers add column if not exists date_of_birth date;
alter table subscribers add column if not exists phone_number text;
alter table subscribers add column if not exists marketing_consent boolean not null default false;

create index if not exists subscribers_stripe_customer_id_idx on subscribers (stripe_customer_id);
