-- Phase 2B.4: run each of the 16 semicolon-terminated statements separately
-- in the SQL Editor for amanah-digital-dev (vjkqyvnyboncjvfrdmde).
-- No statement changes data. Compare every result with the committed migration;
-- a matching catalog is PASS for structure only.
-- Catalog evidence cannot prove trigger behavior or hosted API settings.

-- 1. Migration history. Expect exactly one row for this version.
select version
from supabase_migrations.schema_migrations
where version = '20261221000000';

-- 2. Expected tables and RLS. Every row should say PASS.
with expected(schema_name, table_name) as (
  values ('public','account_profiles'), ('private','account_roles'),
         ('private','provider_applications'), ('public','professional_profiles'),
         ('public','service_categories'), ('public','professional_services')
)
select e.schema_name, e.table_name,
       case when c.oid is null then 'FAIL: missing table'
            when c.relkind <> 'r' then 'FAIL: wrong relation type'
            when not c.relrowsecurity then 'FAIL: RLS disabled'
            else 'PASS' end as result,
       c.relkind, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       pg_get_userbyid(c.relowner) as owner
from expected e
left join pg_namespace n on n.nspname = e.schema_name
left join pg_class c on c.relnamespace = n.oid and c.relname = e.table_name
order by e.schema_name, e.table_name;

-- 3. Exact expected column names, types and nullability. Expect no rows.
with expected(schema_name, table_name, column_name, data_type, required) as (
  values
  ('public','account_profiles','user_id','uuid',true),
  ('public','account_profiles','display_name','text',true),
  ('public','account_profiles','locale','text',true),
  ('public','account_profiles','created_at','timestamp with time zone',true),
  ('public','account_profiles','updated_at','timestamp with time zone',true),
  ('private','account_roles','user_id','uuid',true),
  ('private','account_roles','role','text',true),
  ('private','account_roles','assigned_at','timestamp with time zone',true),
  ('private','provider_applications','provider_id','uuid',true),
  ('private','provider_applications','proposed_name','text',true),
  ('private','provider_applications','proposed_bio','text',false),
  ('private','provider_applications','state','text',true),
  ('private','provider_applications','submitted_at','timestamp with time zone',false),
  ('private','provider_applications','reviewed_at','timestamp with time zone',false),
  ('private','provider_applications','reviewer_id','uuid',false),
  ('private','provider_applications','created_at','timestamp with time zone',true),
  ('private','provider_applications','updated_at','timestamp with time zone',true),
  ('public','professional_profiles','provider_id','uuid',true),
  ('public','professional_profiles','display_name','text',true),
  ('public','professional_profiles','bio','text',false),
  ('public','professional_profiles','city','text',false),
  ('public','professional_profiles','experience_summary','text',false),
  ('public','professional_profiles','publication_status','text',true),
  ('public','professional_profiles','verification_status','text',true),
  ('public','professional_profiles','created_at','timestamp with time zone',true),
  ('public','professional_profiles','updated_at','timestamp with time zone',true),
  ('public','service_categories','code','text',true),
  ('public','service_categories','label_en','text',true),
  ('public','service_categories','label_ur','text',true),
  ('public','service_categories','is_active','boolean',true),
  ('public','service_categories','created_at','timestamp with time zone',true),
  ('public','service_categories','updated_at','timestamp with time zone',true),
  ('public','professional_services','provider_id','uuid',true),
  ('public','professional_services','category_code','text',true),
  ('public','professional_services','description','text',false),
  ('public','professional_services','created_at','timestamp with time zone',true),
  ('public','professional_services','updated_at','timestamp with time zone',true)
), actual as (
  select n.nspname as schema_name, c.relname as table_name,
         a.attname as column_name, format_type(a.atttypid,a.atttypmod) as data_type,
         a.attnotnull as required
  from pg_attribute a join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public','private') and c.relkind in ('r','p')
    and a.attnum > 0 and not a.attisdropped
)
select coalesce(e.schema_name,a.schema_name) as schema_name,
       coalesce(e.table_name,a.table_name) as table_name,
       coalesce(e.column_name,a.column_name) as column_name,
       e.data_type as expected_type, a.data_type as actual_type,
       e.required as expected_not_null, a.required as actual_not_null
