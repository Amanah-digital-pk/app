begin;
create extension if not exists pgtap with schema extensions;
select plan(47);

-- Synthetic users and records exist only inside this rolled-back transaction.
insert into auth.users (id, email, email_confirmed_at, phone, phone_confirmed_at) values
  ('11111111-1111-4111-8111-111111111111', 'a@example.invalid', now(), '+923001234567', now()),
  ('22222222-2222-4222-8222-222222222222', 'b@example.invalid', null, null, null);
insert into public.account_profiles (user_id, display_name) values
  ('11111111-1111-4111-8111-111111111111', 'Example A'),
  ('22222222-2222-4222-8222-222222222222', 'Example B');
insert into private.account_roles (user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'provider');
insert into private.provider_applications
  (provider_id, proposed_name, state, submitted_at, reviewed_at, reviewer_id)
  values ('11111111-1111-4111-8111-111111111111', 'Example A', 'approved', now(), now(),
          '22222222-2222-4222-8222-222222222222');
insert into public.professional_profiles (provider_id, display_name, publication_status)
  values ('11111111-1111-4111-8111-111111111111', 'Example A', 'published');
insert into public.service_categories (code, label_en, label_ur, is_active) values
  ('active_test', 'Active', 'فعال', true),
  ('hidden_test', 'Hidden', 'پوشیدہ', false);
insert into public.professional_services (provider_id, category_code) values
  ('11111111-1111-4111-8111-111111111111', 'active_test'),
  ('11111111-1111-4111-8111-111111111111', 'hidden_test');

select ok((select count(*) = 6 from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname in ('public', 'private') and c.relname in
           ('account_profiles', 'account_roles', 'provider_applications',
            'professional_profiles', 'service_categories', 'professional_services')
             and c.relrowsecurity), 'all six new tables have RLS');
select throws_ok($$insert into public.professional_profiles
  (provider_id, display_name, publication_status, verification_status)
  values ('22222222-2222-4222-8222-222222222222', 'B', 'published', 'verified')$$,
  'P0001', 'Verification is not available in Phase 2A', 'verification cannot be activated');
select throws_ok($$insert into public.professional_profiles
  (provider_id, display_name, publication_status)
  values ('22222222-2222-4222-8222-222222222222', 'B', 'published')$$,
  'P0001', 'Published profiles require an approved provider application',
  'publication requires approved provider role and application');

set local role anon;
select throws_ok($$select count(*) from public.account_profiles$$, '42501', null,
                 'anonymous users cannot read account profiles');
select is((select count(*) from public.professional_profiles), 1::bigint,
          'anonymous users see approved published profiles');
select is((select count(*) from public.service_categories), 1::bigint,
          'anonymous users see only active categories');
select is((select count(*) from public.professional_services), 1::bigint,
          'anonymous users see only offerings in active categories');
select throws_ok($$insert into public.account_profiles (user_id, display_name)
  values ('22222222-2222-4222-8222-222222222222', 'Fake')$$, '42501',
  null, 'anonymous account creation denied');
select throws_ok($$update public.professional_profiles set verification_status = 'verified'$$,
  '42501', null, 'anonymous verification update denied');
select throws_ok($$delete from public.service_categories$$, '42501',
  null, 'anonymous category deletion denied');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select is((select count(*) from public.account_profiles), 1::bigint,
          'authenticated user sees only own account');
select throws_ok($$update public.account_profiles set display_name = 'Hacked'$$,
  '42501', null, 'client account updates disabled');
select throws_ok($$insert into private.account_roles (user_id, role)
  values ('11111111-1111-4111-8111-111111111111', 'customer')$$, '42501',
  null, 'client cannot assign own roles');
select throws_ok($$update private.provider_applications set state = 'approved'$$,
  '42501', null, 'client cannot approve provider');
select throws_ok($$update public.professional_profiles set verification_status = 'verified'$$,
  '42501', null, 'client cannot elevate verification');
select throws_ok($$insert into public.service_categories (code, label_en, label_ur)
  values ('fake_test', 'Fake', 'جعلی')$$, '42501',
  null, 'client cannot create categories');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select is((select display_name from public.account_profiles), 'Example B',
          'second user cannot read first user account');
set local request.jwt.claim.sub = '';
select is((select count(*) from public.account_profiles), 0::bigint,
          'authenticated role without user ID sees no account');
select throws_ok($$delete from public.professional_services$$, '42501',
  null, 'client cannot delete offerings');
reset role;

-- Confirmation gates use Auth timestamps, never application-owned flags.
select throws_ok($$insert into private.account_roles (user_id, role) values
  ('22222222-2222-4222-8222-222222222222', 'customer')$$,
  'P0001', 'Role assignment requires confirmed email', 'unconfirmed email cannot receive a real role');
select is(private.normalize_pakistan_mobile('0300 123-4567'), '+923001234567', 'local mobile normalizes');
select is(private.normalize_pakistan_mobile('923001234567'), '+923001234567', 'country-code mobile normalizes');
select is(private.normalize_pakistan_mobile('+923001234567'), '+923001234567', 'canonical mobile is stable');
select throws_ok($$select private.normalize_pakistan_mobile('+92300123456')$$,
  'P0001', 'Invalid Pakistan mobile number', 'short mobile rejected');
select throws_ok($$select private.normalize_pakistan_mobile('+918001234567')$$,
  'P0001', 'Invalid Pakistan mobile number', 'foreign mobile rejected');
