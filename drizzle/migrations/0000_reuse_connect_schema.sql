create extension if not exists vector with schema extensions;

create type public.app_role as enum ('admin','user');
create type public.user_type as enum ('individual','student','ngo');
create type public.listing_type as enum ('donation','exchange','sale');
create type public.item_condition as enum ('new','like_new','good','fair');
create type public.item_status as enum ('available','reserved','completed','removed');
create type public.request_status as enum ('pending','accepted','rejected','cancelled','completed');
create type public.ngo_status as enum ('pending','verified','rejected');
create type public.report_status as enum ('pending','action_taken','dismissed');

-- ============ roles ============
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own roles or admin reads all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.admin_emails (email text primary key);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  user_type public.user_type not null default 'individual',
  city text not null default '' check (char_length(city) <= 80),
  bio text not null default '' check (char_length(bio) <= 500),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant update (full_name, user_type, city, bio) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Public can read profiles" on public.profiles for select to anon using (true);
create policy "Members can read profiles" on public.profiles for select to authenticated using (true);
create policy "Members update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null default '',
  phone text not null default '' check (char_length(phone) <= 20)
);
grant select on public.profile_private to authenticated;
grant update (phone) on public.profile_private to authenticated;
grant all on public.profile_private to service_role;
alter table public.profile_private enable row level security;
create policy "Read own private details or admin" on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Update own private details" on public.profile_private for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare _meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); _type text := _meta->>'user_type';
begin
  insert into public.profiles (id, full_name, user_type, city)
  values (new.id,
          left(coalesce(nullif(trim(_meta->>'full_name'), ''), split_part(coalesce(new.email, 'Member'), '@', 1)), 100),
          case when _type in ('individual','student','ngo') then _type::public.user_type else 'individual' end,
          left(initcap(trim(coalesce(_meta->>'city', ''))), 80))
  on conflict (id) do nothing;
  insert into public.profile_private (user_id, email, phone)
  values (new.id, coalesce(new.email, ''), left(coalesce(_meta->>'phone', ''), 20))
  on conflict (user_id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if new.email is not null and exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============ categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort int not null default 0
);
grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone can read categories" on public.categories for select to anon, authenticated using (true);
insert into public.categories (slug, name, sort) values
  ('books','Books',1),('electronics','Electronics',2),('clothing','Clothing',3),('furniture','Furniture',4),
  ('toys','Toys',5),('home-appliances','Home Appliances',6),('kitchen-items','Kitchen Items',7),
  ('sports-equipment','Sports Equipment',8),('others','Others',9);

-- ============ items ============
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  category_id uuid not null references public.categories(id),
  condition public.item_condition not null default 'good',
  listing_type public.listing_type not null,
  price numeric(10,2) check (price is null or (price > 0 and price <= 1000000)),
  city text not null check (char_length(city) between 2 and 80),
  area text not null default '' check (char_length(area) <= 80),
  images text[] not null default '{}' check (cardinality(images) <= 5),
  exchange_wants text not null default '' check (char_length(exchange_wants) <= 300),
  status public.item_status not null default 'available',
  is_sample boolean not null default false,
  embedding extensions.vector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint price_matches_type check ((listing_type = 'sale' and price is not null) or (listing_type <> 'sale' and price is null))
);
create index items_owner_idx on public.items (owner_id, created_at desc);
create index items_status_created_idx on public.items (status, created_at desc);
create index items_category_idx on public.items (category_id);
create index items_city_idx on public.items (city);
grant select on public.items to anon, authenticated;
grant insert (owner_id, title, description, category_id, condition, listing_type, price, city, area, images, exchange_wants) on public.items to authenticated;
grant update (title, description, category_id, condition, listing_type, price, city, area, images, exchange_wants, embedding) on public.items to authenticated;
grant delete on public.items to authenticated;
grant all on public.items to service_role;
alter table public.items enable row level security;

create or replace function public.items_before_write() returns trigger language plpgsql set search_path = public as $$
begin
  new.city := initcap(trim(new.city));
  new.area := initcap(trim(new.area));
  new.updated_at := now();
  return new;
