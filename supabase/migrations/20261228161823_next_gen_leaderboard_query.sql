create or replace function public.ds_leaderboard_entries(
  p_since timestamptz default null,
  p_limit integer default 100
)
returns table (
  user_id uuid, display_name text, score bigint, duration_seconds integer,
  dodges integer, coins_collected integer, world text, created_at timestamptz
)
language sql stable security invoker set search_path=public
as $$
  with player_best as (
    select distinct on (s.user_id)
      s.user_id,s.display_name,s.score,s.duration_seconds,s.dodges,s.coins_collected,s.world,s.created_at
    from public.ds_competitive_scores s
    where p_since is null or s.created_at>=p_since
    order by s.user_id,s.score desc,s.created_at asc
  )
  select * from player_best order by score desc,created_at asc
  limit greatest(1,least(coalesce(p_limit,100),100));
$$;
revoke all on function public.ds_leaderboard_entries(timestamptz,integer) from public,anon,authenticated;
grant execute on function public.ds_leaderboard_entries(timestamptz,integer) to service_role;
comment on function public.ds_leaderboard_entries(timestamptz,integer) is 'Returns one highest submitted community score per player. Scores are not anti-cheat verified.';
