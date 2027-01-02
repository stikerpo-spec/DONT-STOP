'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = path => fs.readFileSync(path, 'utf8');
const gameHtml = read('game-3d.html');
const legacyGameHtml = read('game.html');
const electronMain = read('electron/main.cjs');
const adminHtml = read('admin.html');
const settingsHtml = read('settings.html');
const discordActivityHtml = read('discord-activity.html');
const garage = read('garage.js');
const progression = read('progression.js');
const game = read('game-3d.js');
const renderer = read('game-3d-renderer.js');
const realtime = read('online-realtime.js');
const storyHtml = read('story.html');
const story = read('story.js');
const onlineHtml = read('online.html');
const online = read('online.js');
const api = read('global-api.js');
const update = read('update.js');
const releaseManifestScript = read('scripts/update-release-manifest.cjs');
const androidUpdater = read('native/android/DontStopUpdater.java');
const electronPreload = read('electron/preload.cjs');
const i18n = read('i18n.js');
const pkg = require('../package.json');
const androidWorkflow = read('.github/workflows/android-build.yml');
const windowsWorkflow = read('.github/workflows/windows-installer.yml');
assert.ok(windowsWorkflow.includes('feature/world-2.0-1.5.0'), 'Windows preview workflow must run on the World 2.0 branch.');
assert.ok(windowsWorkflow.includes("if: github.ref != 'refs/heads/main'"), 'Windows preview artifact must be isolated from production.');
assert.ok(windowsWorkflow.includes('DONT-STOP-Windows-Preview-'), 'Windows feature branch must upload a separate preview artifact.');
assert.ok(windowsWorkflow.includes("if: github.ref == 'refs/heads/main'"), 'Windows production release must remain main-only.');
for (const workflow of [androidWorkflow,windowsWorkflow]) {
  assert.ok(workflow.includes('group: ${{ github.workflow }}-${{ github.ref }}'), 'Build workflows must group runs by workflow and branch.');
  assert.ok(workflow.includes('cancel-in-progress: true'), 'Superseded builds on a branch must be cancelled.');
}
assert.ok(androidWorkflow.includes("if: github.ref != 'refs/heads/main'"), 'Android preview signing must be restricted to feature branches.');
assert.ok(androidWorkflow.includes("config.appId = config.appId + '.preview'") && androidWorkflow.includes("config.appId !== 'com.stikerpo.dontstop'"), 'Android preview must append an isolated suffix to the existing production package ID.');
assert.ok(pkg.build.appId === 'com.stikerpo.dontstop.desktop', 'The committed Windows app ID must remain the production identity.');
assert.ok(!pkg.build.files.includes('game-stable.js'), 'The retired 2D engine must not ship in the Windows installer.');
assert.ok(!androidWorkflow.match(/^\s*cp .*game-stable\.js/m), 'The retired 2D engine must not ship in the Android app bundle.');
assert.ok(windowsWorkflow.includes("$package.build.appId = $package.build.appId + '.preview'") && windowsWorkflow.includes('DON\'T STOP Preview'), 'Windows preview must use an isolated app ID and product name.');
assert.ok(androidWorkflow.includes("channel: '${channel}'") && windowsWorkflow.includes("channel: '$channel'"), 'Both workflows must mark preview builds in build metadata.');
assert.ok(update.includes("build.channel === 'preview'") && update.includes("if (!isNative() || build.channel === 'preview') return;"), 'Preview builds must not offer production-app updates.');
const releaseManifest = JSON.parse(read('update-manifest.json'));
assert.equal(releaseManifest.androidUpdateAvailable, false, 'Android production updates must stay disabled until the signed v1.5.0 APK is published.');
assert.equal(releaseManifest.version, '1.5.0', 'The World 2.0 update manifest must match package version 1.5.0.');
assert.equal(releaseManifest.androidUpdateAvailable, false, 'Android update prompt must remain closed in previews until a signed production APK has been published.');
assert.ok(!JSON.stringify(releaseManifest.categories).toLowerCase().includes('classic runner'), 'New release notes must not claim that a separate classic runner remains available.');
assert.ok(androidWorkflow.indexOf('Publish versioned Android release and update current download') < androidWorkflow.indexOf('Update Android release checksum and enable updater'), 'Android update metadata must only be written after production assets are uploaded.');
assert.equal((androidWorkflow.match(/Update Android release checksum and enable updater/g)||[]).length, 1, 'Android workflow must have exactly one post-publish manifest update step.');
assert.ok(!/Enable Android update prompt after verified release/.test(androidWorkflow), 'The obsolete Android updater step must be removed.');
assert.ok(releaseManifestScript.includes("manifest.downloads[platform + 'Sha256'] = checksum") && releaseManifestScript.includes('if (platform === \'android\') manifest.androidUpdateAvailable = true;'), 'The shared release-manifest script must publish checksums and enable Android only after the APK upload.');
assert.ok(releaseManifestScript.includes('[skip ci]') && releaseManifestScript.includes('status !== 409 && writeResponse.status !== 422'), 'Manifest checksum writes must avoid a rebuild loop and retry concurrent platform updates.');
assert.ok(update.includes('latest.androidUpdateAvailable !== true') && update.includes('!validChecksum(downloads.androidSha256)'), 'The Android updater must require the explicit release flag and a valid APK checksum.');
assert.ok(update.includes('!validChecksum(downloads.windowsSha256)') && update.includes('downloads.windows !== WINDOWS'), 'The Windows updater must require the stable release URL and valid checksum.');
assert.ok(update.includes("sha256:latest.downloads?.androidSha256||''") && update.includes("latest.downloads?.windowsSha256||''"), 'Native updaters must receive the published SHA-256 checksums.');
assert.ok(androidUpdater.includes('ALLOWED_HOSTS.contains(host)') && androidUpdater.includes('setInstanceFollowRedirects(false)'), 'Android updater must validate each HTTPS release redirect against an explicit GitHub host allowlist.');
assert.ok(androidUpdater.includes('if (!expectedSha256.matches("[a-f0-9]{64}"))') && androidUpdater.includes('if (!expectedSha256.equals(toHex(digest.digest())))'), 'Android updater must require and verify the published APK checksum before opening the installer.');
assert.ok(electronPreload.includes('{ url, sha256 }'), 'Windows updater IPC must carry the published checksum.');
assert.ok(electronMain.includes("createHash('sha256')") && electronMain.includes("if (!/^[a-f0-9]{64}$/.test(expected))") && electronMain.includes('if (!/^[a-f0-9]{64}$/i.test(expectedSha256))') && electronMain.includes('if (actual !== expected)'), 'Windows updater must require and verify the published checksum before launching the installer.');
assert.ok(androidWorkflow.includes('scripts/update-release-manifest.cjs') && windowsWorkflow.includes('scripts/update-release-manifest.cjs'), 'Both release workflows must publish checksums into the live update manifest after assets upload.');
assert.ok(androidWorkflow.includes('dump badging') && androidWorkflow.includes("com.stikerpo.dontstop.preview") && androidWorkflow.includes("assets/public/build-info.js"), 'Android preview must verify its package ID and preview channel inside the signed APK.');
assert.ok(windowsWorkflow.includes('Smoke test isolated Windows preview installer') && windowsWorkflow.includes('resources/app.asar') && windowsWorkflow.includes("'/S'"), 'Windows preview must be silently installed and its packaged app bundle verified in CI.');
assert.ok(windowsWorkflow.includes('Start-Process -FilePath $appExe -PassThru') && windowsWorkflow.includes('$gameProcess.HasExited'), 'Windows preview CI must launch the installed game and fail if it exits during startup.');




