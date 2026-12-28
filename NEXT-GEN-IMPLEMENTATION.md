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
- **Android bundle:** the workflow copies the complete 3D, story and online pages/controllers into the Capacitor web bundle and checks each local script reference before building. The regression test checks this list to prevent it being accidentally removed later.
- **Android preview build:** GitHub Actions run **#244** completed successfully on this feature branch. The full Gradle Android build produced a signed APK, and the workflow verified the preview signature before uploading artifact `DONT-STOP-Android-Preview-244`. The preview app uses package ID `com.stikerpo.dontstop.preview`, so it can be installed alongside the regular app. It is signed with a disposable CI-only certificate; it is for QA only and cannot be used as an update to the production app or future preview builds. It was not published as a GitHub Release.
- **Android signing-key rotation:** the production workflow builds an unsigned APK, creates an Android signing-certificate lineage from the original release certificate to a new RSA-4096 release certificate, and signs with both generations. Android 9+ (API 28+) uses the rotated certificate; Android 7–8.1 (API 24–27) keep the original certificate for in-place update compatibility. Android 13+ uses the v3.1 signing block; API 28–32 uses v3. This follows the official `apksigner rotate` / `apksigner sign --lineage` flow.
- **Production Android signing secrets:** configure `ANDROID_SIGNING_KEYSTORE_BASE64`, `ANDROID_SIGNING_STORE_PASSWORD`, `ANDROID_SIGNING_KEY_ALIAS`, `ANDROID_SIGNING_KEY_PASSWORD`, `ANDROID_OLD_SIGNING_STORE_PASSWORD`, and `ANDROID_OLD_SIGNING_KEY_PASSWORD` in GitHub → Settings → Secrets and variables → Actions. The new private keystore and secret values are prepared outside the repository and must never be committed. The connected GitHub integration used for this implementation cannot write repository secrets, so the production signing step remains blocked until these six secrets exist.
- **Residual legacy risk:** the old signer is known to have been exposed publicly. It remains in the APK only for API 24–27 so those older installs can update; those legacy OS versions still trust the compromised certificate. The new key protects API 28+. If eliminating all trust in the old key is required, older devices would need a separate migration/reinstall route rather than seamless in-place updates.
- **Release gate:** do not publish or merge a production Android update until the six Actions secrets have been set and a production-rotation APK has passed signature verification on API 24–27, API 28–32 and API 33+ devices/emulators. The legacy keystore is read from the exact pre-rotation commit only during the signing job; it is no longer present in the current feature-branch tree.
- **Verification:** `npm run check` passed on the successful preview build. Android bundle validation, Gradle compilation, temporary preview signing and APK signature verification all passed. A full browser/device multiplayer session with two real accounts has not yet been run.
