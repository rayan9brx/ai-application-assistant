-- Job applications tracked on the dashboard. One row is created when a tailored CV is saved;
-- users can also add rows by hand. Rows go with the account (profiles cascade) and survive the CV
-- (cv_id is cleared when the CV is deleted).

create table public.applications (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references public.profiles (id) on delete cascade,
    cv_id      uuid references public.cvs (id) on delete set null,
    company    varchar(120),
    position   varchar(160),
    location   varchar(120),
    work_mode  varchar(20) check (work_mode in ('On-site', 'Hybrid', 'Remote')),
    job_type   varchar(20) check (job_type in ('Full-time', 'Part-time', 'Werkstudent', 'Internship', 'Mini-job')),
    job_url    varchar(1000),
    date       date not null default current_date,
    status     varchar(20) not null default 'Tailored'
               check (status in ('Tailored', 'Applied', 'Interview', 'Offer', 'Rejected', 'No response')),
    notes      text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index applications_user_id_date_idx on public.applications (user_id, date desc);
create index applications_cv_id_idx on public.applications (cv_id);

-- The backend filters by user id itself; RLS also limits Supabase's Data API to the owner's rows.
alter table public.applications enable row level security;
create policy "Users manage their own applications" on public.applications
    for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
