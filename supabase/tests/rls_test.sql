\set QUIET on
-- Seed: two users (the signup trigger creates their profiles)
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@x.com', '{"full_name":"Alice"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@x.com', '{}');
set role service_role;
insert into public.analyses (user_id, title, input_text, item_count, sentiment_score, result, model)
values ('aaaaaaaa-0000-0000-0000-000000000001','A1','x',1,0.5,'{}','m'),
       ('bbbbbbbb-0000-0000-0000-000000000002','B1','x',1,0.5,'{}','m');
reset role;

create function pg_temp.check(name text, ok boolean) returns void language plpgsql as $$
begin raise notice '% %', case when ok then 'PASS' else 'FAIL' end, name; end $$;
-- Runs SQL as a role/user and reports whether it was blocked (error or 0 rows affected).
create function pg_temp.attempt(r text, uid text, q text) returns text language plpgsql as $$
declare n int;
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid,''), true);
  execute format('set local role %I', r);
  execute q; get diagnostics n = row_count;
  execute 'reset role';
  return 'rows=' || n;
exception when others then
  execute 'reset role';
  return 'error: ' || sqlerrm;
end $$;

begin;
select pg_temp.check('trigger created profiles with free plan',
  (select count(*) from public.profiles where plan='free') = 2);

-- Authenticated user A
select pg_temp.check('A sees only own analyses',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001','select * from public.analyses') = 'rows=1');
select pg_temp.check('A sees only own profile',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001','select * from public.profiles') = 'rows=1');
select pg_temp.check('A cannot delete B''s analysis',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$delete from public.analyses where user_id='bbbbbbbb-0000-0000-0000-000000000002'$q$) = 'rows=0');
select pg_temp.check('A cannot insert analyses (bypassing quota)',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$insert into public.analyses (user_id,title,input_text,item_count,sentiment_score,result,model) values ('aaaaaaaa-0000-0000-0000-000000000001','t','x',1,0,'{}','m')$q$) like 'error%');
select pg_temp.check('A cannot edit analyses',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$update public.analyses set title='x'$q$) like 'error%');
select pg_temp.check('A cannot upgrade self to pro',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$update public.profiles set plan='pro' where id='aaaaaaaa-0000-0000-0000-000000000001'$q$) like 'error%');
select pg_temp.check('A cannot set own stripe_customer_id',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$update public.profiles set stripe_customer_id='cus_x'$q$) like 'error%');
select pg_temp.check('A CAN rename self (full_name)',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$update public.profiles set full_name='Al'$q$) = 'rows=1');
select pg_temp.check('A cannot rename B',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$update public.profiles set full_name='pwned' where id='bbbbbbbb-0000-0000-0000-000000000002'$q$) = 'rows=0');
select pg_temp.check('A cannot write usage ledger',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$insert into public.usage_events (user_id) values ('aaaaaaaa-0000-0000-0000-000000000001')$q$) like 'error%');
select pg_temp.check('A cannot delete usage (quota reset)',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$delete from public.usage_events$q$) like 'error%');
select pg_temp.check('A cannot call claim_usage_slot',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001',
    $q$select public.claim_usage_slot('aaaaaaaa-0000-0000-0000-000000000001', 1000, now())$q$) like 'error%');
select pg_temp.check('A cannot TRUNCATE (bypasses RLS)',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001','truncate public.analyses') like 'error%');
select pg_temp.check('A cannot call signup trigger function',
  pg_temp.attempt('authenticated','aaaaaaaa-0000-0000-0000-000000000001','select private.handle_new_user()') like 'error%');

-- Anonymous visitor
select pg_temp.check('anon cannot read analyses',
  pg_temp.attempt('anon',null,'select * from public.analyses') like 'error%');
select pg_temp.check('anon cannot read profiles',
  pg_temp.attempt('anon',null,'select * from public.profiles') like 'error%');
select pg_temp.check('anon cannot read usage',
  pg_temp.attempt('anon',null,'select * from public.usage_events') like 'error%');

-- Server
select pg_temp.check('service_role can claim slots',
  pg_temp.attempt('service_role',null,
    $q$select public.claim_usage_slot('aaaaaaaa-0000-0000-0000-000000000001', 5, now() - interval '1 day')$q$) = 'rows=1');
rollback;
