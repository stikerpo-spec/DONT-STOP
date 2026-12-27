'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('mystery.js', 'utf8');
const window = {};
const document = { querySelector: () => null };
vm.runInNewContext(source, { window, document }, { filename: 'mystery.js' });

const translations = window.DontStopMystery && window.DontStopMystery.translations;
assert.ok(translations, 'Mystery translation dictionary must be exposed for validation.');

for (const language of ['de', 'en', 'fr']) {
  const copy = translations[language];
  assert.ok(copy, 'Missing mystery language: ' + language);
  for (const key of ['buttonLabel', 'kicker', 'title', 'fragment', 'lines', 'message', 'signal', 'close']) {
    assert.ok(copy[key], 'Missing ' + language + ' mystery translation: ' + key);
  }
  assert.equal(copy.lines.length, 4, 'Each language must provide all four file metadata lines.');
}
assert.ok(translations.de.lines[0].includes('PROJECT_07'));
assert.ok(translations.en.lines[0].includes('PROJECT_07'));
assert.ok(translations.fr.lines[0].includes('PROJECT_07'));
assert.ok(translations.de.signal.includes('07:07'));
assert.ok(translations.en.signal.includes('07:07'));
assert.ok(translations.fr.signal.includes('07:07'));

const gameHtml = fs.readFileSync('game.html', 'utf8');
const gameCore = fs.readFileSync('game-stable.js', 'utf8');
assert.match(gameHtml, /src="\.\/mystery\.js"/, 'The in-game mystery script must be loaded.');
assert.match(gameCore, /dontstop:mysterysignal/, 'Gameplay must trigger the hidden signal.');
assert.match(gameCore, /7\.07/, 'The signal timing must match PROJECT_07.');

console.log('PROJECT_07 mystery checks passed: DE / EN / FR, in-game trigger and all file translations.');