from expected e full join actual a using (schema_name,table_name,column_name)
where (e.schema_name is not null and a.schema_name is null)
   or (e.schema_name is null and a.schema_name is not null
       and a.table_name in ('account_profiles','account_roles','provider_applications',
                            'professional_profiles','service_categories','professional_services'))
   or (e.schema_name is not null and a.schema_name is not null
       and (e.data_type <> a.data_type or e.required <> a.required))
order by 1,2,3;

-- 4. Defaults and constraints: compare each definition with the migration.
select n.nspname as schema_name, c.relname as table_name, a.attname as column_name,
       pg_get_expr(d.adbin,d.adrelid) as default_sql
from pg_attrdef d join pg_attribute a on a.attrelid=d.adrelid and a.attnum=d.adnum
join pg_class c on c.oid=d.adrelid join pg_namespace n on n.oid=c.relnamespace
where (n.nspname,c.relname) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
order by 1,2,3;

select n.nspname as schema_name, c.relname as table_name,
       k.conname, k.contype, k.convalidated,
       pg_get_constraintdef(k.oid,true) as definition
from pg_constraint k join pg_class c on c.oid=k.conrelid
join pg_namespace n on n.oid=c.relnamespace
where (n.nspname,c.relname) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
order by 1,2,3;

-- 5. All policies on the six tables. Expect exactly the four named SELECT
-- policies in the migration, with no INSERT/UPDATE/DELETE/ALL policy.
select p.schemaname,p.tablename,p.policyname,p.permissive,p.roles,p.cmd,p.qual,p.with_check
from pg_policies p
where (p.schemaname,p.tablename) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
order by 1,2,3;

-- 6. Effective table privileges. Anon/authenticated may SELECT only the
-- intended public tables; all client write privilege columns must be false.
-- service_role is reported for review; bypassrls does not grant table access.
select n.nspname as schema_name,c.relname as table_name,r.rolname as db_role,
       has_table_privilege(r.oid,c.oid,'SELECT') as can_select,
       has_table_privilege(r.oid,c.oid,'INSERT') as can_insert,
       has_table_privilege(r.oid,c.oid,'UPDATE') as can_update,
       has_table_privilege(r.oid,c.oid,'DELETE') as can_delete,
       has_table_privilege(r.oid,c.oid,'TRUNCATE') as can_truncate,
       has_table_privilege(r.oid,c.oid,'REFERENCES') as can_reference,
       has_table_privilege(r.oid,c.oid,'TRIGGER') as can_trigger,
       c.relacl as explicit_acl,
       r.rolbypassrls as bypasses_rls
from pg_class c join pg_namespace n on n.oid=c.relnamespace
cross join pg_roles r
where (n.nspname,c.relname) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
  and r.rolname in ('anon','authenticated','service_role')
order by 1,2,3;

-- 7. Private schema access and the five expected functions. Anon and
-- authenticated must have neither USAGE nor EXECUTE on these functions.
select r.rolname,has_schema_privilege(r.oid,n.oid,'USAGE') as private_usage,
       has_schema_privilege(r.oid,n.oid,'CREATE') as private_create,
       r.rolbypassrls
from pg_namespace n cross join pg_roles r
where n.nspname='private' and r.rolname in ('anon','authenticated','service_role')
order by r.rolname;

select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer,p.proconfig as function_settings,
       pg_get_userbyid(p.proowner) as owner,
       has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
       has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='private'
order by p.proname,arguments;