const androidBundleFiles = ['game-3d.html','game-3d-renderer.js','game-3d.js','story.html','story.js','online.html','online.js','online-realtime.js'];
for (const file of androidBundleFiles) {
  assert.ok(androidWorkflow.includes(file), 'Android workflow must include '+file);
  assert.ok(androidWorkflow.includes('test -s www/'+file), 'Android workflow must validate '+file);
}
for (const secret of ['ANDROID_SIGNING_KEYSTORE_BASE64','ANDROID_SIGNING_STORE_PASSWORD','ANDROID_SIGNING_KEY_ALIAS','ANDROID_SIGNING_KEY_PASSWORD']) {
  assert.ok(androidWorkflow.includes(secret), 'Android workflow must obtain '+secret+' from GitHub Actions secrets.');
}
assert.ok(!androidWorkflow.includes('dontstop-dev-2026'), 'No Android signing password may be hard-coded in the workflow.');
assert.ok(!fs.existsSync('native/android/dontstop-release.jks.b64'), 'The Android signing keystore must not be stored in the repository working tree.');
for (const secret of ['ANDROID_OLD_SIGNING_STORE_PASSWORD','ANDROID_OLD_SIGNING_KEY_PASSWORD']) {
  assert.ok(androidWorkflow.includes(secret), 'Android rotation must use '+secret+' from GitHub Actions secrets.');
}
assert.ok(androidWorkflow.includes('fetch-depth: 0'), 'Android workflow must fetch the legacy signing commit for the one-time compatibility lineage.');
assert.ok(androidWorkflow.includes('git show f16117ee950bdde96d8c27f177eec3b127634c80:native/android/dontstop-release.jks.b64'), 'Android workflow must read the legacy key only from the fixed pre-rotation commit.');
assert.ok(androidWorkflow.includes('"$APKSIGNER" rotate'), 'Android workflow must generate a signed proof-of-rotation lineage.');
assert.ok(androidWorkflow.includes('--lineage "$LINEAGE"') && androidWorkflow.includes('--next-signer'), 'Android APK must be signed with a rotation lineage and both generations of signer.');
assert.ok(androidWorkflow.includes('--rotation-min-sdk-version 28'), 'Android 13+ must use the rotated key while older platforms keep the legacy signer.');
assert.ok(androidWorkflow.includes('--min-sdk-version 24 --max-sdk-version 27') && androidWorkflow.includes('--min-sdk-version 28 --max-sdk-version 32') && androidWorkflow.includes('--min-sdk-version 33'), 'Android workflow must verify both pre-Android-13 and rotated signing paths.');
assert.ok(!androidWorkflow.includes('SIGNING_STORE_PASSWORD: dontstop-dev-2026'), 'No legacy signing password may be hard-coded in Gradle or workflow config.');



