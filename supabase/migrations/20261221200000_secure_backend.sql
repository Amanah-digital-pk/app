-- Phase 2C: trusted Edge connection, with no password or reviewer seed in SQL.
create role amanah_edge login noinherit nobypassrls;
grant usage on schema private to amanah_edge;

create table private.reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default false,
  assigned_at timestamptz not null default now()
);
alter table private.reviewers enable row level security;
revoke all on private.reviewers from public, anon, authenticated, service_role, amanah_edge;
revoke all on private.account_roles, private.provider_applications from service_role;

-- Rejection and approval revocation must remain possible after contact loss.
-- Submission, resubmission, promotion and non-rejection submitted_at edits
-- retain the existing Auth confirmation gate.
create or replace function private.require_confirmed_contact_for_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare needs_confirmation boolean;
begin
  if tg_op = 'INSERT' then
    needs_confirmation := new.state <> 'draft';
  else
    if (old.state = 'draft' and new.state not in ('draft','pending'))
       or (old.state = 'pending' and new.state not in ('pending','approved','rejected'))
       or (old.state = 'approved' and new.state not in ('approved','rejected'))
       or (old.state = 'rejected' and new.state not in ('rejected','pending')) then
      raise exception 'Invalid provider application transition';
    end if;
    if new.state = 'rejected' and
       new.submitted_at is distinct from old.submitted_at then
      raise exception 'Provider submission requires confirmed email and Pakistan mobile';
    end if;
    needs_confirmation := new.state not in ('draft','rejected') and (
      new.state is distinct from old.state
      or new.submitted_at is distinct from old.submitted_at
    );
  end if;

  if needs_confirmation and not exists (
    select 1 from auth.users u join private.account_roles r on r.user_id = u.id
    where u.id = new.provider_id and r.role = 'provider'
      and u.email_confirmed_at is not null and u.phone_confirmed_at is not null
      and u.phone ~ '^\+923[0-9]{9}$'
  ) then
    raise exception 'Provider submission requires confirmed email and Pakistan mobile';
  end if;
  return new;
end;
$$;

create function private.assert_active_reviewer(p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from private.reviewers r join auth.users u on u.id = r.user_id
    where r.user_id = p_actor and r.active and u.email_confirmed_at is not null
    for share of r
  ) then
    raise exception 'Active reviewer required';
  end if;
end;
$$;

create function private.assert_provider(p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from private.account_roles r join auth.users u on u.id = r.user_id
    where r.user_id = p_actor and r.role = 'provider'
      and u.email_confirmed_at is not null
  ) then
    raise exception 'Confirmed provider role required';
  end if;
end;
$$;

create function private.set_account_role(
  p_actor uuid, p_subject uuid, p_role text, p_enabled boolean
) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_active_reviewer(p_actor);
  if p_role not in ('customer','provider') or p_role is null or p_enabled is null then
    raise exception 'Invalid role operation';
  end if;
  if p_enabled then
    if not exists (select 1 from auth.users u where u.id = p_subject
                   and u.email_confirmed_at is not null) then
      raise exception 'Role assignment requires confirmed email';
    end if;
    insert into private.account_roles(user_id,role) values (p_subject,p_role)
      on conflict (user_id,role) do nothing;
  else
    delete from private.account_roles where user_id = p_subject and role = p_role;
    if p_role = 'provider' then
      update public.professional_profiles set publication_status = 'suspended',
        updated_at = now()
      where provider_id = p_subject and publication_status = 'published';
    end if;
  end if;
end;
$$;

