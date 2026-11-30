-- Run in the Supabase SQL editor for the project's event announcement backend.
-- These tables are accessed by Vercel serverless functions using the service-role key.

create table if not exists public.cc_events (
  id text primary key,
  title text not null,
  event_type text not null check (event_type in ('Booth', 'Pop-up', 'Cook-off')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  time_zone text not null default 'America/Chicago',
  venue text not null,
  address text not null,
  city text not null,
  region text not null default 'AL',
  description text not null default '',
  ticket_url text,
  published boolean not null default false,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cc_events_upcoming_idx
  on public.cc_events (starts_at)
  where published = true;

create table if not exists public.cc_push_subscriptions (
  endpoint text primary key,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cc_events enable row level security;
alter table public.cc_push_subscriptions enable row level security;

-- Do not add anon/authenticated policies: the app reads and writes through Vercel API routes.
