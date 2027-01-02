# DON'T STOP — Next-Generation 3D & Online Prototype

This branch makes the WebGL 3D runner the single standard gameplay experience for DON'T STOP 1.5.0. All normal entry points launch the same 3D game; the old `game.html` address remains only as a compatibility redirect. There is no separate classic/2D gameplay mode exposed to players.

## Implemented in this branch

### WebGL 3D runner
- `game-3d.html` is the canonical game entry page and loads the procedural WebGL renderer.
- Low-poly city architecture, roadside buildings and lights, three lanes, cars, barriers, construction obstacles and coins.
- The player and remote ghost racers use a stylized humanoid low-poly model with a face, clothing, shoes and animated limbs.
- One zero-safe lane mapping drives player rendering, ghost rendering, camera tracking and trail placement; lane index `0` is preserved as the left lane.
- Reuses existing runner selection, upgrades, trail effects, saves and cloud account systems.
- Legacy `game.html` bookmarks and links redirect to `game-3d.html` while preserving query parameters and fragments.
- If WebGL cannot start, the game explains the requirement and offers a route back to the main menu; it never silently opens a different 2D mode.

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

- **App version:** `1.5.0`.
- **Canonical gameplay:** `game-3d.html` is the only gameplay implementation shipped. The former 2D `game-stable.js` engine is excluded from Windows and Android release packages. `game.html` remains a tiny compatibility redirect for old bookmarks and deep links.
- **Unified entry points:** browser home, Windows Electron, Android app, Garage challenges, progression challenges, Admin, Settings and Discord Activity all open the same WebGL runner. Story and online races use that same runner.
- **Production branch:** `main` remains untouched at the previous production version while this draft PR is being validated. Existing versioned releases and the current download assets are not overwritten by preview builds.
- **Windows preview:** [GitHub Actions run 53213859212](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/53213859212) passed on final source commit `6b25e822a01a1618770cdef2ed9a089f2ae1d125`. The isolated Windows installer artifact is `DONT-STOP-Windows-Preview-514` (`DONT-STOP-Setup-v1.5.0-build514.exe`); CI installed it in a clean folder and verified the app executable and packaged `app.asar`. This is an installation/package smoke test, not a full interactive gameplay test.
- **Android preview:** [GitHub Actions run 53213859172](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/53213859172) passed on final source commit `6b25e822a01a1618770cdef2ed9a089f2ae1d125`. The signed preview artifact is `DONT-STOP-Android-Preview-371` (`DONT-STOP-Android-Preview-v1.5.0-build371.apk`); APK metadata confirms package ID `com.stikerpo.dontstop.preview`, version 1.5.0 and preview channel. Its bundle contains the canonical 3D page, renderer and controller, keeps the old URL as a redirect, excludes the retired 2D engine and labels the current Android 1.3.37 download as the previous app. It uses a temporary CI-only certificate, so it installs alongside production and cannot update the production app.
- **Automated validation:** both final platform workflows on commit `6b25e822a01a1618770cdef2ed9a089f2ae1d125` ran `npm run check` successfully, including source syntax, DE/EN/FR localization, unified-runner routing, current-day Daily Challenge persistence, Hardcore run state, story/online regression checks and package validation. Windows completed installer verification plus the isolated install smoke test. Android completed Gradle build, temporary preview signing and artifact upload.
- **Android production signing:** the production workflow requires `ANDROID_SIGNING_KEYSTORE_BASE64`, `ANDROID_SIGNING_STORE_PASSWORD`, `ANDROID_SIGNING_KEY_ALIAS`, `ANDROID_SIGNING_KEY_PASSWORD`, `ANDROID_OLD_SIGNING_STORE_PASSWORD` and `ANDROID_OLD_SIGNING_KEY_PASSWORD`. The previous Android signing key was exposed in repository history before it was removed from the current tree. The existing production workflow preserves the legacy signer for older-device update compatibility while introducing a rotated signer for newer Android versions. This is a material security tradeoff: anyone with access to that exposed legacy private key can potentially produce APKs that verify under that legacy certificate. The connected GitHub integration cannot inspect or configure Actions secrets. Do not merge until the owner confirms the six secrets are configured and explicitly accepts this legacy-key compatibility risk or chooses a migration/reinstall strategy that retires the exposed signer. The production workflow separately verifies the configured signature paths across API 24–27, API 28–32 and API 33+.
- **Android updater gate:** `androidUpdateAvailable` intentionally remains `false` in this preview branch. The Android main-branch workflow turns it on only after both versioned and current production APK assets have been uploaded successfully. The follow-up manifest commit uses `[skip ci]` to avoid starting a second release build.
- **Versioned releases:** the Windows and Android workflows publish a new version/build-tagged release and then update their respective `windows-latest` / `android-latest` download assets. Historical versioned releases are retained; only the rolling current-download asset is replaced.
- **Backend integration smoke:** transactional clan, room and leaderboard operations passed using temporary Auth test identities. All temporary accounts and dependent records were removed; a follow-up count confirmed zero test accounts, profiles, states, clans, members, rooms and scores remain.
- **Known prototype limits:** the world is procedural low-poly WebGL rather than a commercial asset-rich 3D production. Online races are live ghost races where each client simulates its own obstacles; server-authoritative physics, authoritative results, anti-cheat, ranked seasons and verified tournaments are not implemented. Friend messaging, clan officer moderation, private clan invitations, advanced matchmaking and tournament brackets are also not implemented.
- **Manual testing remains open:** automated packaging does not replace playing the preview. The Windows installer must be tested on a real Windows machine and the APK on an Android device. Test keyboard and touch movement, jump, pause/resume, collision feedback, coins, upgrades, save/resume, story unlocks, login/cloud save and online race/clan/leaderboard flows. A full race with at least two real accounts on separate devices is still required. Visual QA across desktop and mobile layouts is not automated.
- **Realtime configuration:** the application uses private Realtime channels and RLS membership authorization. For a strict private-only project configuration, disable **Allow public access** in Supabase Dashboard → Project Settings → Realtime Settings. That project-level setting has not been changed by this implementation.

## Safe release sequence

1. Download the latest v1.5.0 preview installer/APK from [PR #3](https://github.com/stikerpo-spec/DONT-STOP/pull/3) and run the full manual gameplay/device checklist above.
2. Confirm that all six Android signing secrets are configured in the repository and that the production signing workflow can access them.
3. Review the final draft PR, verify both platforms' preview checks remain green at the PR head, and merge only after the manual checks pass.
4. Confirm the main-branch Windows installer and Android production signing/release workflows succeed; verify the versioned assets and current-download assets exist.
5. Confirm the Android workflow enabled the update manifest only after the production APK upload. Test the in-app Android update flow and the first-launch “What’s new?” view.
6. Keep all older versioned releases. The old gameplay URL remains a redirect, not a separate 2D mode.