create function private.get_own_application(p_actor uuid)
returns table(proposed_name text, proposed_bio text, state text,
              submitted_at timestamptz, reviewed_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_provider(p_actor);
  return query select a.proposed_name,a.proposed_bio,a.state,a.submitted_at,a.reviewed_at
    from private.provider_applications a where a.provider_id = p_actor;
end;
$$;

create function private.save_application_draft(
  p_actor uuid, p_name text, p_bio text
) returns void language plpgsql security definer set search_path = '' as $$
declare saved_state text;
begin
  perform private.assert_provider(p_actor);
  insert into private.provider_applications as a
    (provider_id,proposed_name,proposed_bio)
    values (p_actor,p_name,p_bio)
  on conflict (provider_id) do update
    set proposed_name = excluded.proposed_name,
        proposed_bio = excluded.proposed_bio, updated_at = now()
    where a.state in ('draft','rejected')
  returning a.state into saved_state;
  if saved_state is null then
    raise exception 'Only draft or rejected applications can be edited';
  end if;
end;
$$;

create function private.submit_application(p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare changed_id uuid;
begin
  perform private.assert_provider(p_actor);
  update private.provider_applications a
     set state = 'pending', submitted_at = now(), reviewed_at = null,
         reviewer_id = null, updated_at = now()
   where a.provider_id = p_actor and a.state in ('draft','rejected')
   returning a.provider_id into changed_id;
  if changed_id is null then
    raise exception 'Only draft or rejected applications can be submitted';
  end if;
end;
$$;

create function private.review_queue(p_actor uuid)
returns table(provider_id uuid, proposed_name text, proposed_bio text,
              state text, submitted_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_active_reviewer(p_actor);
  return query select a.provider_id,a.proposed_name,a.proposed_bio,a.state,a.submitted_at
    from private.provider_applications a where a.state in ('pending','approved')
    order by a.submitted_at,a.provider_id;
end;
$$;

create function private.decide_application(
  p_actor uuid, p_provider uuid, p_decision text
) returns void language plpgsql security definer set search_path = '' as $$
declare changed_id uuid;
begin
  perform private.assert_active_reviewer(p_actor);
  if p_decision = 'approve' then
    update private.provider_applications a
       set state = 'approved', reviewed_at = now(), reviewer_id = p_actor,
           updated_at = now()
     where a.provider_id = p_provider and a.state = 'pending'
     returning a.provider_id into changed_id;
  elsif p_decision in ('reject','revoke') then
    update private.provider_applications a
       set state = 'rejected', reviewed_at = now(), reviewer_id = p_actor,
           updated_at = now()
     where a.provider_id = p_provider
       and a.state = case when p_decision = 'reject' then 'pending' else 'approved' end
     returning a.provider_id into changed_id;
    if changed_id is not null then
      update public.professional_profiles set publication_status = 'suspended',
        updated_at = now()
      where provider_id = p_provider and publication_status = 'published';
    end if;
  else
    raise exception 'Invalid review decision';
  end if;
  if changed_id is null then
    raise exception 'Invalid review transition';
  end if;
end;
$$;

create function private.publish_profile(p_actor uuid, p_provider uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare app_name text; app_bio text;
begin
  perform private.assert_active_reviewer(p_actor);
  select a.proposed_name,a.proposed_bio into app_name,app_bio
    from private.provider_applications a
    join private.account_roles r on r.user_id = a.provider_id and r.role = 'provider'
    join auth.users u on u.id = a.provider_id
   where a.provider_id = p_provider and a.state = 'approved'
     and u.email_confirmed_at is not null and u.phone_confirmed_at is not null
     and u.phone ~ '^\+923[0-9]{9}$'
   for update of a for share of r;
  if app_name is null then
    raise exception 'Approved provider with confirmed contact required';
  end if;
  insert into public.professional_profiles as p
    (provider_id,display_name,bio,publication_status,verification_status)
    values (p_provider,app_name,app_bio,'published','unverified')
  on conflict (provider_id) do update
    set display_name = excluded.display_name, bio = excluded.bio,
        publication_status = 'published', verification_status = 'unverified',
        updated_at = now();
end;
$$;

revoke all on function private.assert_active_reviewer(uuid),
  private.assert_provider(uuid),
  private.set_account_role(uuid,uuid,text,boolean),
  private.get_own_application(uuid),
  private.save_application_draft(uuid,text,text),
  private.submit_application(uuid),
  private.review_queue(uuid),
  private.decide_application(uuid,uuid,text),
  private.publish_profile(uuid,uuid)
  from public, anon, authenticated, service_role;

grant execute on function private.set_account_role(uuid,uuid,text,boolean),
  private.get_own_application(uuid),
  private.save_application_draft(uuid,text,text),
  private.submit_application(uuid),
  private.review_queue(uuid),
  private.decide_application(uuid,uuid,text),
  private.publish_profile(uuid,uuid)
  to amanah_edge;
