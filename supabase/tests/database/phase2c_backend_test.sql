begin;
create extension if not exists pgtap with schema extensions;
-- Test-only impersonation and assertion access; both roll back below.
grant amanah_edge to postgres;
grant usage on schema extensions to amanah_edge;
select plan(36);

insert into auth.users (id,email,email_confirmed_at,phone,phone_confirmed_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','reviewer@example.invalid',now(),null,null),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','provider@example.invalid',now(),null,null),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','unconfirmed@example.invalid',null,null,null),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','other@example.invalid',now(),null,null);
insert into private.reviewers(user_id,active) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
insert into private.account_roles(user_id,role) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','provider');

select ok(has_schema_privilege('amanah_edge','private','USAGE'), 'backend can locate private functions');
select ok(not has_table_privilege('amanah_edge','private.account_roles','INSERT'), 'backend cannot write private roles directly');
select ok(not has_table_privilege('amanah_edge','private.provider_applications','UPDATE'), 'backend cannot update applications directly');
select ok(not has_table_privilege('service_role','private.provider_applications','UPDATE'), 'service role has no private application update grant');
select ok(not has_table_privilege('amanah_edge','public.professional_profiles','UPDATE'), 'backend cannot publish directly');
select ok(not (select rolbypassrls from pg_roles where rolname='amanah_edge'), 'backend does not bypass RLS');
select ok(has_function_privilege('amanah_edge','private.submit_application(uuid)','EXECUTE'), 'backend can call submission operation');
select ok(not has_function_privilege('authenticated','private.submit_application(uuid)','EXECUTE'), 'client cannot execute submission operation');
select ok(not has_function_privilege('service_role','private.decide_application(uuid,uuid,text)','EXECUTE'), 'service role cannot execute review operation');
select ok(not has_function_privilege('amanah_edge','private.assert_active_reviewer(uuid)','EXECUTE'), 'backend cannot call internal reviewer helper');

set local role authenticated;
select throws_ok($$select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  '42501', null, 'browser role cannot reach private submission');
reset role;

set local role amanah_edge;
select throws_ok($$insert into private.account_roles(user_id,role) values
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','customer')$$,
  '42501', null, 'backend role cannot bypass operation boundary');
select throws_ok($$select private.set_account_role('dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc','customer',true)$$,
  'P0001','Active reviewer required','nonreviewer cannot assign roles');
select throws_ok($$select private.set_account_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc','customer',true)$$,
  'P0001','Role assignment requires confirmed email','reviewer cannot assign unconfirmed account');
select lives_ok($$select private.set_account_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd','customer',true)$$,
  'reviewer can assign confirmed customer role');
select lives_ok($$select private.save_application_draft('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Provider B',null)$$, 'confirmed-email provider can save draft');
select throws_ok($$select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'P0001','Provider submission requires confirmed email and Pakistan mobile',
  'email alone cannot submit');
select throws_ok($$select private.review_queue('dddddddd-dddd-4ddd-8ddd-dddddddddddd')$$,
  'P0001','Active reviewer required','nonreviewer cannot read review queue');
reset role;

update auth.users set phone='+923001234567',phone_confirmed_at=now()
  where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
set local role amanah_edge;
select lives_ok($$select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'confirmed provider submits');
reset role;
update auth.users set phone='+923001234568',phone_confirmed_at=null
  where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
set local role amanah_edge;
select throws_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','approve')$$,
  'P0001','Provider submission requires confirmed email and Pakistan mobile',
  'approval requires current confirmation');
select lives_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','reject')$$,
  'reviewer can reject after phone confirmation is lost');
select throws_ok($$select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'P0001','Provider submission requires confirmed email and Pakistan mobile',
  'rejected to pending still requires fresh confirmation');
reset role;

update auth.users set phone_confirmed_at=now()
  where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
set local role amanah_edge;
select lives_ok($$select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'reconfirmed provider can resubmit');
select lives_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','approve')$$,
  'active reviewer can approve');
select lives_ok($$select private.publish_profile('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'active reviewer can publish approved provider');
reset role;
select is((select verification_status from public.professional_profiles where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'unverified',
  'publication does not activate identity verification');

update auth.users set email_confirmed_at=null,phone_confirmed_at=null
  where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
set local role amanah_edge;
select lives_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','revoke')$$,
  'reviewer can revoke despite lost contact confirmation');
reset role;
select is((select state from private.provider_applications where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'rejected',
  'reversal changes application state');
select is((select publication_status from public.professional_profiles where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'suspended',
  'reversal unpublishes in same transaction');

-- Fail suspension deliberately: the review function must roll back its state edit.
update auth.users set email_confirmed_at=now(),phone_confirmed_at=now()
  where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
select private.submit_application('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','approve');
select private.publish_profile('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
create function pg_temp.fail_suspension() returns trigger language plpgsql as $$
begin
  if new.publication_status='suspended' then raise exception 'test suspension failure'; end if;
  return new;
end;
$$;
create trigger fail_suspension before update on public.professional_profiles
  for each row execute function pg_temp.fail_suspension();
set local role amanah_edge;
select throws_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','revoke')$$,
  'P0001','test suspension failure','failed unpublication aborts revocation');
reset role;
select is((select state from private.provider_applications where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'approved',
  'failed unpublication rolled back approval reversal');
select is((select publication_status from public.professional_profiles where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'published',
  'failed unpublication left profile published');
drop trigger fail_suspension on public.professional_profiles;
update private.reviewers set active=false
  where user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
set local role amanah_edge;
select throws_ok($$select private.decide_application('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','revoke')$$,
  'P0001','Active reviewer required','revoked reviewer cannot decide');
reset role;
update private.reviewers set active=true
  where user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
set local role amanah_edge;
select lives_ok($$select private.set_account_role('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','provider',false)$$,
  'reviewer can remove provider role');
reset role;
select is((select publication_status from public.professional_profiles where
  provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),'suspended',
  'provider role removal unpublishes profile');
select is((select count(*) from private.account_roles where
  user_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and role='provider'),0::bigint,
  'provider role removal persists');

select * from finish();
rollback;