-- 8. Trigger wiring and source-level confirmation predicates. Exactly three
-- user triggers must exist across all six tables, enabled BEFORE INSERT OR
-- UPDATE on their expected tables.
select n.nspname as schema_name,c.relname as table_name,t.tgname,t.tgenabled,
       p.proname as function_name,pg_get_triggerdef(t.oid,true) as definition
from pg_trigger t join pg_class c on c.oid=t.tgrelid
join pg_namespace n on n.oid=c.relnamespace
join pg_proc p on p.oid=t.tgfoid
where not t.tgisinternal and (n.nspname,c.relname) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
order by 1,2,3;

select p.proname,
       position('auth.users' in p.prosrc)>0 as reads_auth_users,
       position('email_confirmed_at is not null' in p.prosrc)>0 as checks_email,
       position('phone_confirmed_at is not null' in p.prosrc)>0 as checks_phone,
       position('new.state is distinct from old.state' in p.prosrc)>0 as checks_state_transition,
       position('new.submitted_at is distinct from old.submitted_at' in p.prosrc)>0 as checks_submission_time,
       position('tg_op = ''INSERT''' in p.prosrc)>0 as checks_insert,
       position('verification_status <> ''unverified''' in p.prosrc)>0 as blocks_identity_promotion,
       pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='private' and p.proname in (
  'require_confirmed_email_for_role','require_confirmed_contact_for_submission',
  'assert_customer_booking_eligible','enforce_professional_publication')
order by p.proname;

-- 9. Auth owns confirmation columns. Application tables should have no
-- confirmation/phone columns. Expect all four Auth columns and zero app rows.
select a.attname,format_type(a.atttypid,a.atttypmod) as data_type
from pg_attribute a join pg_class c on c.oid=a.attrelid
join pg_namespace n on n.oid=c.relnamespace
where n.nspname='auth' and c.relname='users' and not a.attisdropped
  and a.attname in ('id','email_confirmed_at','phone','phone_confirmed_at')
order by a.attname;

select n.nspname as schema_name,c.relname as table_name,a.attname as suspect_column
from pg_attribute a join pg_class c on c.oid=a.attrelid
join pg_namespace n on n.oid=c.relnamespace
where (n.nspname,c.relname) in (
  ('public','account_profiles'),('private','account_roles'),
  ('private','provider_applications'),('public','professional_profiles'),
  ('public','service_categories'),('public','professional_services'))
  and a.attnum>0 and not a.attisdropped
  and (a.attname like '%confirm%' or a.attname like '%phone%')
order by 1,2,3;

-- 10. Unexpected public/private relations, policies and functions. A row
-- marked REVIEW needs comparison with the pre-migration schema baseline.
select n.nspname as schema_name,c.relname as object_name,c.relkind,
       case when (n.nspname,c.relname) in (
         ('public','account_profiles'),('private','account_roles'),
         ('private','provider_applications'),('public','professional_profiles'),
         ('public','service_categories'),('public','professional_services'))
         then 'EXPECTED' else 'REVIEW' end as classification
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and c.relkind in ('r','p','v','m','f')
order by 1,2;

select p.schemaname,p.tablename,p.policyname,
       case when (p.schemaname,p.tablename,p.policyname) in (
         ('public','account_profiles','account_profiles_owner_read'),
         ('public','professional_profiles','professional_profiles_public_read'),
         ('public','service_categories','service_categories_active_read'),
         ('public','professional_services','professional_services_public_read'))
         then 'EXPECTED' else 'REVIEW' end as classification
from pg_policies p where p.schemaname in ('public','private')
order by 1,2,3;

select n.nspname as schema_name,p.proname,
       pg_get_function_identity_arguments(p.oid) as arguments,
       case when n.nspname='private' and p.proname in (
         'normalize_pakistan_mobile','require_confirmed_email_for_role',
         'require_confirmed_contact_for_submission','assert_customer_booking_eligible',
         'enforce_professional_publication') then 'EXPECTED' else 'REVIEW'
       end as classification
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','private')
order by 1,2,3;
