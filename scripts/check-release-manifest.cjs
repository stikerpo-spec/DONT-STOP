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
console.log('Release-manifest checks passed: checksums, platform merge and Android release gate.');
