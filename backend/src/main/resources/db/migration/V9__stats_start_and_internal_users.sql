-- Admin dashboard reset and internal accounts. Nothing is deleted: the dashboard only counts
-- data created after stats_start_at and leaves out everything by internal accounts.

-- Exactly one row (id is always true). "Reset stats" moves stats_start_at to the current time.
create table public.admin_settings (
    id             boolean primary key default true check (id),
    stats_start_at timestamptz not null default now(),
    updated_at     timestamptz not null default now()
);
insert into public.admin_settings (id, stats_start_at) values (true, now());
alter table public.admin_settings enable row level security;

-- Team and test accounts, set from the admin users table. Admins always count as internal,
-- whatever this flag says.
alter table public.profiles add column is_internal boolean not null default false;
