drop policy if exists ds_clan_members_same_clan_read on public.ds_clan_members;
create policy ds_clan_members_self_read on public.ds_clan_members
for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists ds_race_room_members_participant_read on public.ds_race_room_members;
create policy ds_race_room_members_self_read on public.ds_race_room_members
for select to authenticated using ((select auth.uid())=user_id);
