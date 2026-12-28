# DON'T STOP — Next-Generation 3D & Online Prototype

This branch is the first implementation step for a new 3D runner and online community. It is intentionally separate from `main`; the existing classic runner remains available.

## Implemented in this branch

### WebGL 3D runner
- A dedicated `game-3d.html` entry page and procedural WebGL 3D renderer.
- Low-poly city architecture, roadside buildings and lights, three lanes, cars, barriers, construction obstacles, coins and a runner model.
- Reuses the existing runner selection, upgrades, trail effects, saves and cloud account systems.
- Keeps `game.html` as the classic runner.

### Story campaign
- Five chapters with objectives based on survival time, dodges, collected coins, combo and score.
- Campaign unlocks and rewards are stored in the player's existing save data.
- The game checks the unlocked chapter again when a chapter URL is opened.

### Friends, clans and online races
- Player search, friend requests, accept/decline/remove.
- Public clan creation, joining, member listing and leaving/owner handoff.
- Private race lobbies with six-character codes, readiness checks and host-only start.
- Supabase Realtime private Broadcast channel for live ghost-runner state.

### Community leaderboard
- Weekly and all-time boards show one best normal-run score per account.
- The Edge Function checks basic score plausibility and applies a submission rate limit.
- Scores are explicitly marked as community-submitted and not anti-cheat verified.

## Important limits of this first prototype

- The new 3D scene is procedural low-poly WebGL, not a fully asset-rich commercial 3D production yet.
- Online races are live ghost races: players appear on the same route, but each client still simulates its own obstacles and collisions. A server-authoritative race simulation, authoritative finish results, anti-cheat, ranked seasons and verified tournaments are not implemented yet.
- Friend messaging, clan roles/officer moderation, private clan invitations, advanced matchmaking and tournament brackets are not implemented yet.
- The Supabase Realtime client uses private channels and the database has RLS authorization policies. For a strict private-only project configuration, disable **Allow public access** in Supabase Dashboard → Project Settings → Realtime Settings. The game channel itself requests `private: true`.
- The new surfaces include German, English and French translations, but every dynamically generated message still needs a full in-device visual QA pass.

## Backend resources

The connected Supabase project has the three migration changes in `supabase/migrations/` and an active `ds-social` Edge Function (version 2). The migrations are already applied to that project; do not re-run the same SQL on that project. The source is checked in here for documentation and future environments.

## Build status

- **Windows:** the Electron `package.json` build file list includes the new 3D, story and online files. The Windows installer workflow runs on pushes to `main`; it has not been built from this feature branch.
- **Android:** the workflow now copies the complete 3D, story and online pages/controllers into the Capacitor web bundle and checks each local script reference before building. The regression test checks this list to prevent it being accidentally removed later.
- **Android signing:** signing credentials are read from GitHub Actions secrets (`ANDROID_SIGNING_KEYSTORE_BASE64`, `ANDROID_SIGNING_STORE_PASSWORD`, `ANDROID_SIGNING_KEY_ALIAS`, `ANDROID_SIGNING_KEY_PASSWORD`); the signing key file was removed from the current feature-branch tree. These secrets still need to be configured before a signed APK can be built.
- **Security and update compatibility:** the repository is public, and the previous signing keystore/password were present in its public source history. Treat that signing key as compromised. Because older Android APK releases already exist, do not simply replace the signing key: first plan and test an Android-compatible signing-key rotation/lineage so existing installations can accept updates. This release must not be published until that is resolved.
- **Verification:** the new static regression check is `scripts/check-nextgen.cjs`; it is wired into `npm run check` and `npm test`. A full browser/device multiplayer session has not yet been run against two real player accounts.
