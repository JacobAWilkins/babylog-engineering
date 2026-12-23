-- Disposable clean install, not an ALTER script for an existing deployment.
create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
alter default privileges in schema private revoke execute on functions from public;

create table public.babies (
 id text primary key check (id ~ '^[A-Za-z0-9_-]{1,160}$'),
 user_id uuid not null references auth.users(id),
 name text not null check (length(trim(name)) between 1 and 200),
 birth_date date, gender text, photo_url jsonb,
 pinned_activities jsonb not null default '[]' check (jsonb_typeof(pinned_activities)='array'),
 health_data jsonb not null default '{}' check (jsonb_typeof(health_data)='object'),
 milestone_data jsonb not null default '{}' check (jsonb_typeof(milestone_data)='object'),
 revision bigint not null default 1 check (revision between 1 and 9007199254740991),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index babies_owner on public.babies(user_id,created_at);

create table public.activities (
 id text primary key check (id ~ '^[A-Za-z0-9_-]{1,160}$'),
 baby_id text not null references public.babies on delete cascade,
 user_id uuid not null references auth.users(id),
 type text not null check (length(trim(type)) between 1 and 100),
 date date not null, time text not null check (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$'),
 duration numeric check (duration>=0), amount numeric, notes text,
 photos jsonb not null default '[]' check (jsonb_typeof(photos)='array'),
 data jsonb not null default '{}' check (jsonb_typeof(data)='object'),
 logged_by text, logged_at timestamptz,
 revision bigint not null default 1 check (revision between 1 and 9007199254740991),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index activities_profile on public.activities(baby_id,date desc,id);
create index activities_author on public.activities(user_id);

create table public.caregivers (
 id uuid primary key default gen_random_uuid(),
 baby_id text not null references public.babies on delete cascade,
 user_id uuid references auth.users(id),
 email text not null check (email=lower(trim(email)) and position('@' in email)>1),
 name text not null, role text not null,
 permission text not null check(permission in ('view_only','edit','admin')),
 status text not null default 'pending' check(status in ('pending','active','revoked')),
 invited_by uuid not null references auth.users(id), invited_at timestamptz not null default now(),
 accepted_at timestamptz, created_at timestamptz not null default now(),
 check (status <> 'active' or user_id is not null)
);
create unique index current_email on public.caregivers(baby_id,email) where status <> 'revoked';
create unique index current_member on public.caregivers(user_id,baby_id) where status='active';
create index invitation_inbox on public.caregivers(email,status);
create index caregiver_profile on public.caregivers(baby_id);
create index inviter on public.caregivers(invited_by);
create index member_history on public.caregivers(user_id);
create table public.user_data (user_id uuid primary key references auth.users(id), data jsonb not null);

-- A durable reservation is retained even after a row has been deleted.
create table private.identities (
 resource text not null, id text not null, profile text not null, owner_id uuid not null,
 primary key(resource,id)
);
create table private.receipts (
 actor uuid not null, operation_id uuid not null, fingerprint bytea not null,
 profile text not null, result jsonb not null, created_at timestamptz not null default now(),
 primary key(actor,operation_id)
);
create table private.cleanup (
 profile text primary key, requested_at timestamptz not null default now()
);
alter table private.identities enable row level security;
alter table private.receipts enable row level security;
alter table private.cleanup enable row level security;
revoke all on all tables in schema private from public,anon,authenticated;

-- No user-supplied identity and no policy recursion. All lookups are profile scoped.
create function private.level_for(p text) returns int language sql stable security definer
set search_path='' as $$
 select coalesce((select case when b.user_id=auth.uid() then 4
   when c.permission='admin' then 3 when c.permission='edit' then 2
   when c.permission='view_only' then 1 else 0 end
 from public.babies b left join public.caregivers c on c.baby_id=b.id
 and c.user_id=auth.uid() and c.status='active' where b.id=p),0)
$$;
revoke all on function private.level_for from public,anon;
grant execute on function private.level_for to authenticated;

alter table public.babies enable row level security;
alter table public.activities enable row level security;
alter table public.caregivers enable row level security;
alter table public.user_data enable row level security;
revoke all on public.babies,public.activities,public.caregivers,public.user_data from public,anon,authenticated;
grant select on public.babies,public.activities,public.caregivers,public.user_data to authenticated;
create policy profiles_read on public.babies for select to authenticated using (private.level_for(id)>0);
create policy records_read on public.activities for select to authenticated using (private.level_for(baby_id)>0);
create function private.confirmed_email() returns text language sql stable security definer
set search_path='' as $$
 select lower(email) from auth.users where id=auth.uid() and email_confirmed_at is not null
$$;
revoke execute on function private.confirmed_email from public,anon;
grant execute on function private.confirmed_email to authenticated;
create policy members_read on public.caregivers for select to authenticated using (
 private.level_for(baby_id)>=3 or (status='active' and user_id=(select auth.uid()))
 or (status='pending' and email=(select private.confirmed_email()))
);
create policy own_backup on public.user_data for select to authenticated using (user_id=(select auth.uid()));
alter publication supabase_realtime add table public.babies,public.activities,public.caregivers;
