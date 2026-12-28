# Supabase next-generation online systems

This folder contains the migration source and Edge Function source used by the next-generation DON'T STOP online prototype.

## Applied migrations

- `20261228160740_next_gen_social_multiplayer.sql`: friend requests, clans, members, race rooms, community scores and Realtime authorization policies.
- `20261228161304_fix_next_gen_membership_read_policies.sql`: non-recursive self-only membership read policies used by the channel authorization checks.
- `20261228161823_next_gen_leaderboard_query.sql`: service-role-only query that returns one best score per player.
- `20261228191349_race_room_atomic_transactions.sql`: server-only transactional room creation, joining, ready updates and race starts, plus a unique membership guard that prevents one player from joining multiple simultaneous rooms.
- `20261228201000_atomic_race_room_leave.sql`: transactional room leave and host handoff; empty rooms are removed automatically.
- `20261228203000_atomic_clan_membership.sql`: transactional clan creation, joining, leaving and owner handoff; row locks protect member limits and one-clan-per-player membership.
- `20261228210000_atomic_leaderboard_score_submission.sql`: serializes score submissions per account and enforces the cooldown in the database, closing a concurrent request race.

These migrations were already applied to the connected Supabase project. They are checked into the repository so the schema changes are documented and can be recreated in another environment. Do not apply them a second time to the same project.

## Edge Function

`functions/ds-social/index.ts` is the deployed `ds-social` function. It verifies the caller through Supabase Auth and uses a server-side secret key for table mutations. Never copy a service-role or secret key into browser code.

## Prototype status

- Friends and friend requests: database-backed.
- Clans: create, join, member list and leave/owner handoff.
- Race rooms: private lobby, ready checks, host start and private Realtime channel membership. Creation/join/readiness/start/leave checks and host handoff use database transactions and row locks so concurrent requests cannot overfill a lobby, start while another player is joining, or leave a stale host behind. Clan creation/join/leave and owner handoff use the same transaction-based pattern to enforce the member cap and unique membership.
- Live race: clients broadcast lightweight runner state, rendered as ghost runners on the 3D route. This is a live ghost-race prototype, not a server-authoritative physics simulation.
- Leaderboard: one best submitted normal-run score per account. Entries are checked for basic plausibility and the 8-second cooldown is serialized per account in the database, but scores are not anti-cheat verified.

For production-only private Realtime channels, configure the project's Realtime Settings to restrict channels to private ones. The game client already joins its race channel with `private: true`, and the RLS rules authorize membership in that room.
