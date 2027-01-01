'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fakeElement() {
  return {
    nodeType: 1, tagName: 'HTML',
    hasAttribute: () => false, getAttribute: () => null, setAttribute: () => {},
    querySelectorAll: () => []
  };
}
const document = {
  readyState: 'complete',
  documentElement: fakeElement(),
  body: fakeElement(),
  addEventListener: () => {},
  querySelectorAll: () => [],
  getElementById: () => null,
  createTreeWalker: () => ({ nextNode: () => null })
};
const store = new Map();
const localStorage = {
  getItem: key => store.has(key) ? store.get(key) : null,
  setItem: (key, value) => store.set(key, String(value))
};
class MutationObserver { constructor(callback) { this.callback = callback; } observe() {} }
class CustomEvent { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }
const window = { dispatchEvent: () => {}, addEventListener: () => {} };
const context = vm.createContext({
  window, document, localStorage, MutationObserver, CustomEvent,
  Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 },
  NodeFilter: { SHOW_TEXT: 4 },
  console
});
new vm.Script(fs.readFileSync('i18n.js', 'utf8'), { filename: 'i18n.js' }).runInContext(context);
const i18n = window.DontStopI18n;
assert.ok(i18n, 'I18n API must be exposed');

const home = 'Weiche dem Verkehr aus, sammle Coins und entdecke neue Welten. Wie weit kommst du, ohne getroffen zu werden?';
i18n.setLanguage('en');
assert.equal(i18n.translate(home), 'Dodge traffic, collect coins and explore new worlds. How far can you go without getting hit?');
i18n.setLanguage('fr');
assert.equal(i18n.translate(home), 'Évitez la circulation, ramassez des pièces et découvrez de nouveaux mondes. Jusqu’où irez-vous sans être touché ?');
i18n.setLanguage('de');
assert.equal(i18n.translate('Choose language'), 'Sprache auswählen');
assert.equal(i18n.translate('DISCORD BEITRETEN'), 'DISCORD BEITRETEN');
i18n.setLanguage('en');
assert.equal(i18n.translate('DISCORD BEITRETEN'), 'JOIN DISCORD');
i18n.setLanguage('fr');
assert.equal(i18n.translate('DISCORD BEITRETEN'), 'REJOINDRE DISCORD');
assert.equal(i18n.translate('TAGESAUFTRAG'), 'CONTRAT DU JOUR');
assert.equal(i18n.translate('AUSWEICH-PROFI'), 'EXPERT DE L’ESQUIVE');
i18n.setLanguage('en');
assert.equal(i18n.translate('TAGESAUFTRAG'), 'DAILY CONTRACT');
assert.equal(i18n.translate('COMBO-MASTER'), 'COMBO MASTER');
i18n.setLanguage('de');
assert.equal(i18n.translate('SPIEL PAUSIEREN'), 'SPIEL PAUSIEREN');
assert.equal(i18n.translate('☀️ CLEAR'), '☀️ KLAR');
assert.equal(i18n.translate('⚡ PERFECT DODGE! +3'), '⚡ PERFEKTES AUSWEICHEN! +3');
i18n.setLanguage('fr');
assert.equal(i18n.translate('🌧️ RAIN'), '🌧️ PLUIE');
assert.equal(i18n.translate('TAGESAUFTRAG ANSEHEN ↗'), 'VOIR LE CONTRAT DU JOUR ↗');

