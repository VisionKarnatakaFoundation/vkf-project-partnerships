-- Run this SQL in your Supabase SQL Editor (https://supabase.com/dashboard/project/<YOUR_SUPABASE_ID>/sql)
-- Creates the donations table for VKF Project Partnerships.

create extension if not exists pgcrypto;

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),

  -- Selected project details
  project_id integer not null,
  project_code text not null,
  project_title text not null,
  project_name text not null,
  project_theme text not null,
  project_theme_label text not null,

  -- Contribution amount and proposed 80/10/10 allocation
  amount_inr numeric(12, 2) not null check (amount_inr >= 1000),
  amount_paise bigint not null check (amount_paise >= 100000),
  currency text not null default 'INR',
  allocation_direct_inr numeric(12, 2) not null,
  allocation_coordination_inr numeric(12, 2) not null,
  allocation_opex_inr numeric(12, 2) not null,

  -- Razorpay order & payment verification
  razorpay_order_id text unique not null,
  razorpay_payment_id text unique,
  razorpay_signature text,
  payment_mode text not null default 'razorpay',
  payment_status text not null default 'created' check (payment_status in ('created', 'paid', 'failed')),

  -- Post-payment donor details submitted via popup
  donor_name text,
  donor_phone text,
  donor_email text,
  company_name text,

  paid_at timestamptz,
  donor_details_submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_donations_project_id on public.donations (project_id);
create index if not exists idx_donations_payment_status on public.donations (payment_status);
create index if not exists idx_donations_created_at on public.donations (created_at desc);

-- Keep updated_at automatically current on updates
create or replace function public.set_donations_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_donations_updated_at on public.donations;
create trigger trg_donations_updated_at
before update on public.donations
for each row
execute function public.set_donations_updated_at();

-- Enable Row Level Security and lock down public/anon/authenticated access
alter table public.donations enable row level security;
revoke all on table public.donations from anon, authenticated, public;

-- Ensure the server's service_role has table privileges
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.donations to service_role;
