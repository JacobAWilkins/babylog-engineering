create function private.share(request jsonb) returns public.caregivers language plpgsql security definer
set search_path='' as $$
declare
 actor_id uuid := auth.uid();
 verb text := request->>'action';
 p text := request->>'baby_id';
 email_address text;
 member public.caregivers;
begin
 if actor_id is null or request - array['action','id','baby_id','name','role','email','permission'] <> '{}'
 then raise sqlstate '42501'; end if;
 if verb <> 'invite' then
   select baby_id into p from public.caregivers where id=(request->>'id')::uuid;
 end if;
 if p is null then raise sqlstate '42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p,31));
 if verb='accept' then
   select lower(email) into email_address from auth.users where id=actor_id and email_confirmed_at is not null;
   update public.caregivers set user_id=actor_id,status='active',accepted_at=now()
     where id=(request->>'id')::uuid and baby_id=p and status='pending' and email=email_address returning * into member;
 elsif private.level_for(p)>=3 then
   if verb='invite' then
     insert into public.caregivers(baby_id,email,name,role,permission,invited_by)
     values(p,lower(trim(request->>'email')),request->>'name',request->>'role',request->>'permission',actor_id)
     returning * into member;
   elsif verb in ('change','revoke') then
     update public.caregivers set
       permission=case when verb='change' then request->>'permission' else permission end,
       status=case when verb='revoke' then 'revoked' else status end
       where id=(request->>'id')::uuid and baby_id=p and status<>'revoked' returning * into member;
   end if;
 end if;
 if member.id is null then raise sqlstate '42501'; end if;
 return member;
end $$;
create function public.manage_caregiver(request jsonb) returns public.caregivers language sql security invoker
set search_path='' as $$ select private.share(request) $$;
revoke execute on function private.share,public.manage_caregiver from public,anon;
grant execute on function private.share,public.manage_caregiver to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('baby-photos','baby-photos',false,5242880,array['image/png','image/jpeg','image/webp']);

-- uploader UUID / profile ID / filename. Only the submitting actor can create
-- an object under their prefix. Owner or original uploader may remove it.
create function private.photo_access(path text, mode text) returns boolean language sql stable security definer
set search_path='' as $$
 select auth.uid() is not null
   and path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]{1,160}/[A-Za-z0-9_-]{1,160}[.](png|jpg|jpeg|webp)$'
   and case mode
     when 'read' then private.level_for(split_part(path,'/',2))>=1
     when 'write' then private.level_for(split_part(path,'/',2))>=2 and split_part(path,'/',1)=auth.uid()::text
     when 'delete' then private.level_for(split_part(path,'/',2))=4 or
       (private.level_for(split_part(path,'/',2))>=2 and split_part(path,'/',1)=auth.uid()::text)
     else false end
$$;
revoke execute on function private.photo_access from public,anon;
grant execute on function private.photo_access to authenticated;
create policy photos_read on storage.objects for select to authenticated
 using(bucket_id='baby-photos' and private.photo_access(name,'read'));
create policy photos_create on storage.objects for insert to authenticated
 with check(bucket_id='baby-photos' and private.photo_access(name,'write'));
create policy photos_update on storage.objects for update to authenticated
 using(bucket_id='baby-photos' and private.photo_access(name,'write'))
 with check(bucket_id='baby-photos' and private.photo_access(name,'write'));
create policy photos_delete on storage.objects for delete to authenticated
 using(bucket_id='baby-photos' and private.photo_access(name,'delete'));
