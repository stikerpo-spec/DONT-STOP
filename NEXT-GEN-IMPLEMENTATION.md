# DON'T STOP — Next-Generation 3D & Online Prototype

This branch is the first implementation step for a new 3D runner and online community. It remains separate from `main`; the existing classic runner remains available.

## Implemented in this branch

### WebGL 3D runner
- Dedicated `game-3d.html` entry page and procedural WebGL 3D renderer.
- Low-poly city architecture, roadside buildings and lights, three lanes, cars, barriers, construction obstacles, coins and a runner model.
- Reuses existing runner selection, upgrades, trail effects, saves and cloud account systems.
- Keeps `game.html` as the classic runner.
- Detects renderer startup failure and provides a route back to the classic game.

### Story campaign
- Five chapters with objectives based on survival time, dodges, collected coins, combo and score.
- Campaign unlocks and rewards are stored in the player's existing save data.
- The game checks the unlocked chapter again when a chapter URL is opened.

### Friends, clans and online races
- Player search, friend requests, accept/decline/remove.
- Public clan creation, joining, member listing and leaving/owner handoff.
- Private race lobbies with six-character codes, readiness checks and host-only start.
- Supabase Realtime private Broadcast channel for live ghost-runner state.
- Race room create/join/ready/start/leave operations are transaction-backed. Database locks prevent concurrent joins from exceeding the room capacity or starting while another join is in progress.
- A player can only belong to one active race room. Leaving a room transfers the host or removes the empty room.
- Clan create/join/leave and owner handoff are transaction-backed. The 50-member limit and one-clan-per-player constraint are enforced in the database.
- The multiplayer pause overlay has a dedicated resume action; solo pause keeps its original resume control. The race overlay also has a leave action and attempts best-effort cleanup when the page closes.

### Community leaderboard
- Weekly and all-time boards show one best submitted normal-run score per account.
- The Edge Function checks basic score plausibility.
- Score cooldown is serialized per account by a database advisory transaction lock, preventing simultaneous requests from bypassing the 8-second limit.
- Scores are explicitly marked as community-submitted and not anti-cheat verified.

## Important limits of this first prototype

- The new 3D scene is procedural low-poly WebGL, not a fully asset-rich commercial 3D production. The player model is a stylized humanoid rather than a scanned or rigged commercial asset.
- Online races are live ghost races: players appear on the same route, but each client still simulates its own obstacles and collisions. A server-authoritative race simulation, authoritative finish results, anti-cheat, ranked seasons and verified tournaments are not implemented.
- Friend messaging, clan officer moderation, private clan invitations, advanced matchmaking and tournament brackets are not implemented.
- The game requests private Supabase Realtime channels and RLS policies authorize room membership. For a strict private-only project configuration, disable **Allow public access** in Supabase Dashboard → Project Settings → Realtime Settings. That project-level setting has not been changed by this implementation.
- German, English and French translations are included. Automated localization checks pass, but dynamic text still needs full visual QA on real devices.

## Backend resources

The connected Supabase project has seven checked-in migrations applied:

1. `20261228160740_next_gen_social_multiplayer.sql` — friend requests, clans, members, race rooms, community scores and Realtime policies.
2. `20261228161304_fix_next_gen_membership_read_policies.sql` — non-recursive membership read policies.
3. `20261228161823_next_gen_leaderboard_query.sql` — service-role-only best-score leaderboard query.
4. `20261228191349_race_room_atomic_transactions.sql` — transactional race room creation, joining, readiness and start; one active room per player.
5. `20261228201000_atomic_race_room_leave.sql` — transactional room leave and host handoff.
6. `20261228203000_atomic_clan_membership.sql` — transactional clan creation, joining, leaving and owner handoff.
7. `20261228210000_atomic_leaderboard_score_submission.sql` — per-account serialized score submissions and cooldown.

The active `ds-social` Supabase Edge Function is version 6. It verifies caller identity through Supabase Auth and uses a server-side secret key for database mutations. The new database RPCs use `SECURITY INVOKER` and are executable only by `service_role`. Do not reapply these migrations to the already-migrated project.

The latest Supabase security check returned no warning-level findings. This is not a substitute for a full application penetration test.

## Build status and release gates

