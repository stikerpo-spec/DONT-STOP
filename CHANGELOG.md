## v1.5.0 — WORLD 2.0: Three Districts & Moving Environments

- Made the WebGL runner the single standard gameplay mode across browser, Windows and Android entry points. Garage, Admin, Settings, Discord Activity, story, online and Electron launch paths now open the same 3D game.
- Retired the old 2D engine from the Windows and Android release packages. The legacy `game.html` address remains as a lightweight redirect for old bookmarks and saved links; no separate classic mode is exposed.

- Rebuilt the procedural 3D environment with three rotating districts: Neon City, Industrial District and Skyline District.
- Added district-specific building silhouettes, illuminated windows, storefront signs, trees, factories, pipes, stacked containers, cranes, smoke, glass towers, rooftop antennas, skybridges and illuminated gateways.
- World scenery now scrolls and loops in sync with run speed instead of remaining static.
- Added moving traffic on side roads, raised sidewalks, curbs, service lanes, reflective road markers and animated crossings.
- Added opposite-direction side-road traffic with correctly oriented headlights; ambient traffic remains separate from gameplay collisions.
- Added animated windows, signs and traffic lights, plus district-aware rain and industrial dust.
- Added distance fog, subtle camera sway and mobile-aware rendering detail limits.
- Added distinct road identities for each district: neon edge strips, industrial safety markings and Skyline light lanes.
- Added device-aware pixel-density tiers and distance-based detail culling to reduce unnecessary draw calls on mobile and distant scenery.
- Added mobile-specific simplification for secondary windows, lamp lights, container ribs and antenna beacons, and removed duplicate Skyline bridge meshes.
- Added a subtle district-colored transition cue when entering each new region.
- Preserved existing controls, lane positions, gameplay obstacles, story progression, daily and hardcore challenges, online ghost racing and saved data.
- Daily Challenges now use their scheduled level inside the 3D runner. Daily progress is tied to the challenge date, while Hardcore runs are counted and safely resumable.

## v1.4.2 — Main Menu Release History

- Added a built-in Release Notes section to the app and website home screens.
- The newest version is highlighted at the top; older releases remain available in a scrollable history.
- Localized all release-note headings and entries in German, English and French.
- Added responsive scrolling with keyboard focus support for desktop and touch devices.

## v1.4.1 — 3D Runner Character & Controls Fix

- Replaced the blocky placeholder-style runner with a more readable low-poly humanoid character: shaped head and face, hair, jacket, backpack, animated arms and legs, trousers and sneakers.
- Ghost racers now use the same detailed humanoid model instead of a featureless glowing blob.
- Fixed left-lane rendering. Lane index `0` was accidentally treated as a missing value and drawn in the centre; all three lane coordinates are now mapped explicitly.
- The camera and trail position now follow the same zero-safe lane mapping as the rendered player.
- Added runtime regression tests for left, middle and right lane coordinates, plus checks for left-button and keyboard input.
- Preserved existing saves, upgrades, character selections and the classic runner.

## v1.4.0 — Next-Generation 3D & Online Foundation

