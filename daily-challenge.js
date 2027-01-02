(() => {
  'use strict';
  const CHALLENGES = [
    { id:'survivor', title:'ÜBERLEBE 45 SEKUNDEN', description:'Bleibe 45 Sekunden am Stück im Run.', metric:'elapsed', target:45, reward:1200, level:5 },
    { id:'dodge-runner', title:'AUSWEICH-PROFI', description:'Weiche in einem Run 24 Hindernissen aus.', metric:'dodged', target:24, reward:1350, level:8 },
    { id:'coin-rush', title:'COIN-STURM', description:'Sammle in einem Run 18 Coins.', metric:'coins', target:18, reward:1450, level:9 },
    { id:'score-hunter', title:'SCORE-HUNTER', description:'Erreiche in einem Run 4.500 Punkte.', metric:'score', target:4500, reward:1650, level:12 },
    { id:'combo-master', title:'COMBO-MASTER', description:'Erreiche eine Combo von 12 Ausweichmanövern.', metric:'combo', target:12, reward:1750, level:14 },
    { id:'endless', title:'ENDLESS', description:'Überlebe 75 Sekunden in einem Run.', metric:'elapsed', target:75, reward:2200, level:17 }
  ];
  const pad = value => String(value).padStart(2, '0');
  function dateKey(date = new Date()) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }
  function challengeForDate(date = new Date()) {
    const key = dateKey(date);
    const ordinal = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
    const index = ((ordinal % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length;
    return { ...CHALLENGES[index], date:key };
  }
  function progressFor(challenge, stats = {}) {
    if (!challenge) return 0;
    const rawValue = challenge.metric === 'coins'
      ? (stats.collectedCoins ?? stats.coins ?? stats.runCoins ?? 0)
      : challenge.metric === 'combo'
        ? (stats.bestCombo ?? stats.combo ?? 0)
        : stats[challenge.metric];
    const value = Number(rawValue || 0);
    return Math.min(challenge.target, Math.max(0, challenge.metric === 'elapsed' ? value : Math.floor(value)));
  }
  function summary(save = {}, stats = null, date = new Date()) {
    const challenge = challengeForDate(date);
    const activeRun = save.progress?.activeRun;
    const activeRunMatches = activeRun?.mode === 'daily' && activeRun.dailyChallengeDate === challenge.date && activeRun.dailyChallengeId === challenge.id;
    const runStats = stats || (activeRunMatches ? activeRun : {});
    const liveProgress = progressFor(challenge, runStats);
    const claimed = save.dailyChallengeRewardDate === challenge.date;
    const completed = save.dailyChallengeCompleted;
    const hasRecordedCompletion = completed?.date === challenge.date && completed?.id === challenge.id;
    const savedProgress = hasRecordedCompletion
      ? progressFor(challenge, { [challenge.metric]:completed.progress })
      : 0;
    const progress = Math.max(liveProgress, savedProgress, claimed ? challenge.target : 0);
    return { ...challenge, progress, complete:progress >= challenge.target, claimed, bestScore:Number(save.dailyChallengeBest || 0) };
  }
  function rewardPatch(save = {}, stats = {}, date = new Date()) {
    const current = summary(save, stats, date);
    if (!current.complete || current.claimed) return null;
    const reward = current.reward;
    return {
      coins:Math.max(0, Number(save.coins) || 0) + reward,
      dailyChallengeRewardDate:current.date,
      dailyChallengeCompleted:{ id:current.id, date:current.date, progress:current.progress, reward },
      reward
    };
  }
  let lastStats = null;
  const translate = value => window.DontStopI18n?.translate?.(value) ?? value;
  const format = value => window.DontStopI18n?.formatNumber?.(value) ?? Math.max(0, Math.floor(Number(value) || 0)).toLocaleString('en-US');
  function renderHud(stats = null) {
    if (stats) lastStats = stats;
    const root = document.getElementById('dailyChallengeHud');
    if (!root) return;
    const mode = new URLSearchParams(location.search).get('mode') || 'normal';
    root.hidden = mode !== 'daily';
    if (mode !== 'daily') return;
    const save = window.DontStopSave?.read?.() || {};
    const current = summary(save, lastStats);
    const title = document.getElementById('dailyChallengeTitle');
    const description = document.getElementById('dailyChallengeDescription');
    const progress = document.getElementById('dailyChallengeProgress');
    const bar = document.getElementById('dailyChallengeBar');
    const reward = document.getElementById('dailyChallengeReward');
    const status = document.getElementById('dailyChallengeStatus');
    if (title) title.textContent = translate(current.title);
    if (description) description.textContent = translate(current.description);
    if (progress) progress.textContent = format(current.progress) + ' / ' + format(current.target);
    if (bar) bar.style.width = (current.progress / current.target * 100) + '%';
    if (reward) reward.textContent = '+' + format(current.reward) + ' ' + translate('Coins');
    if (status) status.textContent = current.claimed
      ? translate('BELOHNUNG HEUTE BEREITS ERHALTEN')
      : current.complete
        ? translate('ZIEL ERREICHT! RUN BEENDEN, UM DIE BELOHNUNG ZU SICHERN.')
        : translate('ERREICHE DAS TAGESZIEL, UM COINS ZU VERDIENEN.');
    root.classList.toggle('is-complete', current.complete || current.claimed);
  }
  window.DontStopDailyChallenge = { challenges:CHALLENGES, dateKey, challengeForDate, progressFor, summary, rewardPatch, renderHud };
  window.addEventListener('dontstop:languagechange', () => renderHud(lastStats));
})();