assert.equal(pkg.version, '1.5.0', 'The World 2.0 package version must be 1.5.0.');
for (const file of ['game-3d.html','game-3d.js','game-3d-renderer.js','online-realtime.js','story.html','story.js','online.html','online.js']) {
  assert.ok(pkg.build.files.includes(file), 'Windows build must package '+file);
}
for (const file of ['game-3d-renderer.js','online-realtime.js','game-3d.js','story.js','online.js']) {
  assert.ok(pkg.scripts.check.includes('node --check '+file), 'Syntax checks must include '+file);
}
const homeHtml = read('index.html');
assert.ok(legacyGameHtml.includes("window.location.replace('./game-3d.html' + window.location.search + window.location.hash);"), 'Legacy game.html links must redirect to the single 3D game and preserve the route.');
assert.ok(electronMain.includes("win.loadFile(path.join(__dirname, '..', 'game-3d.html'));"), 'The Windows app must launch the canonical 3D game directly.');
assert.ok(!homeHtml.includes('href="./game.html"'), 'The home screen must not link to the retired classic runner.');
assert.ok(homeHtml.includes('SPIEL STARTEN') && homeHtml.includes('01 · ENDLESS RUN'), 'The home screen must present one standard endless-run entry.');
assert.ok(homeHtml.includes('<nav class="menu-grid modes"') && homeHtml.includes('<nav class="menu-grid tools"'), 'The home menu must separate game modes from progression tools.');
assert.ok(homeHtml.includes('id="menuModesTitle"') && homeHtml.includes('id="menuProgressTitle"'), 'Each home menu group must have a labelled heading.');
assert.ok(renderer.includes('varying vec3 vViewPosition') && renderer.includes('float specular=') && renderer.includes('float rim='), 'The WebGL renderer must use view-dependent highlights and rim lighting.');
assert.ok(renderer.includes("add('facade-strip'") && renderer.includes("item.kind==='facade-strip'"), 'Building facades must gain optional illuminated detail.');
assert.ok(gameHtml.includes('overlay-section-label') && gameHtml.includes('buttons>#startBtn'), 'The in-run overlay must emphasize the main action and group secondary links.');
assert.ok(homeHtml.includes('android-v1.3.37-build238/DONT-STOP-v1.3.37-build238.apk'), 'The previous Android download must remain pinned to its immutable versioned archive.');
assert.ok(homeHtml.includes('id="androidPrimaryDownload"') && homeHtml.includes('manifest?.androidUpdateAvailable===true'), 'The website must offer the current Android APK only after the release manifest enables it.');
assert.ok(adminHtml.includes('href="./game-3d.html"') && !adminHtml.includes('href="./game.html"'), 'Admin navigation must return to the unified 3D runner.');
assert.ok(settingsHtml.includes('href="./game-3d.html"') && !settingsHtml.includes('href="./game.html"'), 'Settings navigation must return to the unified 3D runner.');
assert.ok(discordActivityHtml.includes('src="./game-3d.html"') && discordActivityHtml.includes('href="./game-3d.html"'), 'Discord Activity must embed and fall back to the unified 3D runner.');
assert.ok(garage.includes("location.href='./game-3d.html?mode='+encodeURIComponent(mode);"), 'Garage modes must launch inside the unified 3D runner.');
assert.ok(progression.includes("location.href='./game-3d.html?mode='+encodeURIComponent(mode);"), 'Progression modes must launch inside the unified 3D runner.');
assert.ok(!gameHtml.includes('CLASSIC RUNNER') && gameHtml.includes('>PLAY</button>'), 'The 3D game must not expose a separate classic mode or a separate 3D-mode label.');
assert.ok(game.includes("fallback.href = './index.html'") && game.includes("fallback.textContent = 'RETURN TO MAIN MENU'") && !game.includes('OPEN CLASSIC GAME'), 'WebGL startup failure must return to the main menu, not to a retired 2D mode.');
assert.ok(storyHtml.includes('same 3D runner as the main game'), 'Story chapters must use the single main runner.');
assert.equal((homeHtml.match(/<section class="release-notes-panel" data-release-notes/g) || []).length, 2, 'The app and website home screens must both show the built-in release history.');
assert.ok(homeHtml.includes('const RELEASE_NOTE_HISTORY =') && homeHtml.includes('"version":"1.5.0"') && homeHtml.includes('"version":"1.4.2"') && homeHtml.includes('"version":"1.3.34"'), 'The release history must show the latest and older versions.');
assert.ok(homeHtml.indexOf('"version":"1.5.0"') < homeHtml.indexOf('"version":"1.4.2"'), 'The main-menu release history must put v1.5.0 first.');
assert.ok(homeHtml.includes('Every district has its own road markings.'), 'The v1.5.0 main-menu notes must include district road styling and performance.');

