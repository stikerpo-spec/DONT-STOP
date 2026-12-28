'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const adminHtml = fs.readFileSync('admin.html','utf8');
const adminJs = fs.readFileSync('admin.js','utf8');
const globalApi = fs.readFileSync('global-api.js','utf8');
const accountUi = fs.readFileSync('account-ui.js','utf8');
const progression = fs.readFileSync('progression.js','utf8');
const index = fs.readFileSync('index.html','utf8');
const game = fs.readFileSync('game.html','utf8');
const progress = fs.readFileSync('progress.html','utf8');
const pkg = require('../package.json');

assert.match(pkg.version, /^\\d+\\.\\d+\\.\\d+$/, 'Package version must remain valid semantic versioning.');
for (const id of ['loginForm','grantForm','eventForm','announcementForm','siteContentForm','playerSearchForm']) {
  assert.ok(adminHtml.includes('id="'+id+'"'), 'Admin page missing '+id);
}
for (const action of ['grant_all','grant_player','start_event','end_event','announcement','site_content']) {
  assert.ok(adminJs.includes("action: '"+action+"'"), 'Admin action missing '+action);
}
assert.ok(adminHtml.includes('2× Coins'), 'Global coin event selector missing');
assert.ok(!adminHtml.includes('2× Gems'), 'Unsupported gems multiplier event must not be offered');
assert.ok(globalApi.includes('ds_global_events'), 'Global events must be loaded from shared backend');
assert.ok(globalApi.includes('ds_site_content'), 'Global website content must be loaded from shared backend');
assert.ok(globalApi.includes('award_run'), 'Run rewards must use server endpoint');
assert.ok(accountUi.includes('window.DontStopGlobal.register'), 'Account UI must use shared registration');
assert.ok(accountUi.includes('window.DontStopGlobal.login'), 'Account UI must use shared login');
assert.ok(index.includes('id="globalAccountPanel"'), 'Home page must show global account controls');
assert.ok(index.includes('id="websiteHeroTitle"') && index.includes('id="appHeroTitle"'), 'Both home page variants must support title editing');
assert.ok(index.includes('data-ds-global-banner'), 'Home page must render global notices');
assert.ok(game.includes('id="globalEventPill"'), 'Game HUD must show active global events');
assert.ok(progress.includes('href="./admin.html"'), 'Garage must link to the shared admin page');
assert.ok(!progression.includes('STIKELI') && !progression.includes('ADMIN_CODE'), 'Old local admin cheat code must be removed');
for (const file of ['admin.html','admin.js','global-api.js','account-ui.js']) {
  assert.ok(pkg.build.files.includes(file), 'Windows build must package '+file);
}
const androidWorkflow=fs.readFileSync('.github/workflows/android-build.yml','utf8');
assert.ok(androidWorkflow.includes('admin.html') && androidWorkflow.includes('global-api.js'), 'Android web bundle must include global admin files');
console.log('global admin regression checks passed.');
