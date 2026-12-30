begin;
create table public.profiles(id uuid primary key references auth.users on delete cascade, display_name text);
create table public.cities(id uuid primary key default gen_random_uuid(), owner uuid not null unique references auth.users on delete cascade, payload jsonb not null check (octet_length(payload::text)<5000000));
create table public.city_buildings(city_id uuid references public.cities on delete cascade, tile int check(tile between 0 and 63), brand text not null, level int check(level between 1 and 3), primary key(city_id,tile));
create table public.city_snapshots(city_id uuid references public.cities on delete cascade, week int, payload jsonb not null, primary key(city_id,week));
create table public.simulation_events(id uuid primary key default gen_random_uuid(), city_id uuid not null references public.cities on delete cascade, week int, payload jsonb);
create table public.city_statistics(city_id uuid references public.cities on delete cascade, week int, scores jsonb not null, primary key(city_id,week));
create table public.genrank_snapshots(id uuid primary key default gen_random_uuid(), taken_at timestamptz default now(), payload jsonb not null);
create table public.brand_catalog(id text primary key, sector int, name text not null);
create table public.weekly_challenges(week date primary key, rules jsonb not null);
create table public.shared_cities(id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users on delete cascade, payload jsonb not null check(octet_length(payload::text)<5000000), created_at timestamptz default now());
do $$
declare t text;
begin
 foreach t in array array['profiles','cities','city_buildings','city_snapshots','simulation_events','city_statistics','genrank_snapshots','brand_catalog','weekly_challenges','shared_cities'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 end loop;
 foreach t in array array['city_buildings','city_snapshots','simulation_events','city_statistics'] loop
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy mine on public.%I for all to authenticated using (exists(select 1 from public.cities c where c.id=city_id and c.owner=(select auth.uid())))',t);
 end loop;
end $$;
grant select,insert,update,delete on public.profiles,public.cities to authenticated;
create policy mine on public.profiles for all to authenticated using(id=(select auth.uid()));
create policy mine on public.cities for all to authenticated using(owner=(select auth.uid()));
grant select(id,payload) on public.shared_cities to anon,authenticated;
grant insert(owner,payload),delete on public.shared_cities to authenticated;
create policy read_shared on public.shared_cities for select using(true);
create policy publish on public.shared_cities for insert to authenticated with check(owner=(select auth.uid()));
create policy unpublish on public.shared_cities for delete to authenticated using(owner=(select auth.uid()));
commit;