end $$;
create trigger items_before_write before insert or update on public.items for each row execute function public.items_before_write();

-- ============ requests ============
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 500),
  offer text not null default '' check (char_length(offer) <= 300),
  status public.request_status not null default 'pending',
  owner_confirmed boolean not null default false,
  requester_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_item_idx on public.requests (item_id);
create index requests_requester_idx on public.requests (requester_id, created_at desc);
create index requests_owner_idx on public.requests (owner_id, created_at desc);
create unique index requests_one_open_per_user on public.requests (item_id, requester_id) where status in ('pending','accepted');
create unique index requests_one_accepted on public.requests (item_id) where status = 'accepted';
create unique index requests_one_completed on public.requests (item_id) where status = 'completed';
grant select on public.requests to authenticated;
grant all on public.requests to service_role;
alter table public.requests enable row level security;
create policy "Requester, owner or admin can read requests" on public.requests for select to authenticated
  using (requester_id = (select auth.uid()) or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create trigger requests_touch before update on public.requests for each row execute function public.touch_updated_at();

-- item policies (need requests)
create policy "Public sees active items" on public.items for select to anon using (status in ('available','reserved'));
create policy "Members see active, own and requested items" on public.items for select to authenticated
  using (status in ('available','reserved') or owner_id = (select auth.uid())
         or (select public.has_role((select auth.uid()), 'admin'))
         or id in (select item_id from public.requests where requester_id = (select auth.uid())));
create policy "Members add own items" on public.items for insert to authenticated
  with check (owner_id = (select auth.uid())
              and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended));
create policy "Owners edit own open items" on public.items for update to authenticated
  using (owner_id = (select auth.uid()) and status in ('available','removed'))
  with check (owner_id = (select auth.uid()));
create policy "Owners or admins delete items without open requests" on public.items for delete to authenticated
  using ((owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
         and status in ('available','removed')
         and not exists (select 1 from public.requests r where r.item_id = items.id and r.status in ('pending','accepted')));

-- ============ transactions ============
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.items(id) on delete set null,
  request_id uuid unique references public.requests(id) on delete set null,
  item_title text not null,
  listing_type public.listing_type not null,
  category_name text not null default '',
  price numeric(10,2),
  city text not null default '',
  giver_id uuid references public.profiles(id) on delete set null,
  receiver_id uuid references public.profiles(id) on delete set null,
  completed_at timestamptz not null default now()
);
create index transactions_giver_idx on public.transactions (giver_id, completed_at desc);
create index transactions_receiver_idx on public.transactions (receiver_id, completed_at desc);
create index transactions_item_idx on public.transactions (item_id);
grant select on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
create policy "Participants or admin read transactions" on public.transactions for select to authenticated
  using (giver_id = (select auth.uid()) or receiver_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- ============ notifications ============
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  link text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Update own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own notifications" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.notify(_user uuid, _type text, _title text, _body text, _link text) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, type, title, body, link) values (_user, _type, _title, coalesce(_body,''), coalesce(_link,''));
$$;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

-- ============ blocks ============
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);
grant select, insert, delete on public.blocks to authenticated;
grant all on public.blocks to service_role;
alter table public.blocks enable row level security;
create policy "Read own blocks" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "Create own blocks" on public.blocks for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "Remove own blocks" on public.blocks for delete to authenticated using (blocker_id = (select auth.uid()));

create or replace function public.is_blocked_between(_a uuid, _b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker_id = _a and blocked_id = _b) or (blocker_id = _b and blocked_id = _a))
$$;
revoke execute on function public.is_blocked_between(uuid, uuid) from public, anon, authenticated;

