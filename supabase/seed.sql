-- Only for the isolated test stack. Never install this fixture on a shared database.
do $$
declare
 i int := 0;
 label text;
 uid uuid;
 address text;
begin
 foreach label in array array['owner','editor','second','viewer','pending','other','revoked','admin'] loop
   i := i+1;
   uid := ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid;
   address := label||'@example.test';
   insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
     raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,
     recovery_token,email_change_token_new,email_change)
   values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',address,
     extensions.crypt('fictional-local-3',extensions.gen_salt('bf',6)),now(),
     '{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
   insert into auth.identities(id,provider_id,user_id,identity_data,provider,created_at,updated_at)
   values(uid,uid::text,uid,jsonb_build_object('sub',uid::text,'email',address,'email_verified',true),'email',now(),now());
 end loop;
end $$;
insert into public.babies(id,user_id,name) values('robin','00000000-0000-4000-8000-000000000001','Fictional Robin');
insert into private.identities select 'babies',id,id,user_id from public.babies;
insert into public.user_data select user_id,'{"babyName":"Fixture"}' from public.babies;
insert into public.caregivers(id,baby_id,user_id,email,name,role,permission,status,invited_by)
select u.id,'robin',case when email <> 'pending@example.test' then u.id end,email,
 split_part(email,'@',1),'Other',
 case split_part(email,'@',1) when 'admin' then 'admin' when 'viewer' then 'view_only' else 'edit' end,
 case split_part(email,'@',1) when 'pending' then 'pending' when 'revoked' then 'revoked' else 'active' end,b.user_id
from auth.users u cross join public.babies b where email not in ('owner@example.test','other@example.test');
-- A fault in the final insert must roll back the preceding mutations.
create function private.fixture_fault() returns trigger language plpgsql set search_path='' as $$
begin
 if new.operation_id='ffffffff-ffff-4fff-8fff-ffffffffffff' then
   raise sqlstate 'PT500' using message='fixture_rollback';
 end if;
 return new;
end $$;
create trigger inject_failure before insert on private.receipts for each row execute function private.fixture_fault();

-- Separate non-owner verifier. No app table privileges or API access.
do $$ begin
 if not exists(select from pg_roles where rolname='babylog_probe') then
   create role babylog_probe login noinherit password 'probe-local-only';
 end if;
end $$;
create view private.proof as
 select actor,operation_id,profile,result from private.receipts;
create view private.jobs as
 select c.profile, (select count(*)::int from storage.objects o
   where o.bucket_id='baby-photos' and split_part(o.name,'/',2)=c.profile) as remaining
 from private.cleanup c;
grant usage on schema private to babylog_probe;
grant select on private.proof,private.jobs to babylog_probe;