assert.equal((homeHtml.match(/"latest":true/g) || []).length, 1, 'Only the current release may carry the latest badge.');

assert.ok(homeHtml.includes('"de":"') && homeHtml.includes('"en":"') && homeHtml.includes('"fr":"'), 'Release history entries must be localized in DE/EN/FR.');
assert.ok(i18n.includes("node.parentElement?.closest?.('[data-i18n-skip]')"), 'Localized release-note panels must be protected from automatic phrase translation.');
assert.ok(update.includes('category.localized[language]'), 'The installed-update dialog must support localized release notes.');

assert.ok(gameHtml.includes('id="world3d"'), 'The 3D canvas is missing.');
assert.ok(gameHtml.includes('src="./game-3d-renderer.js"') && gameHtml.includes('src="./game-3d.js"'), 'The 3D renderer and game controller must load.');
assert.ok(gameHtml.indexOf('src="./global-api.js"') < gameHtml.indexOf('src="./game-3d.js"'), 'Global API must load before the 3D controller.');
assert.ok(renderer.includes("getContext('webgl'") || renderer.includes('getContext("webgl"'), 'The new game must use WebGL.');
const rendererSandbox = { window: {} };
vm.runInNewContext(renderer, rendererSandbox);
const laneMath = rendererSandbox.window.DontStop3DRenderer;
assert.deepEqual(Array.from(laneMath.districtSequence), ['neon-city','industrial','skyline'], 'World 2.0 must expose all three districts in order.');
assert.equal(laneMath.districtAt(0), 'neon-city', 'A new run must begin in Neon City.');
assert.equal(laneMath.districtAt(41.99), 'neon-city', 'Neon City must remain active until its district interval ends.');
assert.equal(laneMath.districtAt(42), 'industrial', 'The run must transition into the Industrial District.');
assert.equal(laneMath.districtAt(84), 'skyline', 'The run must transition into the Skyline District.');
assert.equal(laneMath.districtAt(126), 'neon-city', 'The district route must loop predictably.');
assert.ok(renderer.includes('function drawAmbientTraffic') && renderer.includes('function drawWeather'), 'World 2.0 must animate side-road traffic and district weather.');
assert.ok(/function drawCar\(x,z,seed=0,direction=1(?:,detail=true)?\)/.test(renderer) && renderer.includes('const direction=side<0?1:-1;'), 'Side-road traffic must travel in both directions.');
assert.ok(renderer.includes('z+direction*.82'), 'Traffic headlights must face the car travel direction.');

