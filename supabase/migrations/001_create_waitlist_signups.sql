create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  voted_mascot text check (voted_mascot in ('squirrel', 'capybara')),
  selected_plan_interest text check (selected_plan_interest in ('monthly', 'annual')),
  created_at timestamptz not null default now()
);

alter table public.waitlist_signups enable row level security;

-- Lock table grants to INSERT-only for anon so client keys can never read emails.
revoke all on table public.waitlist_signups from anon, authenticated;
grant insert on table public.waitlist_signups to anon;

create policy "allow_anon_waitlist_insert"
  on public.waitlist_signups
  for insert
  to anon
  with check (
    char_length(trim(email)) > 3
    and position('@' in email) > 1
  );
