create table if not exists public.signup_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_signup_otps_email_created_at
  on public.signup_otps (lower(email), created_at desc);

alter table public.signup_otps enable row level security;

-- Restrict signup_otps exclusively to service_role (zero anon/authenticated access).
revoke all on table public.signup_otps from public, anon, authenticated;
grant all on table public.signup_otps to service_role;

create or replace function public.is_email_registered(p_email text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists(
    select 1
    from auth.users
    where lower(email) = lower(p_email)
  );
$$;

revoke all on function public.is_email_registered(text) from public, anon, authenticated;
grant execute on function public.is_email_registered(text) to service_role;