- **App version:** `1.4.1`.
- **Windows:** the Electron `package.json` build file list includes the new 3D, story and online pages/controllers. The Windows workflow now creates a separate preview artifact from this feature branch. Only `main` can publish versioned production Windows releases or update the current download.
- **Android bundle:** the feature-branch workflow copies the complete 3D, story and online pages/controllers into the Capacitor web bundle, checks all bundled files and checks local script references.
- **Android preview:** the feature branch uses package ID `com.stikerpo.dontstop.preview` and a temporary CI-only signing key. The preview APK can be installed alongside the regular app, but it cannot update the production package or future preview builds. It is uploaded as a GitHub Actions artifact and is not published as a GitHub Release.
- **Production Android signing:** only `main` uses the production certificate rotation flow. It needs these GitHub Actions secrets: `ANDROID_SIGNING_KEYSTORE_BASE64`, `ANDROID_SIGNING_STORE_PASSWORD`, `ANDROID_SIGNING_KEY_ALIAS`, `ANDROID_SIGNING_KEY_PASSWORD`, `ANDROID_OLD_SIGNING_STORE_PASSWORD` and `ANDROID_OLD_SIGNING_KEY_PASSWORD`. The connected GitHub integration cannot configure repository secrets, so production signing must remain blocked until the six secrets are configured.
- **Legacy Android key:** the old signer has been exposed publicly. It is removed from the current feature-branch tree; the production workflow retrieves it from the fixed pre-rotation Git commit only during the signing job for Android 7–8.1 compatibility. Those legacy Android versions still trust the old certificate. Android 9+ uses the rotated certificate. Fully eliminating trust in the old certificate requires a separate reinstall/migration route for older devices.
- **Release gate:** do not merge or publish a production Android update until production signing secrets are configured and a production APK passes signature verification on API 24–27, API 28–32 and API 33+ devices/emulators.
- **Automated validation:** the workflows run `npm run check`, including source syntax checks, DE/EN/FR localization checks, social/multiplayer regression checks and Android/Windows package-isolation checks.
- **Automated validation:** the current feature-branch build status and artifact links are recorded below; re-check the Actions runs if code or packaging changes are pushed after this validation.
- **Latest validated source commit:** `721f09cb70a5da8615fadb9e1c9ae2393b6a32f1`. Both platform workflows passed on this source commit.
- **Android preview:** GitHub Actions run [#290](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/52371348686) succeeded. The APK was built, signed with a temporary CI-only key, verified with `apksigner`, and checked with `aapt dump badging` for package ID `com.stikerpo.dontstop.preview`. The packaged `build-info.js` was verified to carry `channel: 'preview'`. Artifact: `DONT-STOP-Android-Preview-290` (3,066,788-byte ZIP, containing a 3,377,785-byte APK).
- **Windows preview:** GitHub Actions run [#432](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/52371348730) succeeded. The NSIS installer was built, silently installed in a temporary Windows runner directory, and checked for `DONT-STOP.exe` and `resources/app.asar` (22,649,458 bytes). The temporary installation was then uninstalled and removed. Artifact: `DONT-STOP-Windows-Preview-432` (116,101,049-byte ZIP).
- **Automated regression suite:** `npm run check` passed on both platform workflows, including DE/EN/FR localization, multiplayer reconnect and pause/resume checks, preview app isolation, Android package identity and Windows installer smoke-test coverage.
- **Backend integration smoke:** transactional clan, room and leaderboard operations passed using temporary Auth test identities. All temporary accounts and dependent records were removed; a follow-up count confirmed zero test accounts, profiles, states, clans, members, rooms and scores remain.
- **Manual testing still required:** there are currently no registered player accounts in the connected Supabase project. A full browser/device race using two real accounts, visual QA on an Android device, and hands-on game-playability checks therefore remain open. The CI Windows smoke test verifies installation and bundle presence, not the complete interactive game experience.

## Safe release sequence

1. Wait for the latest branch Android and Windows preview workflows to complete successfully.
2. Download and manually test the preview APK and Windows installer, including login, story unlocks, solo pause/resume, race pause/resume, leaving a room, clan join/leave and leaderboard submission.
3. Test a race with at least two real accounts on separate devices/browsers.
4. Configure production Android signing secrets and run the production signing workflow on `main`.
5. Only then consider merging PR #2. Keep the current classic runner and prior versioned downloads intact.