-- ============ request workflow ============
create or replace function public.create_request(_item uuid, _message text default '', _offer text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _owner uuid; _status public.item_status; _type public.listing_type; _title text; _sample boolean; _id uuid;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  select owner_id, status, listing_type, title, is_sample into _owner, _status, _type, _title, _sample from public.items where id = _item for update;
  if not found then raise exception 'Item not found'; end if;
  if _owner is null or _sample then raise exception 'This is a sample listing and cannot be requested'; end if;
  if _owner = _uid then raise exception 'You cannot request your own item'; end if;
  if _status <> 'available' then raise exception 'This item is no longer available'; end if;
  if exists (select 1 from public.profiles where id = _uid and is_suspended) then raise exception 'Your account is suspended'; end if;
  if public.is_blocked_between(_uid, _owner) then raise exception 'You cannot request this item'; end if;
  if exists (select 1 from public.requests where item_id = _item and requester_id = _uid and status in ('pending','accepted')) then
    raise exception 'You already have an open request for this item';
  end if;
  if _type = 'exchange' and coalesce(trim(_offer), '') = '' then raise exception 'Tell the owner what you can offer in exchange'; end if;
  insert into public.requests (item_id, requester_id, owner_id, message, offer)
  values (_item, _uid, _owner, left(coalesce(trim(_message), ''), 500), left(coalesce(trim(_offer), ''), 300)) returning id into _id;
  perform public.notify(_owner, 'request', 'New request for "' || _title || '"', 'Someone is interested in your item. Review the request to accept or decline.', '/my-requests');
  return _id;
end $$;

create or replace function public.respond_to_request(_request uuid, _action text)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); r public.requests; _title text; _istatus public.item_status;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  select * into r from public.requests where id = _request for update;
  if not found then raise exception 'Request not found'; end if;
  select title, status into _title, _istatus from public.items where id = r.item_id for update;
  if _action = 'accept' then
    if _uid <> r.owner_id then raise exception 'Only the item owner can accept'; end if;
    if r.status <> 'pending' then raise exception 'This request is no longer pending'; end if;
    if _istatus <> 'available' then raise exception 'This item already has an accepted request'; end if;
    update public.requests set status = 'accepted' where id = r.id;
    update public.items set status = 'reserved' where id = r.item_id;
    perform public.notify(r.requester_id, 'request', 'Request accepted', 'Your request for "' || _title || '" was accepted. Message the owner to arrange the handover.', '/my-requests');
  elsif _action = 'reject' then
    if _uid <> r.owner_id then raise exception 'Only the item owner can decline'; end if;
    if r.status <> 'pending' then raise exception 'This request is no longer pending'; end if;
    update public.requests set status = 'rejected' where id = r.id;
    perform public.notify(r.requester_id, 'request', 'Request declined', 'Your request for "' || _title || '" was declined.', '/my-requests');
  elsif _action = 'cancel' then
    if not ((_uid = r.requester_id and r.status in ('pending','accepted')) or (_uid = r.owner_id and r.status = 'accepted')) then
      raise exception 'This request cannot be cancelled';
    end if;
    update public.requests set status = 'cancelled', owner_confirmed = false, requester_confirmed = false where id = r.id;
    if r.status = 'accepted' then update public.items set status = 'available' where id = r.item_id and status = 'reserved'; end if;
    perform public.notify(case when _uid = r.requester_id then r.owner_id else r.requester_id end, 'request', 'Request cancelled',
      'The request for "' || _title || '" was cancelled.', '/my-requests');
  else
    raise exception 'Unknown action';
  end if;
end $$;

