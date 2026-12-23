-- All writes take the same transaction-scoped profile lock, including invitation changes.
create function private.mutate(command jsonb) returns jsonb language plpgsql security definer
set search_path='' as $$
declare
 actor_id uuid := auth.uid();
 op uuid := (command->>'operation_id')::uuid;
 kind text := command->>'resource';
 target text := command->>'target_id';
 profile_id text := command->>'baby_id';
 verb text := command->>'action';
 expected bigint := (command->>'expected_revision')::bigint;
 payload jsonb := command->'changes';
 fingerprint_value bytea := sha256(convert_to(command::text,'UTF8'));
 prior private.receipts;
 permissions int;
 owner_uid uuid;
 current_rev bigint;
 new_rev bigint;
 outcome jsonb;
 actual_children jsonb;
 b public.babies;
 a public.activities;
begin
 if actor_id is null then raise sqlstate '42501'; end if;
 if op is null or kind is null or kind not in ('babies','activities')
    or verb is null or verb not in ('create','update','delete')
    or profile_id is null or profile_id !~ '^[A-Za-z0-9_-]{1,160}$'
    or target is null or target !~ '^[A-Za-z0-9_-]{1,160}$'
    or (kind='babies' and target<>profile_id)
    or (verb='create')<>(expected is null)
    or command - array['operation_id','resource','target_id','baby_id','action','expected_revision','changes','expected_activities'] <> '{}'
    or (verb<>'delete' and jsonb_typeof(payload) is distinct from 'object')
    or (verb='delete' and coalesce(payload,'null') <> 'null')
 then raise sqlstate 'PT400' using message='invalid_command'; end if;

 perform pg_advisory_xact_lock(hashtextextended(profile_id, 31));
 permissions := private.level_for(profile_id);
 select owner_id into owner_uid from private.identities where resource='babies' and id=profile_id;
 if kind='babies' and verb='create' then
   if owner_uid is not null and owner_uid<>actor_id then raise sqlstate '42501'; end if;
   if owner_uid is not null and permissions=0 then raise sqlstate 'PT409' using message='profile_deleted'; end if;
 elsif kind='babies' and verb='delete' then
   if owner_uid is distinct from actor_id then raise sqlstate '42501'; end if;
 elsif permissions < (case when kind='babies' then 3 else 2 end) then
   raise sqlstate '42501';
 end if;

 -- A different profile can race on this actor's op ID. The unique constraint
 -- below rolls the whole losing transaction back, including its row changes.
 select * into prior from private.receipts where actor=actor_id and operation_id=op;
 if found then
   if prior.fingerprint<>fingerprint_value then raise sqlstate 'PT409' using message='operation_reuse'; end if;
   return prior.result;
 end if;

 if verb='create' then
   insert into private.identities values(kind,target,profile_id,coalesce(owner_uid,actor_id));
   new_rev := 1;
 else
   if kind='babies' then
     select revision into current_rev from public.babies where id=target for update;
   else
     select revision into current_rev from public.activities where id=target and baby_id=profile_id for update;
   end if;
   if current_rev is distinct from expected then raise sqlstate 'PT409' using message='revision_conflict'; end if;
   new_rev := current_rev + 1;
 end if;

 if verb='delete' then
   if kind='activities' then
     delete from public.activities where id=target and baby_id=profile_id;
   else
     select coalesce(jsonb_agg(jsonb_build_object('id',id,'version',revision)), '[]')
       into actual_children from public.activities where baby_id=profile_id;
     if jsonb_typeof(command->'expected_activities') is distinct from 'array'
       or not (actual_children @> (command->'expected_activities') and actual_children <@ (command->'expected_activities'))
       or jsonb_array_length(actual_children)<>jsonb_array_length(command->'expected_activities')
     then raise sqlstate 'PT409' using message='child_conflict'; end if;
     delete from public.babies where id=profile_id;
     insert into private.cleanup(profile) values(profile_id);
   end if;
 elsif kind='babies' then
   if payload - array['name','birth_date','gender','photo_url','pinned_activities','health_data','milestone_data'] <> '{}'
     then raise sqlstate 'PT400' using message='invalid_fields'; end if;
   if verb='update' then select * into b from public.babies where id=target; end if;
   b := jsonb_populate_record(b,payload);
   if verb='create' then
     insert into public.babies(id,user_id,name,birth_date,gender,photo_url,pinned_activities,health_data,milestone_data)
     values(target,actor_id,b.name,b.birth_date,b.gender,b.photo_url,coalesce(b.pinned_activities,'[]'),
       coalesce(b.health_data,'{}'),coalesce(b.milestone_data,'{}'));
   else
     update public.babies set name=b.name,birth_date=b.birth_date,gender=b.gender,photo_url=b.photo_url,
       pinned_activities=b.pinned_activities,health_data=b.health_data,milestone_data=b.milestone_data,
       revision=new_rev,updated_at=clock_timestamp() where id=target;
   end if;
 else
   if payload - array['type','date','time','duration','amount','notes','photos','logged_by','logged_at','data'] <> '{}'
     then raise sqlstate 'PT400' using message='invalid_fields'; end if;
   if verb='update' then select * into a from public.activities where id=target; end if;
   a := jsonb_populate_record(a,payload);
   if verb='create' then
     insert into public.activities(id,user_id,baby_id,type,date,time,duration,amount,notes,photos,logged_by,logged_at,data)
     values(target,actor_id,profile_id,a.type,a.date,a.time,a.duration,a.amount,a.notes,coalesce(a.photos,'[]'),
       a.logged_by,now(),coalesce(a.data,'{}'));
   else
     update public.activities set type=a.type,date=a.date,time=a.time,duration=a.duration,amount=a.amount,
       notes=a.notes,photos=a.photos,data=a.data,revision=new_rev,updated_at=clock_timestamp()
       where id=target and baby_id=profile_id;
   end if;
 end if;
 outcome := jsonb_build_object('operation_id',op,'resource',kind,'target_id',target,'revision',new_rev,'action',verb);
 insert into private.receipts(actor,operation_id,fingerprint,profile,result)
 values(actor_id,op,fingerprint_value,profile_id,outcome);
 return outcome;
exception when unique_violation then raise sqlstate 'PT409' using message='identity_conflict';
end $$;

create function public.apply_babylog_mutation(command jsonb) returns jsonb language sql security invoker
set search_path='' as $$ select private.mutate(command) $$;

create function public.delete_baby_if_current(command jsonb) returns jsonb language plpgsql security invoker
set search_path='' as $$
begin
 if command->>'resource' is distinct from 'babies' or command->>'action' is distinct from 'delete'
 then raise sqlstate 'PT400' using message='invalid_delete'; end if;
 return private.mutate(command);
end $$;

revoke execute on function private.mutate, public.apply_babylog_mutation, public.delete_baby_if_current from public,anon;
grant execute on function private.mutate, public.apply_babylog_mutation, public.delete_baby_if_current to authenticated;
