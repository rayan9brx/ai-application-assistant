-- Traffic sources. Only the first page view of a visit (entry) carries the referring domain and
-- UTM tags; source is the group they fall into (Google, Reddit, Direct…, or the domain itself
-- for any other site), worked out by the backend when the view is recorded. Still no IP or cookie.
alter table public.page_views
    add column entry        boolean not null default false,
    add column utm_source   varchar(100),
    add column utm_campaign varchar(100),
    add column source       varchar(200);
create index page_views_entry_created_at_idx on public.page_views (created_at) where entry;
create index page_views_visitor_hash_idx on public.page_views (visitor_hash);

-- Where a user came from when they signed up: the source of their visit that day. Set once.
alter table public.profiles add column signup_source varchar(200);