create or replace function public.confirm_request(_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); r public.requests; _title text; _type public.listing_type; _price numeric; _city text; _cat text; _images text[];
  _oc boolean; _rc boolean; _other record;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  select * into r from public.requests where id = _request for update;
  if not found then raise exception 'Request not found'; end if;
  if _uid not in (r.owner_id, r.requester_id) then raise exception 'Not allowed'; end if;
  if r.status <> 'accepted' then raise exception 'Only accepted requests can be completed'; end if;
  select i.title, i.listing_type, i.price, i.city, c.name, i.images into _title, _type, _price, _city, _cat, _images
    from public.items i join public.categories c on c.id = i.category_id where i.id = r.item_id for update of i;
  _oc := r.owner_confirmed; _rc := r.requester_confirmed;
  if _type = 'exchange' then
    if _uid = r.owner_id then _oc := true; else _rc := true; end if;
  else
    if _uid <> r.owner_id then raise exception 'Only the item owner can confirm completion'; end if;
    _oc := true; _rc := true;
  end if;
  if not (_oc and _rc) then
    update public.requests set owner_confirmed = _oc, requester_confirmed = _rc where id = r.id;
    perform public.notify(case when _uid = r.owner_id then r.requester_id else r.owner_id end, 'transaction', 'Exchange waiting for your confirmation',
      'The other member confirmed the exchange of "' || _title || '". Confirm on your side to complete it.', '/my-requests');
    return jsonb_build_object('completed', false, 'image_paths', '[]'::jsonb);
  end if;
  update public.requests set status = 'completed', owner_confirmed = true, requester_confirmed = true where id = r.id;
  for _other in select id, requester_id from public.requests where item_id = r.item_id and status = 'pending' loop
    update public.requests set status = 'rejected' where id = _other.id;
    perform public.notify(_other.requester_id, 'request', 'Item no longer available', '"' || _title || '" has gone to another member.', '/my-requests');
  end loop;
  update public.items set status = 'completed', completed_at = now(), images = '{}', embedding = null where id = r.item_id;
  insert into public.transactions (item_id, request_id, item_title, listing_type, category_name, price, city, giver_id, receiver_id)
  values (r.item_id, r.id, _title, _type, _cat, _price, _city, r.owner_id, r.requester_id);
  perform public.notify(r.requester_id, 'transaction', 'Completed: ' || _title, 'This ' || _type::text || ' is complete. Thank you for reusing!', '/transactions');
  perform public.notify(r.owner_id, 'transaction', 'Completed: ' || _title, 'This ' || _type::text || ' is complete and the listing was removed from browsing.', '/transactions');
  return jsonb_build_object('completed', true, 'image_paths', to_jsonb(_images));
end $$;

create or replace function public.set_item_visibility(_item uuid, _visible boolean)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _owner uuid; _status public.item_status; _title text; _admin boolean; _other record;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  select owner_id, status, title into _owner, _status, _title from public.items where id = _item for update;
  if not found then raise exception 'Item not found'; end if;
  _admin := public.has_role(_uid, 'admin');
  if not (_owner = _uid or _admin) then raise exception 'Not allowed'; end if;
  if _visible then
    if _status <> 'removed' then raise exception 'Only hidden listings can be shown again'; end if;
    update public.items set status = 'available' where id = _item;
  else
    if _status <> 'available' then raise exception 'Listings with an accepted request or a completed transaction cannot be hidden'; end if;
    for _other in select id, requester_id from public.requests where item_id = _item and status = 'pending' loop
      update public.requests set status = 'rejected' where id = _other.id;
      perform public.notify(_other.requester_id, 'request', 'Item no longer available', '"' || _title || '" was taken down.', '/my-requests');
    end loop;
    update public.items set status = 'removed' where id = _item;
    if _admin and _owner is not null and _owner <> _uid then
      perform public.notify(_owner, 'moderation', 'Listing removed by an administrator', '"' || _title || '" was removed from browsing.', '/my-listings');
    end if;
  end if;
end $$;

-- ============ messaging ============
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  last_message_preview text not null default '',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (user_a <> user_b)
);
create unique index conversations_pair_idx on public.conversations (least(user_a, user_b), greatest(user_a, user_b));
create index conversations_a_idx on public.conversations (user_a, last_message_at desc);
create index conversations_b_idx on public.conversations (user_b, last_message_at desc);
create index conversations_item_idx on public.conversations (item_id);
grant select on public.conversations to authenticated;
grant all on public.conversations to service_role;
alter table public.conversations enable row level security;
create policy "Participants read conversations" on public.conversations for select to authenticated
  using (user_a = (select auth.uid()) or user_b = (select auth.uid()));

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_sender_idx on public.messages (sender_id);
grant select on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Participants read messages" on public.messages for select to authenticated
  using (conversation_id in (select id from public.conversations where user_a = (select auth.uid()) or user_b = (select auth.uid())));

