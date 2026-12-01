create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text,
  bio text,
  avatar_url text,
  phone text,
  email text,
  pro_plan text not null default 'free' check (pro_plan in ('free', 'monthly', 'lifetime')),
  pro_expires_at timestamptz,
  theme text not null default 'obsidian' check (theme in ('obsidian', 'gold', 'emerald')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,30}$')
);

create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

create table if not exists public.bio_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  url text not null check (url ~* '^https?://'),
  icon text,
  highlight boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  clicks bigint not null default 0 check (clicks >= 0),
  created_at timestamptz not null default now()
);

create index if not exists bio_links_profile_sort_idx on public.bio_links (profile_id, sort_order);

create table if not exists public.short_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Za-z0-9_-]{3,40}$'),
  destination_url text not null check (destination_url ~* '^https?://'),
  clicks bigint not null default 0 check (clicks >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.link_clicks (
  id uuid primary key default gen_random_uuid(),
  short_link_id uuid references public.short_links(id) on delete cascade,
  bio_link_id uuid references public.bio_links(id) on delete cascade,
  referrer text,
  device text,
  created_at timestamptz not null default now(),
  constraint link_clicks_one_target check (
    (short_link_id is not null and bio_link_id is null) or
    (short_link_id is null and bio_link_id is not null)
  )
);

create index if not exists link_clicks_short_created_idx on public.link_clicks (short_link_id, created_at desc);
create index if not exists link_clicks_bio_created_idx on public.link_clicks (bio_link_id, created_at desc);

create table if not exists public.profile_views (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists profile_views_profile_created_idx on public.profile_views (profile_id, created_at desc);

create table if not exists public.link_payments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  paystack_reference text not null unique,
  plan text not null check (plan in ('monthly', 'lifetime')),
  amount_kobo integer not null check (amount_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'verified' check (status in ('pending', 'verified', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists link_payments_profile_created_idx on public.link_payments (profile_id, created_at desc);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  if requested_username !~ '^[a-z0-9_]{3,30}$' then
    raise exception 'A valid username is required';
  end if;
  insert into public.profiles (id, username, display_name, email)
  values (
    new.id,
    requested_username,
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    case when new.email like '%@login.ziza.invalid' then null else new.email end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_ziza_profile on auth.users;
create trigger on_auth_user_created_ziza_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.enforce_link_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  profile_row public.profiles%rowtype;
  current_count bigint;
  free_limit integer;
begin
  select * into profile_row from public.profiles where id = new.profile_id for update;
  if not found then
    raise exception 'Profile not found';
  end if;
  if profile_row.pro_plan = 'lifetime' or
     (profile_row.pro_plan = 'monthly' and profile_row.pro_expires_at > now()) then
    return new;
  end if;
  if tg_table_name = 'bio_links' then
    free_limit := 5;
    select count(*) into current_count from public.bio_links where profile_id = new.profile_id;
  else
    free_limit := 3;
    select count(*) into current_count from public.short_links where profile_id = new.profile_id;
  end if;
  if current_count >= free_limit then
    raise exception 'Free plan limit reached; upgrade to Ziza Link Pro for unlimited links';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_bio_link_plan_limit on public.bio_links;
create trigger enforce_bio_link_plan_limit before insert on public.bio_links
  for each row execute function public.enforce_link_plan_limit();
drop trigger if exists enforce_short_link_plan_limit on public.short_links;
create trigger enforce_short_link_plan_limit before insert on public.short_links
  for each row execute function public.enforce_link_plan_limit();

create or replace function public.increment_link_click(
  p_short_code text default null,
  p_bio_link_id uuid default null,
  p_referrer text default null,
  p_device text default null
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  link_row public.short_links%rowtype;
  bio_row public.bio_links%rowtype;
begin
  if p_short_code is not null and p_bio_link_id is null then
    update public.short_links
      set clicks = clicks + 1
      where code = p_short_code
      returning * into link_row;
    if not found then return null; end if;
    insert into public.link_clicks (short_link_id, referrer, device)
      values (link_row.id, left(p_referrer, 2048), left(p_device, 500));
    return link_row.destination_url;
  elsif p_short_code is null and p_bio_link_id is not null then
    update public.bio_links
      set clicks = clicks + 1
      where id = p_bio_link_id and is_active = true
      returning * into bio_row;
    if not found then return null; end if;
    insert into public.link_clicks (bio_link_id, referrer, device)
      values (bio_row.id, left(p_referrer, 2048), left(p_device, 500));
    return bio_row.url;
  end if;
  raise exception 'Provide exactly one short-link code or bio-link id';
end;
$$;

create or replace function public.apply_verified_link_payment(
  p_profile_id uuid,
  p_reference text,
  p_plan text,
  p_amount_kobo integer
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inserted_count integer;
begin
  if p_plan not in ('monthly', 'lifetime') then raise exception 'Invalid plan'; end if;
  insert into public.link_payments (profile_id, paystack_reference, plan, amount_kobo, status)
  values (p_profile_id, p_reference, p_plan, p_amount_kobo, 'verified')
  on conflict (paystack_reference) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then return; end if;
  if p_plan = 'lifetime' then
    update public.profiles set pro_plan = 'lifetime', pro_expires_at = null, updated_at = now() where id = p_profile_id;
  else
    update public.profiles
      set pro_plan = 'monthly',
          pro_expires_at = greatest(coalesce(pro_expires_at, now()), now()) + interval '1 month',
          updated_at = now()
      where id = p_profile_id and pro_plan <> 'lifetime';
  end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.bio_links enable row level security;
alter table public.short_links enable row level security;
alter table public.link_clicks enable row level security;
alter table public.profile_views enable row level security;
alter table public.link_payments enable row level security;

drop policy if exists "Public profiles are readable" on public.profiles;
create policy "Public profiles are readable" on public.profiles for select using (true);
drop policy if exists "Owners insert their profile" on public.profiles;
create policy "Owners insert their profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Owners update their profile" on public.profiles;
create policy "Owners update their profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Public active bio links and owners can read" on public.bio_links;
create policy "Public active bio links and owners can read" on public.bio_links for select using (is_active or auth.uid() = profile_id);
drop policy if exists "Owners manage their bio links" on public.bio_links;
create policy "Owners manage their bio links" on public.bio_links for all to authenticated using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

drop policy if exists "Owners read their short links" on public.short_links;
create policy "Owners read their short links" on public.short_links for select to authenticated using (auth.uid() = profile_id);
drop policy if exists "Owners manage their short links" on public.short_links;
create policy "Owners manage their short links" on public.short_links for all to authenticated using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

drop policy if exists "Owners read click analytics" on public.link_clicks;
create policy "Owners read click analytics" on public.link_clicks for select to authenticated using (
  exists (select 1 from public.short_links s where s.id = short_link_id and s.profile_id = auth.uid()) or
  exists (select 1 from public.bio_links b where b.id = bio_link_id and b.profile_id = auth.uid())
);

drop policy if exists "Anyone can record a profile view" on public.profile_views;
create policy "Anyone can record a profile view" on public.profile_views for insert with check (true);
drop policy if exists "Owners read profile views" on public.profile_views;
create policy "Owners read profile views" on public.profile_views for select to authenticated using (auth.uid() = profile_id);

drop policy if exists "Owners read their payments" on public.link_payments;
create policy "Owners read their payments" on public.link_payments for select to authenticated using (auth.uid() = profile_id);

revoke all on function public.increment_link_click(text, uuid, text, text) from public;
grant execute on function public.increment_link_click(text, uuid, text, text) to anon, authenticated;
revoke all on function public.apply_verified_link_payment(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.apply_verified_link_payment(uuid, text, text, integer) to service_role;

revoke all on public.profiles, public.bio_links, public.short_links, public.link_clicks, public.profile_views, public.link_payments from anon, authenticated;
grant select on public.profiles, public.bio_links to anon, authenticated;
grant insert (id, username, display_name, email) on public.profiles to authenticated;
grant update (id, username, display_name, bio, avatar_url, phone, email, theme) on public.profiles to authenticated;
grant delete on public.bio_links, public.short_links to authenticated;
grant select on public.short_links, public.link_clicks, public.profile_views, public.link_payments to authenticated;
grant insert (profile_id, title, url, icon, highlight, is_active, sort_order) on public.bio_links to authenticated;
grant update (title, url, icon, highlight, is_active, sort_order) on public.bio_links to authenticated;
grant insert (profile_id, code, destination_url) on public.short_links to authenticated;
grant update (code, destination_url) on public.short_links to authenticated;
grant insert on public.profile_views to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'short_links') then
      alter publication supabase_realtime add table public.short_links;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bio_links') then
      alter publication supabase_realtime add table public.bio_links;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profile_views') then
      alter publication supabase_realtime add table public.profile_views;
    end if;
  end if;
end;
$$;
