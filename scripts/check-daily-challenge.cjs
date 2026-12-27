'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = { addEventListener() {} };
vm.runInNewContext(fs.readFileSync('daily-challenge.js','utf8'), {
  window, document:{getElementById:()=>null}, Date, Math
}, {filename:'daily-challenge.js'});
const api=window.DontStopDailyChallenge;
assert.ok(api, 'Daily challenge API must be exposed.');
assert.equal(api.challenges.length,6);
const day=new Date(2026,11,27);
const first=api.challengeForDate(day);
assert.equal(first.date,'2026-12-27');
assert.deepEqual(Array.from(api.challenges.map(item=>item.id)).sort(),['coin-rush','combo-master','dodge-runner','endless','score-hunter','survivor'].sort());
assert.equal(api.challengeForDate(new Date(2026,11,27)).id,first.id);
assert.notEqual(api.challengeForDate(new Date(2026,11,28)).id,first.id);
const allGoals={elapsed:999,dodged:999,coins:999,score:999999,combo:999};
assert.equal(api.progressFor(first,allGoals),first.target);
const emptySave={coins:500,dailyChallengeBest:0,progress:{}};
const award=api.rewardPatch(emptySave,allGoals,day);
assert.ok(award);
assert.equal(award.coins,500+first.reward);
assert.equal(award.dailyChallengeRewardDate,'2026-12-27');
assert.equal(api.rewardPatch({...emptySave,dailyChallengeRewardDate:'2026-12-27'},allGoals,day),null);
assert.equal(api.rewardPatch(emptySave,{},day),null);
console.log('Daily challenge checks passed: rotation, progress and once-per-day reward.');