- Added a separate WebGL 3D endless-runner experience with a procedural low-poly city, lanes, buildings, cars, barriers, construction obstacles, coins and a runner model.
- Added five story chapters with objectives, saved unlock progression and coin rewards.
- Added an online hub for player search, friend requests, public clans, race lobbies and community leaderboards.
- Added private Supabase Realtime race channels that synchronize lightweight runner states for live ghost races.
- Added server-side social actions, room readiness checks, leaderboard aggregation and plausibility/rate checks for community score submissions.
- Community leaderboard scores are not yet anti-cheat verified; multiplayer is currently a live ghost-race prototype, not a server-authoritative physics simulation.
- Preserved the classic runner and existing local/cloud saves. The Windows and Android package manifests include the new 3D, story and online pages; the Android workflow validates local page-script references before building.
- Android release signing now creates a proof-of-rotation lineage from the exposed legacy key to a new RSA-4096 key. Android API 28+ uses the rotated certificate; API 24–27 retain the legacy signer only for compatibility.
- The signing workflow requires six GitHub Actions secrets and validates signatures across API 24–27, 28–32 and 33+. Do not publish until the secrets are configured and the test APK passes on real devices/emulators.
- Android preview build [#290](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/52371348686) passed: Gradle compiled the app, `apksigner` verified the temporary QA signature, and `aapt` confirmed package ID `com.stikerpo.dontstop.preview`. The APK contains all 3D, story and online pages/controllers and is marked as a preview channel. This is a side-by-side QA build, not a production release.
- Windows preview build [#432](https://github.com/stikerpo-spec/DONT-STOP/actions/runs/52371348730) passed: the NSIS installer was built, silently installed in a clean CI folder, and checked for the application executable and packaged app bundle; the smoke-test installation was then removed. This is a QA artifact, not a production release.
- Added atomic database transactions for race rooms and clans, including capacity and membership protection, host/owner handoff, empty-room cleanup, and a serialized per-player leaderboard cooldown.
- Fixed multiplayer pause/resume controls and reconnecting the live race channel after a finished run so a player can replay without reloading the room.
- Preview installers are isolated from production installations: Android and Windows use separate preview application IDs, and preview builds never offer the production updater.
- Automated regression checks pass for DE/EN/FR UI text, 3D/story/online packaging, Android preview package identity, and Windows preview installation. A full two-account, two-device race and hands-on device visual/gameplay QA are still required before production approval.

## v1.3.37 — Complete Game Localization
- Completed missing German, English and French translations across gameplay, HUD messages, combos, progression, rewards, accounts, global notices and the Admin page.
- Added localization for dynamically generated gameplay messages, chest prompts, daily challenge and hardcore mode messages.
- Canvas combo labels now follow the selected language.
- Feature and progression panels use locale-aware number formatting; Admin dates follow the selected language.
- Admin page now loads the same saved language preference as the rest of the game.
- Added a dedicated DE/EN/FR regression suite for game, account, admin and update UI strings.
- Preserves existing saves and all previous versioned downloads.

## v1.3.36 — Global Admin Build Fix
- Fixed an apostrophe in the shared account UI that stopped the automated source validation.
- Keeps the global Admin Control, shared accounts, events and cloud save improvements from v1.3.35.

## v1.3.35 — Global Admin & Events
- New secure global Admin Control page for website, Windows and Android.
- Launch and stop timed 2× Coins events, publish global announcements, search players and grant Coins/Gems to all registered accounts or one player.
- Edit the app and website home-page title and description from the Admin page.
- Added shared Supabase player accounts, one-time import of existing local saves, cross-device progression sync, and secure server-side admin sessions.
- Global event banners appear in the main menu and during gameplay; 2× Coin rewards are calculated on the server for signed-in accounts.
- Daily challenge bonus is protected against repeat claims for the same day.
- Removed the old local-only test admin code and local coin cheat panel.
- Existing local saves remain available and can be imported when a player creates or signs into a global account.

# DON'T STOP — Version 1.3.34

## DAILY CHALLENGE ON THE HOME SCREEN
- Added today's rotating contract directly to the app home screen.
- The card shows the objective, live/saved progress, completion status and coin reward.
- The link opens the Garage's full Daily Challenge panel.
- The home card updates from the same shared challenge engine used by gameplay and the Garage.

## DAILY CONTRACTS & GAMEPLAY
- Six deterministic objectives rotate by local calendar day.
- Survival, dodging, coin pickup, score and combo goals have different target levels and rewards.
- The coin objective counts only collected coin objects, not bonus coins earned by dodging.
- Completed objectives remain marked as completed.
- The reward is credited once per local day; repeat attempts cannot claim it twice.
- Daily runs can be paused and resumed with objective progress intact.

## TRAIL COSMETICS & ACCESSIBILITY
- Equipped FIRE, LIGHTNING, PLASMA, RAINBOW, GALAXY and VOID trails render as animated particle effects.
- Effects are capped at 88 particles and reset cleanly when starting a new run.
- Added a dedicated pause button for touch devices.
- Weather and combo messages are localized in German, English and French.

## COMPATIBILITY
- New runtime modules are included in Windows and Android packages.
- Existing coins, gems, levels, upgrades, runners, trails and saved runs are preserved.