create or replace function public.start_conversation(_other uuid, _item uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _id uuid;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  if _other = _uid then raise exception 'You cannot message yourself'; end if;
  if not exists (select 1 from public.profiles where id = _other) then raise exception 'Member not found'; end if;
  if public.is_blocked_between(_uid, _other) then raise exception 'You cannot message this member'; end if;
  select id into _id from public.conversations where least(user_a, user_b) = least(_uid, _other) and greatest(user_a, user_b) = greatest(_uid, _other);
  if _id is null then
    insert into public.conversations (user_a, user_b, item_id) values (_uid, _other, _item) returning id into _id;
  elsif _item is not null then
    update public.conversations set item_id = _item where id = _id;
  end if;
  return _id;
end $$;

create or replace function public.send_message(_conversation uuid, _body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); c public.conversations; _other uuid; _id uuid; _text text := trim(coalesce(_body, '')); _link text;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  select * into c from public.conversations where id = _conversation;
  if not found or _uid not in (c.user_a, c.user_b) then raise exception 'Conversation not found'; end if;
  if char_length(_text) < 1 or char_length(_text) > 2000 then raise exception 'Messages must be 1 to 2000 characters'; end if;
  _other := case when c.user_a = _uid then c.user_b else c.user_a end;
  if public.is_blocked_between(_uid, _other) then raise exception 'You cannot message this member'; end if;
  if exists (select 1 from public.profiles where id = _uid and is_suspended) then raise exception 'Your account is suspended'; end if;
  insert into public.messages (conversation_id, sender_id, body) values (_conversation, _uid, _text) returning id into _id;
  update public.conversations set last_message_at = now(), last_message_preview = left(_text, 120) where id = _conversation;
  _link := '/messages?c=' || _conversation::text;
  if not exists (select 1 from public.notifications where user_id = _other and type = 'message' and link = _link and not is_read) then
    perform public.notify(_other, 'message', 'New message', (select full_name from public.profiles where id = _uid) || ' sent you a message.', _link);
  end if;
  return _id;
end $$;

create or replace function public.mark_conversation_read(_conversation uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  if not exists (select 1 from public.conversations where id = _conversation and _uid in (user_a, user_b)) then return; end if;
  update public.messages set read_at = now() where conversation_id = _conversation and sender_id <> _uid and read_at is null;
  update public.notifications set is_read = true where user_id = _uid and type = 'message' and link = '/messages?c=' || _conversation::text and not is_read;
end $$;

-- ============ NGOs ============
create table public.ngo_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  org_name text not null check (char_length(org_name) between 2 and 120),
  registration_number text not null default '' check (char_length(registration_number) <= 60),
  description text not null default '' check (char_length(description) <= 1500),
  focus_areas text not null default '' check (char_length(focus_areas) <= 200),
  city text not null default '' check (char_length(city) <= 80),
  contact_email text not null default '' check (char_length(contact_email) <= 200),
  contact_phone text not null default '' check (char_length(contact_phone) <= 20),
  website text not null default '' check (char_length(website) <= 200),
  verification_status public.ngo_status not null default 'pending',
  admin_note text not null default '',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ngo_profiles_status_idx on public.ngo_profiles (verification_status);
grant select on public.ngo_profiles to anon, authenticated;
grant insert (user_id, org_name, registration_number, description, focus_areas, city, contact_email, contact_phone, website) on public.ngo_profiles to authenticated;
grant update (org_name, registration_number, description, focus_areas, city, contact_email, contact_phone, website) on public.ngo_profiles to authenticated;
grant all on public.ngo_profiles to service_role;
alter table public.ngo_profiles enable row level security;
create policy "Public sees verified NGOs" on public.ngo_profiles for select to anon using (verification_status = 'verified');
create policy "Members see verified NGOs, own NGO; admins all" on public.ngo_profiles for select to authenticated
  using (verification_status = 'verified' or user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Create own NGO profile" on public.ngo_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own NGO profile" on public.ngo_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create trigger ngo_profiles_touch before update on public.ngo_profiles for each row execute function public.touch_updated_at();

create table public.ngo_needs (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngo_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 800),
  category_id uuid references public.categories(id),
  quantity int not null default 1 check (quantity between 1 and 10000),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
create index ngo_needs_ngo_idx on public.ngo_needs (ngo_id, created_at desc);
create index ngo_needs_category_idx on public.ngo_needs (category_id);
grant select on public.ngo_needs to anon, authenticated;
grant insert, update, delete on public.ngo_needs to authenticated;
grant all on public.ngo_needs to service_role;
alter table public.ngo_needs enable row level security;
create policy "Public sees open needs of verified NGOs" on public.ngo_needs for select to anon
  using (is_open and ngo_id in (select id from public.ngo_profiles where verification_status = 'verified'));
create policy "Members see open needs and own needs" on public.ngo_needs for select to authenticated
  using ((is_open and ngo_id in (select id from public.ngo_profiles where verification_status = 'verified'))
         or ngo_id in (select id from public.ngo_profiles where user_id = (select auth.uid()))
         or (select public.has_role((select auth.uid()), 'admin')));
create policy "Verified NGOs add needs" on public.ngo_needs for insert to authenticated
  with check (ngo_id in (select id from public.ngo_profiles where user_id = (select auth.uid()) and verification_status = 'verified'));
create policy "NGOs update own needs" on public.ngo_needs for update to authenticated
  using (ngo_id in (select id from public.ngo_profiles where user_id = (select auth.uid())))
  with check (ngo_id in (select id from public.ngo_profiles where user_id = (select auth.uid()) and verification_status = 'verified'));
create policy "NGOs delete own needs" on public.ngo_needs for delete to authenticated
  using (ngo_id in (select id from public.ngo_profiles where user_id = (select auth.uid())));

-- ============ reports & contact ============
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null check (char_length(reason) between 2 and 80),
  details text not null default '' check (char_length(details) <= 1000),
  status public.report_status not null default 'pending',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_reporter_idx on public.reports (reporter_id);
create index reports_item_idx on public.reports (item_id);
create index reports_user_idx on public.reports (reported_user_id);
grant select on public.reports to authenticated;
grant insert (reporter_id, item_id, reported_user_id, reason, details) on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Reporter or admin reads reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Members file reports" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (item_id is not null or reported_user_id is not null));

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  subject text not null default '' check (char_length(subject) <= 150),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);
grant insert (name, email, subject, message) on public.contact_messages to anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Visitors send contact messages" on public.contact_messages for insert to anon
  with check (char_length(message) between 1 and 2000 and position('@' in email) > 1);
create policy "Members send contact messages" on public.contact_messages for insert to authenticated
  with check (char_length(message) between 1 and 2000 and position('@' in email) > 1);
create policy "Admins read contact messages" on public.contact_messages for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete contact messages" on public.contact_messages for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- ============ admin actions ============
create or replace function public.admin_set_suspended(_user uuid, _suspended boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _user = auth.uid() then raise exception 'You cannot suspend yourself'; end if;
  update public.profiles set is_suspended = _suspended where id = _user;
  perform public.notify(_user, 'moderation', case when _suspended then 'Your account was suspended' else 'Your account was reinstated' end,
    case when _suspended then 'You can no longer list items, send requests or messages. Contact support if you think this is a mistake.' else 'You can use ReUse Connect normally again.' end, '/help');
end $$;

create or replace function public.admin_set_admin(_user uuid, _is_admin boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _user = auth.uid() then raise exception 'You cannot change your own administrator role'; end if;
  if _is_admin then insert into public.user_roles (user_id, role) values (_user, 'admin') on conflict do nothing;
  else delete from public.user_roles where user_id = _user and role = 'admin'; end if;
end $$;

create or replace function public.admin_set_ngo_status(_ngo uuid, _status public.ngo_status, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare _owner uuid; _name text;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  update public.ngo_profiles set verification_status = _status, admin_note = left(coalesce(_note, ''), 500),
    verified_at = case when _status = 'verified' then now() else null end
  where id = _ngo returning user_id, org_name into _owner, _name;
  if not found then raise exception 'NGO not found'; end if;
  perform public.notify(_owner, 'ngo', 'NGO verification: ' || _status::text, _name || ' is now marked as ' || _status::text || '.', '/ngo-profile');
end $$;

create or replace function public.admin_resolve_report(_report uuid, _status public.report_status, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  update public.reports set status = _status, admin_note = left(coalesce(_note, ''), 500),
    resolved_at = case when _status = 'pending' then null else now() end where id = _report;
  if not found then raise exception 'Report not found'; end if;
end $$;

create or replace function public.admin_delete_samples()
returns int language plpgsql security definer set search_path = public as $$
declare _n int;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  delete from public.items where is_sample; get diagnostics _n = row_count; return _n;
end $$;

-- ============ statistics ============
create or replace function public.platform_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total_reused', (select count(*) from public.transactions),
    'donations', (select count(*) from public.transactions where listing_type = 'donation'),
    'exchanges', (select count(*) from public.transactions where listing_type = 'exchange'),
    'sales', (select count(*) from public.transactions where listing_type = 'sale'),
    'members', (select count(*) from public.profiles),
    'contributors', (select count(distinct giver_id) from public.transactions),
    'active_listings', (select count(*) from public.items where status = 'available' and not is_sample),
    'verified_ngos', (select count(*) from public.ngo_profiles where verification_status = 'verified'),
    'by_category', coalesce((select jsonb_agg(jsonb_build_object('name', category_name, 'count', n) order by n desc)
                    from (select category_name, count(*) n from public.transactions group by category_name) s), '[]'::jsonb))
$$;
revoke execute on function public.platform_stats() from public;
grant execute on function public.platform_stats() to anon, authenticated, service_role;

create or replace function public.available_cities()
returns table (city text, item_count bigint) language sql stable security invoker set search_path = public as $$
  select city, count(*) from public.items where status = 'available' group by city order by count(*) desc, city limit 200
$$;
revoke execute on function public.available_cities() from public;
grant execute on function public.available_cities() to anon, authenticated, service_role;

create or replace function public.dashboard_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total_items', (select count(*) from public.items where owner_id = auth.uid()),
    'active_listings', (select count(*) from public.items where owner_id = auth.uid() and status in ('available','reserved')),
    'donations', (select count(*) from public.transactions where giver_id = auth.uid() and listing_type = 'donation'),
    'sales', (select count(*) from public.transactions where giver_id = auth.uid() and listing_type = 'sale'),
    'exchanges', (select count(*) from public.transactions where listing_type = 'exchange' and auth.uid() in (giver_id, receiver_id)),
    'received', (select count(*) from public.transactions where receiver_id = auth.uid() and listing_type <> 'exchange'),
    'pending_incoming', (select count(*) from public.requests where owner_id = auth.uid() and status = 'pending'),
    'pending_outgoing', (select count(*) from public.requests where requester_id = auth.uid() and status = 'pending'),
    'unread_notifications', (select count(*) from public.notifications where user_id = auth.uid() and not is_read))
$$;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'suspended', (select count(*) from public.profiles where is_suspended),
    'active_listings', (select count(*) from public.items where status in ('available','reserved')),
    'sample_listings', (select count(*) from public.items where is_sample),
    'completed_transactions', (select count(*) from public.transactions),
    'open_requests', (select count(*) from public.requests where status in ('pending','accepted')),
    'pending_reports', (select count(*) from public.reports where status = 'pending'),
    'pending_ngos', (select count(*) from public.ngo_profiles where verification_status = 'pending'),
    'contact_messages', (select count(*) from public.contact_messages),
    'users_by_type', coalesce((select jsonb_agg(jsonb_build_object('name', user_type, 'count', n)) from (select user_type, count(*) n from public.profiles group by user_type) s), '[]'::jsonb),
    'listings_by_type', coalesce((select jsonb_agg(jsonb_build_object('name', listing_type, 'count', n)) from (select listing_type, count(*) n from public.items where not is_sample group by listing_type) s), '[]'::jsonb),
    'listings_by_category', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'count', n) order by n desc) from (select c.name, count(*) n from public.items i join public.categories c on c.id = i.category_id where not i.is_sample group by c.name) s), '[]'::jsonb),
    'signups_by_day', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'count', n) order by d) from (select to_char(created_at, 'YYYY-MM-DD') d, count(*) n from public.profiles where created_at > now() - interval '30 days' group by 1) s), '[]'::jsonb),
    'transactions_by_day', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'count', n) order by d) from (select to_char(completed_at, 'YYYY-MM-DD') d, count(*) n from public.transactions where completed_at > now() - interval '30 days' group by 1) s), '[]'::jsonb));
