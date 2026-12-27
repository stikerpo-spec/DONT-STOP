'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildChangelogPayload, parseReleaseNotes, safeHttpsUrl } = require('../src/changelog.cjs');
test('parses release headings into the three public changelog groups', () => {
  const parsed = parseReleaseNotes(['A smoother update for everyone.', '## Bug Fixes', '- Fixed a save issue', '## New Features', '- Added a new world', '## Improvements', '- Improved loading times'].join('\n'));
  assert.match(parsed.summary, /smoother update/);
  assert.match(parsed.bugFixes, /Fixed a save issue/);
  assert.match(parsed.newFeatures, /Added a new world/);
  assert.match(parsed.improvements, /Improved loading times/);
});
test('creates a compact embed and only HTTPS link buttons', () => {
  const payload = buildChangelogPayload({ version: '1.3.28', title: 'Neon City Update', summary: 'A new world is ready.', bugFixes: '- Fixed saving', newFeatures: '- Added Neon City', improvements: '- Faster loading', windowsUrl: 'https://example.com/game.exe', androidUrl: 'javascript:alert(1)', releaseUrl: 'https://example.com/release' });
  assert.equal(payload.embeds.length, 1);
  assert.equal(payload.embeds[0].fields.length, 5);
  assert.equal(payload.components[0].components.length, 2);
  assert.ok(payload.components[0].components.every(button => button.url.startsWith('https://')));
  assert.deepEqual(payload.allowed_mentions, { parse: [] });
});
test('rejects non-HTTPS destinations', () => {
  assert.equal(safeHttpsUrl('http://example.com'), null);
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpsUrl('https://example.com'), 'https://example.com/');
});
