-- Phase 2A: empty, invite-only foundation. No demo fixtures or client writes.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.account_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  locale text not null default 'en' check (locale in ('en', 'ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.account_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'provider')),
  assigned_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index account_roles_role_idx on private.account_roles (role, user_id);

-- Server-only input validation for an eventual Auth phone update. Auth owns the
-- canonical phone and its confirmation timestamp; this function stores neither.
create function private.normalize_pakistan_mobile(input_phone text)
returns text language plpgsql immutable strict set search_path = '' as $$
declare digits text;
begin
  if input_phone !~ '^\+?[0-9 -]+$' then
    raise exception 'Invalid Pakistan mobile number';
  end if;
  digits := replace(replace(input_phone, ' ', ''), '-', '');
  if digits ~ '^03[0-9]{9}$' then
    return '+92' || substring(digits from 2);
  elsif digits ~ '^923[0-9]{9}$' or digits ~ '^\+923[0-9]{9}$' then
    return '+' || ltrim(digits, '+');
  end if;
  raise exception 'Invalid Pakistan mobile number';
end;
$$;
revoke all on function private.normalize_pakistan_mobile(text) from public, anon, authenticated;

create function private.require_confirmed_email_for_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users u
                 where u.id = new.user_id and u.email_confirmed_at is not null) then
    raise exception 'Role assignment requires confirmed email';
  end if;
  return new;
end;
$$;
revoke all on function private.require_confirmed_email_for_role() from public, anon, authenticated;
create trigger require_confirmed_email_for_role
  before insert or update on private.account_roles
  for each row execute function private.require_confirmed_email_for_role();

create table private.provider_applications (
  provider_id uuid primary key references auth.users(id) on delete cascade,
  proposed_name text not null check (char_length(btrim(proposed_name)) between 1 and 120),
  proposed_bio text check (proposed_bio is null or char_length(proposed_bio) <= 2000),
  state text not null default 'draft' check (state in ('draft', 'pending', 'approved', 'rejected')),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint review_fields_match_state check (
    (state = 'draft' and submitted_at is null and reviewed_at is null and reviewer_id is null)
    or (state = 'pending' and submitted_at is not null and reviewed_at is null and reviewer_id is null)
    or (state in ('approved', 'rejected') and submitted_at is not null and reviewed_at is not null and reviewer_id is not null)
  )
);
create index provider_applications_state_idx on private.provider_applications (state, created_at);

create function private.require_confirmed_contact_for_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare needs_confirmation boolean;
begin
  if tg_op = 'INSERT' then
    needs_confirmation := new.state <> 'draft';
  else
    needs_confirmation := new.state <> 'draft' and (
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
revoke all on function private.require_confirmed_contact_for_submission() from public, anon, authenticated;
create trigger require_confirmed_contact_for_submission
  before insert or update on private.provider_applications
  for each row execute function private.require_confirmed_contact_for_submission();

-- A future privileged booking operation must call this in its transaction
-- before accepting a request. No booking table or client API exists in Phase 2A.
create function private.assert_customer_booking_eligible(customer_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from auth.users u join private.account_roles r on r.user_id = u.id
    where u.id = customer_id and r.role = 'customer'
      and u.email_confirmed_at is not null and u.phone_confirmed_at is not null
      and u.phone ~ '^\+923[0-9]{9}$'
  ) then
    raise exception 'Booking requires confirmed email and Pakistan mobile';
  end if;
end;
$$;
revoke all on function private.assert_customer_booking_eligible(uuid) from public, anon, authenticated;

create table public.professional_profiles (
  provider_id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  bio text check (bio is null or char_length(bio) <= 2000),
  city text check (city is null or char_length(city) <= 120),
  experience_summary text check (experience_summary is null or char_length(experience_summary) <= 500),
  publication_status text not null default 'draft' check (publication_status in ('draft', 'published', 'suspended')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint verified_requires_publication check (verification_status = 'unverified' or publication_status = 'published')
);
create index professional_profiles_public_idx on public.professional_profiles (publication_status, provider_id);

-- Publishing requires an approved application and provider role. There is no
-- verification workflow yet, so the verified state cannot be activated.
create function private.enforce_professional_publication()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.verification_status <> 'unverified' then
    raise exception 'Verification is not available in Phase 2A';
  end if;
  if new.publication_status = 'published' and not exists (
    select 1 from private.account_roles r
    join private.provider_applications a on a.provider_id = r.user_id
    where r.user_id = new.provider_id and r.role = 'provider' and a.state = 'approved'
  ) then
    raise exception 'Published profiles require an approved provider application';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_professional_publication() from public, anon, authenticated;
create trigger enforce_professional_publication
  before insert or update on public.professional_profiles
  for each row execute function private.enforce_professional_publication();

create table public.service_categories (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  label_en text not null check (char_length(btrim(label_en)) between 1 and 100),
  label_ur text not null check (char_length(btrim(label_ur)) between 1 and 100),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_categories_active_idx on public.service_categories (is_active, code);

create table public.professional_services (
  provider_id uuid not null references public.professional_profiles(provider_id) on delete cascade,
  category_code text not null references public.service_categories(code) on delete restrict,
  description text check (description is null or char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (provider_id, category_code)
);
create index professional_services_category_idx on public.professional_services (category_code, provider_id);

-- Revoke Supabase's legacy default grants before defining narrowly scoped reads.
revoke all on public.account_profiles, public.professional_profiles,
  public.service_categories, public.professional_services
  from public, anon, authenticated;
revoke all on private.account_roles, private.provider_applications
  from public, anon, authenticated;

alter table public.account_profiles enable row level security;
alter table private.account_roles enable row level security;
alter table private.provider_applications enable row level security;
alter table public.professional_profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.professional_services enable row level security;

grant select on public.account_profiles to authenticated;
create policy account_profiles_owner_read on public.account_profiles
  for select to authenticated using ((select auth.uid()) = user_id);

grant select on public.professional_profiles to anon, authenticated;
create policy professional_profiles_public_read on public.professional_profiles
  for select to anon, authenticated using (publication_status = 'published');

grant select on public.service_categories to anon, authenticated;
create policy service_categories_active_read on public.service_categories
  for select to anon, authenticated using (is_active);

grant select on public.professional_services to anon, authenticated;
create policy professional_services_public_read on public.professional_services
  for select to anon, authenticated using (
    exists (select 1 from public.professional_profiles p
            where p.provider_id = professional_services.provider_id
              and p.publication_status = 'published')
    and exists (select 1 from public.service_categories c
                where c.code = professional_services.category_code and c.is_active)
  );

-- No client INSERT/UPDATE/DELETE grants or policies. Private tables have no client
-- schema access. Privileged administrative operations are intentionally absent.
