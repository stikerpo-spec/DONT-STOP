'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SERVER_LAYOUT } = require('../src/server-setup.cjs');

test('defines the complete English community server layout', () => {
  assert.deepEqual(SERVER_LAYOUT.map(section => section.category), [
    'START HERE',
    'GAME UPDATES',
    'COMMUNITY',
    'SUPPORT'
  ]);
  const channelNames = SERVER_LAYOUT.flatMap(section => section.channels.map(channel => channel.name));
  assert.equal(channelNames.length, 14);
  assert.equal(new Set(channelNames).size, channelNames.length);
});

test('keeps information channels read-only and community channels writable by default', () => {
  const channels = Object.fromEntries(
    SERVER_LAYOUT.flatMap(section => section.channels.map(channel => [channel.name, channel]))
  );
  for (const name of ['welcome', 'rules', 'announcements', 'changelog', 'sneak-peeks', 'maintenance', 'roadmap', 'known-issues']) {
    assert.equal(channels[name].readOnly, true, `Expected #${name} to be read-only`);
  }
  for (const name of ['general', 'screenshots-and-clips', 'suggestions', 'polls', 'help-and-support', 'bug-reports']) {
    assert.notEqual(channels[name].readOnly, true, `Expected #${name} to remain writable`);
  }
});
