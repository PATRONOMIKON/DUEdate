-- Run this once in the Supabase SQL Editor before deploying DUEdate.
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- The service-role key is used only by server-side Vercel functions.
-- Never expose it in a VITE_ variable or browser bundle.
alter table public.users enable row level security;
