'use strict';

const assert = require('node:assert/strict');
const { applyReleaseMetadata } = require('./update-release-manifest.cjs');

const source = {
  version: '1.5.0',
  androidUpdateAvailable: false,
  downloads: {
    android: 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/android-latest/DONT-STOP.apk',
    windows: 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/windows-latest/DONT-STOP-Setup.exe',
    androidSha256: null,
    windowsSha256: null
  }
};
const windowsHash = 'a'.repeat(64);
const androidHash = 'b'.repeat(64);

const windows = applyReleaseMetadata(source, 'windows', windowsHash);
assert.equal(windows.downloads.windowsSha256, windowsHash);
assert.equal(windows.downloads.androidSha256, null);
assert.equal(windows.androidUpdateAvailable, false);

const android = applyReleaseMetadata(windows, 'android', androidHash);
assert.equal(android.downloads.androidSha256, androidHash);
assert.equal(android.downloads.windowsSha256, windowsHash);
assert.equal(android.androidUpdateAvailable, true);
assert.equal(source.downloads.androidSha256, null, 'Metadata updates must not mutate the source object.');

assert.throws(() => applyReleaseMetadata(source, 'android', 'not-a-hash'), /valid SHA-256/i);
assert.throws(() => applyReleaseMetadata(source, 'ios', androidHash), /Unsupported/i);
assert.throws(() => applyReleaseMetadata({}, 'android', androidHash), /missing download/i);

(async () => {
  let manifest = { version:'1.5.0',androidUpdateAvailable:false,downloads:{android:null,windows:null,androidSha256:null,windowsSha256:null} };
  let sha = 'sha-1';
  let writes = 0;
  let conflictInjected = false;
  const fetchImpl = async (url, init = {}) => {
    if (!init.method) {
      return { ok:true, json:async()=>({sha,content:Buffer.from(JSON.stringify(manifest)).toString('base64')}) };
    }
    writes++;
    const body = JSON.parse(init.body);
    if (!conflictInjected) {
      conflictInjected = true;
      manifest = applyReleaseMetadata(manifest,'android',androidHash);
      sha = 'sha-2';
      return { ok:false,status:409,text:async()=>'sha changed' };
    }
    if (body.sha !== sha) return { ok:false,status:409,text:async()=>'stale sha' };
    manifest = JSON.parse(Buffer.from(body.content,'base64').toString('utf8'));
    sha = 'sha-3';
    return { ok:true,json:async()=>({content:{sha}}) };
  };
  const { updateMainManifest } = require('./update-release-manifest.cjs');
  const result = await updateMainManifest({
    repository:'stikerpo-spec/DONT-STOP',
    token:'test-token',
    platform:'windows',
    sha256:windowsHash,
    fetchImpl
  });
  assert.equal(writes,2,'A concurrent checksum update should trigger a refetch/retry.');
  assert.equal(result.manifest.downloads.androidSha256,androidHash,'A Windows checksum update must preserve the concurrently published Android checksum.');
  assert.equal(result.manifest.downloads.windowsSha256,windowsHash);
  assert.equal(result.manifest.androidUpdateAvailable,true);
  console.log('Release-manifest checks passed: checksums, concurrent platform merge and Android release gate.');
})().catch(error=>{console.error(error);process.exitCode=1;});