select throws_ok($$select private.normalize_pakistan_mobile('0300x1234567')$$,
  'P0001', 'Invalid Pakistan mobile number', 'non-numeric mobile rejected');
select throws_ok($$select private.assert_customer_booking_eligible('22222222-2222-4222-8222-222222222222')$$,
  'P0001', 'Booking requires confirmed email and Pakistan mobile', 'unconfirmed customer cannot book');
update auth.users set email_confirmed_at = now() where id = '22222222-2222-4222-8222-222222222222';
insert into private.account_roles (user_id, role) values
  ('22222222-2222-4222-8222-222222222222', 'customer'),
  ('22222222-2222-4222-8222-222222222222', 'provider');
select throws_ok($$select private.assert_customer_booking_eligible('22222222-2222-4222-8222-222222222222')$$,
  'P0001', 'Booking requires confirmed email and Pakistan mobile', 'email alone cannot enable booking');
insert into private.provider_applications (provider_id, proposed_name) values
  ('22222222-2222-4222-8222-222222222222', 'Example B');
select throws_ok($$update private.provider_applications set state = 'pending', submitted_at = now()
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile', 'email alone cannot submit');
update auth.users set phone = '+923001234568', phone_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
select throws_ok($$update private.provider_applications set state = 'pending', submitted_at = now()
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile', 'unconfirmed phone cannot submit');
update auth.users set phone = '+918001234567', phone_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
update auth.users set phone_confirmed_at = now()
  where id = '22222222-2222-4222-8222-222222222222';
select throws_ok($$update private.provider_applications set state = 'pending', submitted_at = now()
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile', 'non-Pakistan Auth phone cannot submit');
update auth.users set phone = '+923001234568', phone_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
update auth.users set phone_confirmed_at = now()
  where id = '22222222-2222-4222-8222-222222222222';
select lives_ok($$update private.provider_applications set state = 'pending', submitted_at = now()
  where provider_id = '22222222-2222-4222-8222-222222222222'$$, 'confirmed contact permits submission');
select lives_ok($$select private.assert_customer_booking_eligible('22222222-2222-4222-8222-222222222222')$$,
  'confirmed customer contact permits future booking');
select is((select verification_status from public.professional_profiles
           where provider_id = '11111111-1111-4111-8111-111111111111'), 'unverified',
          'contact OTP does not verify identity');
select lives_ok($$update private.provider_applications set state = 'rejected', reviewed_at = now(),
  reviewer_id = '11111111-1111-4111-8111-111111111111'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'confirmed contact permits pending to rejected transition');
-- Each synthetic phone change clears the old confirmation, as an Auth flow must.
update auth.users set phone = '+923001234569', phone_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
select is((select phone_confirmed_at from auth.users
           where id = '22222222-2222-4222-8222-222222222222'), null::timestamptz,
          'phone change clears prior confirmation');
select throws_ok($$update private.provider_applications set state = 'pending', submitted_at = now(),
  reviewed_at = null, reviewer_id = null
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile',
  'rejected to pending requires newly confirmed phone');
select throws_ok($$update private.provider_applications set submitted_at = now() + interval '1 minute'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile',
  'rejected application cannot change submission time without confirmation');
select throws_ok($$select private.assert_customer_booking_eligible('22222222-2222-4222-8222-222222222222')$$,
  'P0001', 'Booking requires confirmed email and Pakistan mobile',
  'changed unconfirmed phone cannot enable booking');
update auth.users set phone_confirmed_at = now()
  where id = '22222222-2222-4222-8222-222222222222';
select lives_ok($$update private.provider_applications set state = 'pending', submitted_at = now(),
  reviewed_at = null, reviewer_id = null
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'reconfirmed phone permits rejected to pending');
update auth.users set phone = '+923001234570', phone_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
select throws_ok($$update private.provider_applications set submitted_at = now() + interval '2 minutes'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile',
  'pending submission time change requires confirmed phone');
select throws_ok($$update private.provider_applications set state = 'approved', reviewed_at = now(),
  reviewer_id = '11111111-1111-4111-8111-111111111111'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile',
  'pending to approved requires currently confirmed phone');
update auth.users set phone_confirmed_at = now()
  where id = '22222222-2222-4222-8222-222222222222';
select lives_ok($$update private.provider_applications set submitted_at = now() + interval '2 minutes'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'confirmed phone permits submission time change');
update auth.users set email_confirmed_at = null
  where id = '22222222-2222-4222-8222-222222222222';
select throws_ok($$update private.provider_applications set state = 'approved', reviewed_at = now(),
  reviewer_id = '11111111-1111-4111-8111-111111111111'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'P0001', 'Provider submission requires confirmed email and Pakistan mobile',
  'pending to approved requires currently confirmed email');
update auth.users set email_confirmed_at = now()
  where id = '22222222-2222-4222-8222-222222222222';
select lives_ok($$update private.provider_applications set state = 'approved', reviewed_at = now(),
  reviewer_id = '11111111-1111-4111-8111-111111111111'
  where provider_id = '22222222-2222-4222-8222-222222222222'$$,
  'reconfirmed email permits pending to approved');
set local role authenticated;
select throws_ok($$select private.normalize_pakistan_mobile('03001234567')$$,
  '42501', null, 'client cannot call mobile normalizer');
select throws_ok($$select private.assert_customer_booking_eligible('11111111-1111-4111-8111-111111111111')$$,
  '42501', null, 'client cannot call booking eligibility function');
reset role;

select * from finish();
rollback;