end $$;

create or replace function public.admin_storage_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  return (
    with objs as (select name, coalesce((metadata->>'size')::bigint, 0) size from storage.objects where bucket_id = 'item-images'),
         refs as (select distinct unnest(images) path from public.items),
         orphans as (select o.name, o.size from objs o where not exists (select 1 from refs r where r.path = o.name))
    select jsonb_build_object(
      'file_count', (select count(*) from objs),
      'total_bytes', (select coalesce(sum(size), 0) from objs),
      'orphan_count', (select count(*) from orphans),
      'orphan_bytes', (select coalesce(sum(size), 0) from orphans),
      'orphan_paths', coalesce((select jsonb_agg(name) from (select name from orphans limit 500) s), '[]'::jsonb),
      'completed_items', (select count(*) from public.items where status = 'completed'),
      'hidden_with_images', (select count(*) from public.items where status = 'removed' and cardinality(images) > 0)));
end $$;

-- ============ AI search ============
create or replace function public.match_items(_embedding text, _limit int default 12)
returns table (id uuid, similarity float) language sql stable security invoker set search_path = public, extensions as $$
  select i.id, 1 - (i.embedding <=> _embedding::vector) from public.items i
  where i.status = 'available' and i.embedding is not null
  order by i.embedding <=> _embedding::vector limit least(greatest(_limit, 1), 30)