for (const page of ['index.html', 'game-3d.html']) {
  const html = fs.readFileSync(page, 'utf8');
  assert.ok(html.includes('https://discord.gg/JNr2xUZfkn'), page + ' must contain the Discord invite link.');
  assert.ok(html.includes('data-discord-invite'), page + ' must mark Discord links for native external opening.');
  assert.ok(html.includes('window.Capacitor?.isNativePlatform?.()'), page + ' must route native Capacitor links outside the app.');
  assert.ok(html.includes('window.location.href = link.href'), page + ' must hand off Discord navigation to the native browser.');
  assert.ok(html.includes('DISCORD BEITRETEN') || html.includes('JOIN DISCORD'), page + ' must use the localized source label.');
  assert.ok(html.includes("window.location.href = link.href"), page + ' must preserve native external-link handoff.');
}
const legacyGameHtml = fs.readFileSync('game.html', 'utf8');
const adminHtml = fs.readFileSync('admin.html', 'utf8');
const settingsHtml = fs.readFileSync('settings.html', 'utf8');
const discordActivityHtml = fs.readFileSync('discord-activity.html', 'utf8');
const garageJs = fs.readFileSync('garage.js', 'utf8');
const progressionJs = fs.readFileSync('progression.js', 'utf8');
assert.ok(legacyGameHtml.includes("window.location.replace('./game-3d.html' + window.location.search + window.location.hash);"), 'Legacy game.html must redirect to the unified 3D runner.');
for (const [page,html] of [['admin.html',adminHtml],['settings.html',settingsHtml]]) {
  assert.ok(html.includes('href="./game-3d.html"') && !html.includes('href="./game.html"'), page+' must navigate to the unified 3D runner.');
}
assert.ok(discordActivityHtml.includes('src="./game-3d.html"') && discordActivityHtml.includes('href="./game-3d.html"'), 'Discord Activity must open the unified 3D runner.');
assert.ok(garageJs.includes("location.href='./game-3d.html?mode='+encodeURIComponent(mode);"), 'Garage challenges must launch the 3D runner.');
assert.ok(progressionJs.includes("location.href='./game-3d.html?mode='+encodeURIComponent(mode);"), 'Progression challenges must launch the 3D runner.');
const homeHtml = fs.readFileSync('index.html', 'utf8');
assert.ok((homeHtml.match(/data-discord-invite/g) || []).length >= 2, 'The Android/app home and website must both show a Discord button.');
assert.ok(homeHtml.includes('src="./daily-challenge.js"'), 'App home must load the shared daily challenge engine.');
assert.ok(homeHtml.includes('id="homeChallengeTitle"') && homeHtml.includes('id="homeChallengeBar"'), 'App home must render the daily objective and its progress.');

const node = { nodeType: 3, nodeValue: 'Die Belohnungen werden durchgemischt …' };
i18n.setLanguage('en');
i18n.translateTree(node);
assert.equal(node.nodeValue, 'Mixing the rewards …');
// Simulate a game script reusing the very same text node for a new message.
node.nodeValue = 'Truhe geöffnet: 500 Coins';
i18n.translateTree(node);
assert.equal(node.nodeValue, 'Chest opened: 500 Coins');
i18n.setLanguage('fr');
i18n.translateTree(node);
assert.equal(node.nodeValue, 'Coffre ouvert : 500 pièces');

i18n.setLanguage('de');
assert.equal(i18n.translate('BISHERIGE ANDROID-APP HERUNTERLADEN (1.3.37)'), 'BISHERIGE ANDROID-APP HERUNTERLADEN (1.3.37)');
i18n.setLanguage('en');
assert.equal(i18n.translate('BISHERIGE ANDROID-APP HERUNTERLADEN (1.3.37)'), 'DOWNLOAD PREVIOUS ANDROID APP (1.3.37)');
i18n.setLanguage('fr');
assert.equal(i18n.translate('BISHERIGE ANDROID-APP HERUNTERLADEN (1.3.37)'), 'TÉLÉCHARGER L’ANCIENNE APPLICATION ANDROID (1.3.37)');
i18n.setLanguage('de');
assert.equal(i18n.translate('ANDROID-APP HERUNTERLADEN'), 'ANDROID-APP HERUNTERLADEN');
i18n.setLanguage('en');
assert.equal(i18n.translate('ANDROID-APP HERUNTERLADEN'), 'DOWNLOAD ANDROID APP');
i18n.setLanguage('fr');
assert.equal(i18n.translate('ANDROID-APP HERUNTERLADEN'), 'TÉLÉCHARGER L’APPLICATION ANDROID');
i18n.setLanguage('en');
assert.equal(i18n.translate('Die Android-App 1.5.0 ist jetzt verfügbar.'), 'The Android app 1.5.0 is now available.');
console.log('i18n regression checks passed: EN / DE / FR, dynamic messages and reused text nodes.');