assert.ok(renderer.includes('function scrollWorldZ') && renderer.includes('drawWorld(seconds,frame.speed||13)'), 'World scenery must scroll with the runner speed.');
assert.ok(renderer.includes('uFogColor') && renderer.includes('smoothstep(30.0,98.0,vFogDepth)'), 'The 3D renderer must blend distant scenery with atmospheric fog.');
assert.ok(renderer.includes("add('crane'") && renderer.includes("add('skybridge'") && renderer.includes("add('container'"), 'The districts must include signature architectural landmarks.');
assert.ok(renderer.includes("item.x-item.side*item.h*.44") && renderer.includes("color:[.28,.34,.39],side"), 'Industrial crane booms must mirror toward the road on both sides.');
assert.ok(renderer.includes("drawMesh('box',0,-.34,-48,10.2,.30,112,activePalette.road)"), 'The road must extend to the same distant horizon as the World 2.0 scenery.');
assert.ok(renderer.includes("roadStyle:'neon'") && renderer.includes("roadStyle:'industrial'") && renderer.includes("roadStyle:'skyline'"), 'Each district must have its own road identity.');
assert.ok(renderer.includes("activeDistrict.roadStyle==='industrial'") && renderer.includes("activeDistrict.roadStyle==='skyline'"), 'Industrial and Skyline road markings must be district-specific.');
assert.ok(renderer.includes("window.navigator?.hardwareConcurrency") && renderer.includes("window.navigator?.deviceMemory"), 'Initial rendering quality must account for available device resources.');
assert.ok(renderer.includes("window.matchMedia?.('(pointer: coarse)')") && renderer.includes("antialias:!isLowResource"), 'Touch-first and low-resource devices must use a lighter WebGL context.');
assert.ok(renderer.includes("let quality=isSmallScreen?0.68:(isLowResource?0.82:1)"), 'The default rendering quality must follow the device tier.');

assert.ok(renderer.includes("const dprLimit=quality>=0.95?1.6:quality>=0.78?1.3:1.05"), 'Rendering pixel density must adapt to the selected quality tier.');
assert.ok(renderer.includes("z < -58 && (item.kind==='window'||item.kind==='facade-strip'||item.kind==='billboard'"), 'Distant scenery must shed small details while retaining building silhouettes.');
assert.ok(renderer.includes("if(item.kind==='window')continue;") && renderer.includes("if(item.kind==='lamp-light')continue;"), 'Low-resource devices must skip nonessential window and lamp details.');
assert.ok(renderer.includes("if(quality>=.8)for(let rib=-1;rib<=1;rib++)"), 'Container rib geometry must be omitted on mobile rendering tiers.');
assert.ok(renderer.includes("if(quality>=.8)drawMesh('sphere',item.x,item.y+item.h*.56"), 'Small antenna beacons must be omitted on mobile rendering tiers.');
assert.ok(renderer.includes("if(i===5)add('crane'") && renderer.includes("if(i%10===0){"), 'Industrial scenery must limit crane and container density.');
assert.ok(renderer.includes("if(side===1&&i%6===0){"), 'Skyline bridges must be generated once per segment, not once per building side.');
assert.ok(renderer.includes("if(quality>=.8)for(let rib=-1;rib<=1;rib++)"), 'Container ribs must be omitted on the mobile tier.');

assert.ok(renderer.includes("if(quality<.72)") && renderer.includes("item.kind==='billboard'&&index%2!==0"), 'Low-end devices must reduce decorative detail.');
assert.ok(renderer.includes("const detailCount=quality<.72?5:10"), 'Skyline road detail density must scale down on mobile devices.');


assert.ok(game.includes('function currentDistrict()') && game.includes('district:currentDistrict()'), 'The game controller must supply a deterministic district to the renderer.');
assert.equal((game.match(/district:currentDistrict\(\)/g)||[]).length, 5, 'Every 3D render state must use the current district.');
assert.ok(game.includes('districtFlashUntil=now+620') && game.includes("Math.sin(Math.PI*progress)"), 'District changes must use a brief transition flash.');
assert.ok(game.includes("districtFlashColor=districtNow==='industrial'"), 'District transition feedback must use a color matching the new region.');

