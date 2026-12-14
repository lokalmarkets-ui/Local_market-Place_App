-- Local Auth and Storage stand-ins only. No application or service tables.
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
grant usage on schema auth,storage to anon,authenticated;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb,email_confirmed_at timestamptz);
create table auth.mfa_factors(user_id uuid,factor_type text,status text);
create function auth.jwt() returns jsonb language sql as
  $$select nullif(current_setting('request.jwt.claims',true),'')::jsonb$$;
create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean);
create table storage.objects(bucket_id text,name text);
alter table storage.buckets enable row level security;
alter table storage.objects enable row level security;