$$;

create or replace function public.recommend_items(_limit int default 8)
returns table (id uuid, similarity float) language sql stable security invoker set search_path = public, extensions as $$
  with taste as (
    select avg(i.embedding) v from public.items i
    where i.embedding is not null and (i.id in (select item_id from public.requests where requester_id = auth.uid()))
  )
  select i.id, 1 - (i.embedding <=> t.v) from public.items i, taste t
  where t.v is not null and i.status = 'available' and i.embedding is not null and i.owner_id is distinct from auth.uid()
    and i.id not in (select item_id from public.requests where requester_id = auth.uid())
  order by i.embedding <=> t.v limit least(greatest(_limit, 1), 20)
$$;

-- lock down function execution
do $$
declare f text;
begin
  foreach f in array array[
    'create_request(uuid, text, text)','respond_to_request(uuid, text)','confirm_request(uuid)','set_item_visibility(uuid, boolean)',
    'start_conversation(uuid, uuid)','send_message(uuid, text)','mark_conversation_read(uuid)',
    'admin_set_suspended(uuid, boolean)','admin_set_admin(uuid, boolean)','admin_set_ngo_status(uuid, public.ngo_status, text)',
    'admin_resolve_report(uuid, public.report_status, text)','admin_delete_samples()','dashboard_stats()','admin_stats()',
    'admin_storage_overview()','match_items(text, int)','recommend_items(int)']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;

-- ============ photo storage rules ============
create policy "Item photos are viewable" on storage.objects for select to anon, authenticated using (bucket_id = 'item-images');
create policy "Members upload photos to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Members delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);