assert.ok(i18n.includes("['INDUSTRIEGEBIET','INDUSTRIAL DISTRICT','ZONE INDUSTRIELLE']"), 'Industrial District must be localized in DE/EN/FR.');
assert.ok(i18n.includes("['SKYLINE-VIERTEL','SKYLINE DISTRICT','QUARTIER DES TOURS']"), 'Skyline District must be localized in DE/EN/FR.');
assert.ok(i18n.includes("['NEON CITY ERREICHT','ENTERING NEON CITY','ENTRÉE DANS NEON CITY']"), 'Neon City entry feedback must be localized.');
assert.ok(renderer.includes("let quality=isSmallScreen?0.68:(isLowResource?0.82:1)") && renderer.includes("quality<.72?1:2"), 'The renderer must select adaptive device tiers and reduce ambient details on smaller screens.');


assert.equal(laneMath.laneIndex(0), 0, 'Lane index 0 must remain the left lane instead of falling back to the middle.');
assert.equal(laneMath.lanePosition(0), -2.35, 'The left lane must render at the left world coordinate.');
assert.equal(laneMath.lanePosition(1), 0, 'The middle lane must render at the centre world coordinate.');
assert.equal(laneMath.lanePosition(2), 2.35, 'The right lane must render at the right world coordinate.');
assert.ok(renderer.includes('lanePosition(player.lane)') && renderer.includes('drawRunner(lanePosition(frame.lane)'), 'Local and remote players must use the same zero-safe lane mapping.');
assert.ok(!renderer.includes('Number(frame.lane)||1') && !renderer.includes('Number(player.lane)||1'), 'Lane zero must never be treated as a missing value.');
assert.ok(renderer.includes('const stride=Math.sin(now*12.5)') && renderer.includes('function drawRunner'), 'The runner must have animated humanoid limb movement.');
assert.ok(renderer.includes('part("sphere",0,1.79,.035,.39,.43,.36,skin'), 'The runner must render a defined humanoid face and head.');
assert.ok(renderer.includes('part("sphere",0,1.10+sway,0,.59,.72,.365,jacket'), 'The runner must render a shaped torso instead of a single block.');
assert.ok(game.includes("leftBtn.addEventListener('click',()=>move(-1))") && game.includes("event.key==='ArrowLeft'"), 'Left movement must be available from the UI control and keyboard.');
assert.ok(renderer.includes('drawWorld') && renderer.includes('drawRunner') && renderer.includes('drawObstacle'), 'The 3D renderer must draw the world, runner and obstacles.');
assert.ok(renderer.includes("drawMesh('box',0,-.15,-48,10.2,.30,112,activePalette.road)"), 'The visible road surface must meet the runner ground plane at y=0.');
assert.ok(renderer.includes('x+side*.52,.17,z+end*.55,.26,.34,.34'), 'Traffic wheels must sit on the visible road plane.');
assert.ok(renderer.includes('x+offset,.06,z,.47,.12,.47'), 'Construction bases must rest on the ground plane.');
assert.ok(renderer.includes('Collision proximity is communicated by the lane HUD') && !renderer.includes('obj.type==="car"?1.8:1.25'), 'Obstacle proximity must not create floating warning beacons.');
assert.ok(game.includes('DontStop3DRenderer.create'), 'The playable 3D game must instantiate the renderer.');
assert.ok(game.includes("mode==='story'") && game.includes('storyCampaign'), 'Story progression must use saved campaign state.');
assert.ok(game.includes("mode==='normal'||mode==='story'||mode==='daily'||mode==='hardcore'"), 'Normal, story, daily and hardcore starts must initialize saved run state and run statistics.');
assert.ok(game.includes('challengeForDate?.()') && game.includes('dailyChallengeDate') && game.includes('dailyChallengeId'), 'Daily challenge runs must use the current fixed level and bind saved progress to the correct challenge date.');
assert.ok(game.includes("socialRequest('submit_score'"), 'Normal runs should submit community scores for signed-in accounts.');
assert.ok(game.includes("realtime.sendState"), 'Multiplayer should broadcast player movement.');
assert.ok(game.includes('function handleAccountChange(event)'), 'Multiplayer must respond to player account changes.');
assert.ok(game.includes('async function leaveRaceRoom()') && game.includes("socialRequest('room_leave')"), 'Players must be able to leave a multiplayer race from the 3D game.');
assert.ok(/if\(mode==='multiplayer'\)\{\s*startBtn\.hidden=false;resumeBtn\.hidden=true;startBtn\.textContent='RESUME RACE';\s*\}else\{\s*startBtn\.hidden=true;resumeBtn\.hidden=false;resumeBtn\.textContent='RESUME RUN';/.test(game), 'Pause must show exactly one correct resume button for each game mode.');
assert.ok(i18n.includes('["RESUME RACE","RESUME RACE","REPRENDRE LA COURSE"]') && i18n.includes('["RESUME RACE","RENNEN FORTSETZEN"]'), 'Multiplayer resume button must be translated in DE/EN/FR.');

assert.ok(game.includes("socialRequest('room_leave',{}, {keepalive:true})"), 'Closing the game page must attempt best-effort lobby cleanup.');
assert.ok(api.includes('keepalive: Boolean(options.keepalive)'), 'Social requests must support keepalive cleanup on page exit.');
assert.ok(read('game-3d.html').includes('id="leaveRaceBtn"'), 'The 3D multiplayer overlay must show a leave-race action.');
assert.ok(i18n.includes('["LEAVE RACE","LEAVE RACE","QUITTER LA COURSE"]') && i18n.includes('["LEAVE RACE","RENNEN VERLASSEN"]'), 'Leave-race action must be translated in DE/EN/FR.');

assert.ok(game.includes("addEventListener('dontstop:account',handleAccountChange)"), 'Multiplayer must reconnect after the user signs in.');
assert.ok(game.includes('if(!realtime||realtime.closed)startRealtime()'), 'Starting or replaying a multiplayer run must reconnect a closed room connection.');
assert.ok(game.includes('realtime?.close()') && game.includes("raceStatus.textContent='SIGN IN REQUIRED'"), 'Multiplayer must close its connection and reset the HUD on logout.');

assert.ok(game.includes("storyChapter>unlocked"), 'Locked story chapters must be enforced by gameplay, not just the UI.');
assert.ok(realtime.includes('config.private: true') || realtime.includes('private: true'), 'Realtime race channels must be private.');
assert.ok(realtime.includes('getRealtimeConfig') && realtime.includes("realtime/v1/websocket"), 'Realtime must use the shared project config.');
assert.ok(realtime.includes("event: 'player_state'"), 'Race client must broadcast runner state.');
assert.ok(api.includes("const SOCIAL_URL = PROJECT_URL + '/functions/v1/ds-social'"), 'The authenticated social endpoint must be wired.');
assert.ok(api.includes('getAccessToken: ensureSession') && api.includes('socialRequest'), 'Social and Realtime helpers must be exposed.');
assert.ok(storyHtml.includes('id="chapters"') && storyHtml.includes('src="./story.js"'), 'Story page is missing its chapter UI or controller.');
assert.ok(story.includes('storyCampaign') && story.includes('game-3d.html?mode=story'), 'Story selection must use persisted progress and open the 3D game.');
assert.equal((story.match(/\{id:\d,/g)||[]).length, 5, 'The campaign should have five chapters.');
assert.ok(onlineHtml.includes('id="globalAccountPanel"') && onlineHtml.includes('src="./online.js"'), 'Online page must include account UI and its controller.');
for (const action of ['search_players','friend_requests','friend_request','friend_respond','friend_remove','clan_list','clan_create','clan_join','clan_leave','clan_details','room_create','room_join','room_status','room_ready','room_start','room_leave','leaderboard']) {
  assert.ok(online.includes("call('"+action+"'") || online.includes("socialRequest('"+action+"'"), 'Online UI missing action '+action);
}
assert.ok(online.includes('not anti-cheat verified') || online.includes('not anti-cheat'), 'The leaderboard must clearly disclose its unverified score status.');
assert.ok(i18n.includes('START 3D RUN') && i18n.includes('CAMPAGNE HISTOIRE') && i18n.includes('CLASSEMENTS'), 'New surfaces need DE/EN/FR translations.');
assert.ok(!/sb_secret_|service_role|SUPABASE_SECRET_KEYS/.test(gameHtml+game+renderer+realtime+storyHtml+story+onlineHtml+online+api), 'Server-only Supabase secrets must never appear in browser code.');
const migration = read('supabase/migrations/20261228160740_next_gen_social_multiplayer.sql');
const fixes = read('supabase/migrations/20261228161304_fix_next_gen_membership_read_policies.sql');
const edge = read('supabase/functions/ds-social/index.ts');
assert.ok(migration.includes('enable row level security') && migration.includes('ds_nextgen_realtime_read'), 'Social tables need RLS and private Realtime authorization.');
assert.ok(fixes.includes('ds_clan_members_self_read') && fixes.includes('ds_race_room_members_self_read'), 'Membership reads must avoid recursive RLS policies.');
assert.ok(edge.includes('function authenticatedUser') && edge.includes('players_not_ready') && edge.includes('rpc/ds_leaderboard_entries'), 'The social Edge Function must verify user identity and enforce race readiness.');
assert.ok(edge.includes('/rest/v1/rpc/ds_submit_competitive_score'), 'Competitive submissions must use the atomic database RPC.');
assert.ok(!edge.includes('ds_competitive_scores?select=created_at'), 'The score cooldown must not use a client-side read-then-insert race.');
const scoreMigration = read('supabase/migrations/20261228210000_atomic_leaderboard_score_submission.sql');
assert.ok(scoreMigration.includes('pg_advisory_xact_lock') && scoreMigration.includes("interval '8 seconds'"), 'Competitive score cooldown must be serialized per player.');
assert.ok(scoreMigration.includes('REVOKE ALL ON FUNCTION public.ds_submit_competitive_score') && scoreMigration.includes('TO service_role'), 'Score submission RPC must be server-only.');


assert.ok(edge.includes('/rest/v1/rpc/ds_leave_race_room'), 'The social Edge Function must use atomic room leave and host handoff.');
for (const rpc of ['ds_create_clan','ds_join_clan','ds_leave_clan']) {
  assert.ok(edge.includes('/rest/v1/rpc/'+rpc), 'The social Edge Function must use atomic clan RPC '+rpc+'.');
}
const clanMigration = read('supabase/migrations/20261228203000_atomic_clan_membership.sql');
assert.ok(clanMigration.includes('ds_create_clan') && clanMigration.includes('ds_join_clan') && clanMigration.includes('ds_leave_clan'), 'Clan operations must be handled by transactional database functions.');
assert.ok((clanMigration.match(/FOR UPDATE/g)||[]).length >= 2, 'Clan join and owner transfer must lock the clan row.');
assert.ok(clanMigration.includes('REVOKE ALL ON FUNCTION public.ds_create_clan') && clanMigration.includes('TO service_role'), 'Clan RPC execution must be server-only.');

const leaveMigration = read('supabase/migrations/20261228201000_atomic_race_room_leave.sql');
assert.ok(leaveMigration.includes('ds_leave_race_room') && leaveMigration.includes('FOR UPDATE'), 'Room leave must lock the room row before host handoff.');
assert.ok(leaveMigration.includes('transferred_to') && leaveMigration.includes('room_deleted'), 'Room leave must report host handoff or room deletion.');
assert.ok(leaveMigration.includes('REVOKE ALL ON FUNCTION public.ds_leave_race_room') && leaveMigration.includes('TO service_role'), 'Room leave RPC must be server-only.');
for (const rpc of ['ds_create_race_room','ds_join_race_room','ds_set_race_room_ready','ds_start_race_room']) {
  assert.ok(edge.includes('/rest/v1/rpc/'+rpc), 'The social Edge Function must use atomic lobby RPC '+rpc+'.');
}
const raceMigration = read('supabase/migrations/20261228191349_race_room_atomic_transactions.sql');
assert.ok(raceMigration.includes('ds_race_room_members_one_room_per_player'), 'A player must not belong to multiple simultaneous race rooms.');
assert.ok((raceMigration.match(/FOR UPDATE/g)||[]).length >= 3, 'Room join, ready and start operations must lock the room row.');
assert.ok(raceMigration.includes('SECURITY INVOKER') && raceMigration.includes('TO service_role'), 'Atomic race RPCs must run as invoker and be server-only.');
assert.ok(raceMigration.includes('REVOKE ALL ON FUNCTION public.ds_start_race_room'), 'Race RPC execution must not be public.');

console.log('Next-generation checks passed: WebGL runner, story campaign, social APIs, private race channels, packaging and localizations.');
