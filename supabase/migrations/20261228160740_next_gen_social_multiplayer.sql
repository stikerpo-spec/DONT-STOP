create table public.ds_friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ds_friend_requests_no_self check (sender_id <> recipient_id),
  constraint ds_friend_requests_pair_unique unique (sender_id, recipient_id)
);
create index ds_friend_requests_recipient_status_idx on public.ds_friend_requests (recipient_id,status,created_at desc);
create index ds_friend_requests_sender_status_idx on public.ds_friend_requests (sender_id,status,created_at desc);

create table public.ds_clans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 28),
  tag text not null check (tag ~ '^[A-Z0-9]{2,5}$'),
  description text not null default '' check (char_length(description) <= 180),
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_public boolean not null default true,
  member_limit integer not null default 50 check (member_limit between 2 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index ds_clans_name_lower_unique on public.ds_clans (lower(name));
create unique index ds_clans_tag_unique on public.ds_clans (tag);

create table public.ds_clan_members (
  clan_id uuid not null references public.ds_clans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','officer','member')),
  joined_at timestamptz not null default now(),
  primary key (clan_id,user_id),
  constraint ds_clan_members_one_clan_per_player unique (user_id)
);
create index ds_clan_members_clan_role_idx on public.ds_clan_members (clan_id,role,joined_at);

create table public.ds_race_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-Z0-9]{6}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting','running','finished')),
  mode text not null default 'casual' check (mode in ('casual','time_attack')),
  max_players integer not null default 4 check (max_players between 2 and 4),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 minutes')
);
create index ds_race_rooms_status_expires_idx on public.ds_race_rooms (status,expires_at);

create table public.ds_race_room_members (
  room_id uuid not null references public.ds_race_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  ready boolean not null default false,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (room_id,user_id)
);
create index ds_race_room_members_user_idx on public.ds_race_room_members (user_id,joined_at desc);

create table public.ds_competitive_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  score bigint not null check (score between 0 and 20000000),
  duration_seconds integer not null check (duration_seconds between 3 and 3600),
  dodges integer not null default 0 check (dodges between 0 and 20000),
  coins_collected integer not null default 0 check (coins_collected between 0 and 100000),
  world text not null default 'city' check (world in ('city','night','desert','snow','cyber','volcano')),
  mode text not null default 'normal' check (mode in ('normal','story')),
  created_at timestamptz not null default now()
);
create index ds_competitive_scores_all_time_idx on public.ds_competitive_scores (score desc,created_at desc);
create index ds_competitive_scores_week_idx on public.ds_competitive_scores (created_at desc,score desc);

alter table public.ds_friend_requests enable row level security;
alter table public.ds_clans enable row level security;
alter table public.ds_clan_members enable row level security;
alter table public.ds_race_rooms enable row level security;
alter table public.ds_race_room_members enable row level security;
alter table public.ds_competitive_scores enable row level security;

grant select on public.ds_friend_requests to authenticated;
grant select on public.ds_clans to authenticated;
grant select on public.ds_clan_members to authenticated;
grant select on public.ds_race_rooms to authenticated;
grant select on public.ds_race_room_members to authenticated;
grant select on public.ds_competitive_scores to authenticated;

create policy ds_friend_requests_participant_read on public.ds_friend_requests
for select to authenticated using ((select auth.uid()) in (sender_id,recipient_id));

create policy ds_clans_public_or_member_read on public.ds_clans
for select to authenticated using (
  is_public or exists (
    select 1 from public.ds_clan_members m
    where m.clan_id=ds_clans.id and m.user_id=(select auth.uid())
  )
);

create policy ds_clan_members_same_clan_read on public.ds_clan_members
for select to authenticated using (
  exists (
    select 1 from public.ds_clan_members mine
    where mine.clan_id=ds_clan_members.clan_id and mine.user_id=(select auth.uid())
  )
);

create policy ds_race_rooms_participant_read on public.ds_race_rooms
for select to authenticated using (
  exists (
    select 1 from public.ds_race_room_members m
    where m.room_id=ds_race_rooms.id and m.user_id=(select auth.uid())
  )
);

create policy ds_race_room_members_participant_read on public.ds_race_room_members
for select to authenticated using (
  exists (
    select 1 from public.ds_race_room_members mine
    where mine.room_id=ds_race_room_members.room_id and mine.user_id=(select auth.uid())
  )
);

create policy ds_competitive_scores_public_read on public.ds_competitive_scores
for select to authenticated using (true);

create policy ds_nextgen_realtime_read on realtime.messages
for select to authenticated using (
  extension in ('broadcast','presence') and (
    (split_part((select realtime.topic()),':',1)='race' and exists (
      select 1 from public.ds_race_room_members m
      where m.room_id::text=split_part((select realtime.topic()),':',2) and m.user_id=(select auth.uid())
    ))
    or
    (split_part((select realtime.topic()),':',1)='clan' and exists (
      select 1 from public.ds_clan_members m
      where m.clan_id::text=split_part((select realtime.topic()),':',2) and m.user_id=(select auth.uid())
    ))
    or
    (split_part((select realtime.topic()),':',1)='dm' and exists (
      select 1 from public.ds_friend_requests f
      where f.status='accepted' and (
        (f.sender_id=(select auth.uid()) and f.recipient_id::text=split_part((select realtime.topic()),':',3) and f.sender_id::text=split_part((select realtime.topic()),':',2))
        or
        (f.recipient_id=(select auth.uid()) and f.sender_id::text=split_part((select realtime.topic()),':',3) and f.recipient_id::text=split_part((select realtime.topic()),':',2))
      )
    ))
  )
);

create policy ds_nextgen_realtime_write on realtime.messages
for insert to authenticated with check (
  extension in ('broadcast','presence') and (
    (split_part((select realtime.topic()),':',1)='race' and exists (
      select 1 from public.ds_race_room_members m
      where m.room_id::text=split_part((select realtime.topic()),':',2) and m.user_id=(select auth.uid())
    ))
    or
    (split_part((select realtime.topic()),':',1)='clan' and exists (
      select 1 from public.ds_clan_members m
      where m.clan_id::text=split_part((select realtime.topic()),':',2) and m.user_id=(select auth.uid())
    ))
    or
    (split_part((select realtime.topic()),':',1)='dm' and exists (
      select 1 from public.ds_friend_requests f
      where f.status='accepted' and (
        (f.sender_id=(select auth.uid()) and f.recipient_id::text=split_part((select realtime.topic()),':',3) and f.sender_id::text=split_part((select realtime.topic()),':',2))
        or
        (f.recipient_id=(select auth.uid()) and f.sender_id::text=split_part((select realtime.topic()),':',3) and f.recipient_id::text=split_part((select realtime.topic()),':',2))
      )
    ))
  )
);

comment on table public.ds_friend_requests is 'Friend relationships for the DONT STOP social system. Mutations are performed by the ds-social Edge Function.';
comment on table public.ds_clans is 'Public and private DONT STOP player clans.';
comment on table public.ds_race_rooms is 'Short-lived casual real-time race lobbies.';
comment on table public.ds_competitive_scores is 'Community leaderboard submissions. Client-submitted scores are not anti-cheat verified.';
