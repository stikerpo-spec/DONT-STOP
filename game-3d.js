(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const canvas = $('world3d'), fxCanvas = $('trailFx');
  const overlay = $('overlay'), overlayText = $('overlayText');
  const startBtn = $('startBtn'), resumeBtn = $('resumeBtn'), pauseBtn = $('pauseBtn'), leaveRaceBtn = $('leaveRaceBtn');
  const leftBtn = $('leftBtn'), rightBtn = $('rightBtn'), jumpBtn = $('jumpBtn');
  const scoreEl = $('score'), bestEl = $('best'), coinsEl = $('coins'), levelEl = $('level'), savePill = $('savePill');
  const feedback = $('gameFeedback'), laneGuidance = $('laneGuidance'), guidanceText = $('guidanceText');
  const modePill = $('modePill'), worldPill = $('worldPill'), raceStatus = $('raceStatus'), racePlayers = $('racePlayers');
  if (![canvas,overlay,overlayText,startBtn,resumeBtn,leftBtn,rightBtn,jumpBtn,scoreEl,bestEl,coinsEl,levelEl,savePill].every(Boolean)) return;

  const LEVEL_NAMES = ['NORMAL','SCHNELL','HART','EXTREM','CHAOS','TURBO','NERVEN','RISKANT','BRUTAL','MASTER','APEX','INSANE','NIGHTMARE','OVERLOAD','MERCILESS','GODLIKE','APOCALYPSE','IMPOSSIBLE','LEGEND','ULTIMATE'];
  const LANES = [-2.35,0,2.35];
  const STORY = [
    {id:1,title:'THE FIRST ESCAPE',subtitle:'The city is waking up.',brief:'A delivery drone has lost control. Find your rhythm and stay on the road.',objective:'SURVIVE 35 SECONDS',metric:'elapsed',target:35,reward:1800,world:'city'},
    {id:2,title:'NEON PURSUIT',subtitle:'The night shift begins.',brief:'Traffic is getting faster. Prove you can dodge a full wave without losing your focus.',objective:'DODGE 30 OBSTACLES',metric:'dodged',target:30,reward:2600,world:'night'},
    {id:3,title:'COIN CIRCUIT',subtitle:'Every coin counts.',brief:'The route is packed with collectibles. Take the safe lines and fill your wallet.',objective:'COLLECT 20 COINS',metric:'collectedCoins',target:20,reward:3400,world:'cyber'},
    {id:4,title:'DESERT RUN',subtitle:'Heat on the horizon.',brief:'The road disappears into the sand. Keep your combo going through the long stretch.',objective:'REACH A COMBO OF 18',metric:'combo',target:18,reward:4200,world:'desert'},
    {id:5,title:'THE LAST LINE',subtitle:'One final run.',brief:'The city is yours to escape. Push through the final route and beat your best.',objective:'REACH 12,000 SCORE',metric:'score',target:12000,reward:7000,world:'volcano'}
  ];
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const fmt = n => window.DontStopI18n?.formatNumber?.(n) ?? Math.max(0,Math.floor(Number(n)||0)).toLocaleString('en-US');
  const readSave = () => { try { return window.DontStopSave?.read?.() || {}; } catch { return {}; } };
  const writeSave = patch => { try { return Boolean(window.DontStopSave?.set?.(patch)); } catch { return false; } };
  const query = new URLSearchParams(location.search);
  let mode = query.get('mode') || 'normal';
  let storyChapter = clamp(Number(query.get('chapter') || 1),1,STORY.length);
  const roomId = query.get('room') || '';
  let renderer, trailFx, fxCtx, state = readSave();
  let running=false, gameOver=false, raf=0, lastFrame=0, elapsed=0, score=0, runCoins=0, collectedCoins=0, dodged=0, combo=0, bestCombo=0;
  let lane=1, jumpStarted=0, jumpDuration=640, shieldCharges=0, invulnerableUntil=0, flashUntil=0, shakeUntil=0;
  let spawnTimer=1.25, saveTimer=0, objects=[], remotePlayers=[], realtime=null, roomInfo=null, multiplayerReady=false;
  let feedbackUntil=0, mysterySignalSent=false, lastBroadcast=0, lastDistrict='', districtFlashUntil=0, districtFlashColor='80,232,255';
  const STORY_OBJECTIVES = {elapsed:()=>elapsed,dodged:()=>dodged,collectedCoins:()=>collectedCoins,combo:()=>bestCombo,score:()=>Math.floor(score)};
  const CHARACTER_COLORS = {starter:[.12,.76,.92],speedster:[.99,.48,.12],collector:[.20,.84,.48],ninja:[.55,.40,.96],robot:[.68,.78,.88],void:[.33,.16,.60]};
  const OBSTACLE_TYPES = ['car','barrier','construction'];

  try {
    renderer = window.DontStop3DRenderer.create(canvas);
  } catch (error) {
    console.error("DON'T STOP 3D renderer failed:",error);
    const message = window.DontStopI18n?.translate?.('Die Spielwelt konnte nicht gestartet werden. Bitte öffne das Spiel auf einem Gerät mit WebGL-Unterstützung.') || 'The game world could not start. Please open the game on a device with WebGL support.';
    overlayText.textContent = message;
    startBtn.hidden = true;
    const fallback = document.createElement('a');
    fallback.className = 'btn primary';
    fallback.href = './index.html';
    fallback.textContent = 'RETURN TO MAIN MENU';
    startBtn.parentElement?.insertBefore(fallback,startBtn);
    return;
  }
  fxCtx = fxCanvas?.getContext('2d',{alpha:true}) || null;
  trailFx = window.DontStopTrailEffects?.create?.() || null;

  function activeUpgrades() { return mode === 'hardcore' ? {} : (state.upgrades || {}); }
  function currentWorld() {
    if (mode === 'story') return STORY[storyChapter-1].world;
    return state.progression?.world || 'city';
  }
  function currentDistrict() {
    return window.DontStop3DRenderer?.districtAt?.(elapsed) || ['neon-city','industrial','skyline'][Math.floor(Math.max(0,elapsed)/42)%3];
  }
  const DISTRICT_LABELS = {
    'neon-city':'NEON CITY',
    industrial:'INDUSTRIAL DISTRICT',
    skyline:'SKYLINE DISTRICT'
  };
  function currentRunnerColor() {
    const id = state.progression?.character || 'starter';
    return CHARACTER_COLORS[id] || CHARACTER_COLORS.starter;
  }
  function gameSpeed() { return 12.5 + Number(state.selectedLevel || 1) * .58 + Math.min(7,elapsed*.025); }
  function setStatus(text) { if(savePill) savePill.textContent = window.DontStopI18n?.translate?.(text) || text; }
  function showFeedback(message,duration=1100) {
    if (!feedback) return;
    feedback.textContent = window.DontStopI18n?.translate?.(message) || message;
    feedback.classList.add('visible');
    feedbackUntil = performance.now() + duration;
  }
  function updateHud() {
    scoreEl.textContent = fmt(score);
    bestEl.textContent = fmt(state.bestScore || 0);
    coinsEl.textContent = fmt(Number(state.coins || 0) + (mode==='multiplayer'?0:runCoins));
    const level = Number(state.selectedLevel || 1);
    levelEl.textContent = level + ' • ' + (mode==='story'?'STORY':mode==='daily'?'DAILY':mode==='multiplayer'?'RACE':mode==='hardcore'?'HARDCORE':LEVEL_NAMES[level-1]);
    if (modePill) {
      modePill.hidden = false;
      modePill.textContent = mode==='story'?'📖 STORY · '+storyChapter+'/5':mode==='multiplayer'?'⚡ LIVE RACE':mode==='daily'?'🎯 DAILY CHALLENGE':mode==='hardcore'?'💀 HARDCORE':'🏁 ENDLESS RUN';
    }
    if (worldPill) {
      const label=DISTRICT_LABELS[currentDistrict()]||'NEON CITY';
      worldPill.textContent=window.DontStopI18n?.translate?.(label)||label;
    }
    updateStoryHud();
  }
  function updateStoryHud() {
    const box=$('storyObjective');
    if (!box) return;
    box.hidden = mode !== 'story';
    if (mode !== 'story') return;
    const chapter=STORY[storyChapter-1],value=STORY_OBJECTIVES[chapter.metric]();
    const title=$('storyObjectiveTitle'),bar=$('storyObjectiveBar'),progress=$('storyObjectiveProgress');
    if(title)title.textContent=chapter.objective;
    if(bar)bar.style.width=(Math.min(100,value/chapter.target*100))+'%';
    if(progress)progress.textContent=fmt(Math.min(chapter.target,value))+' / '+fmt(chapter.target);
  }
  function updateDailyHud() {
    if (mode!=='daily') return window.DontStopDailyChallenge?.renderHud(null);
    window.DontStopDailyChallenge?.renderHud({elapsed,score,coins:runCoins,collectedCoins,dodged,combo:bestCombo});
  }
  function addRunCoins(amount=1) {
    const upgradeMultiplier=clamp(1+Number(activeUpgrades().multiplier||0)*.25+Number(state.progression?.prestige||0)*.05,1,4);
    const globalMultiplier=window.DontStopGlobal?.getCoinMultiplier?.()||1;
    runCoins += Math.max(1,Math.round(amount*upgradeMultiplier*globalMultiplier));
  }
  function saveActiveRun() {
    if (!running || gameOver || mode==='multiplayer') return true;
    const dailyChallenge = mode==='daily' ? window.DontStopDailyChallenge?.challengeForDate?.() : null;
    const activeRun={score:Math.floor(score),elapsed,runCoins,collectedCoins,dodged,lane,selectedLevel:Number(state.selectedLevel||1),mode,storyChapter,combo,bestCombo,
      ...(dailyChallenge ? {dailyChallengeDate:dailyChallenge.date,dailyChallengeId:dailyChallenge.id} : {})};
    const ok=writeSave({progress:{...(state.progress||{}),lane,activeRun}});
    state=readSave();setStatus(ok?'GESPEICHERT':'SAVE FEHLER');return ok;
  }
  function clearObjects(){objects=[];}
  function spawnPattern() {
    const safeLane=Math.floor(Math.random()*3);
    const hard=Number(state.selectedLevel||1)>=7;
    const double=hard&&Math.random()<Math.min(.34,.04+Number(state.selectedLevel||1)*.012);
    const firstHazard=(safeLane+1+Math.floor(Math.random()*2))%3;
    objects.push({kind:'obstacle',type:OBSTACLE_TYPES[Math.floor(Math.random()*OBSTACLE_TYPES.length)],lane:firstHazard,laneX:LANES[firstHazard],z:-44,seed:Math.floor(Math.random()*10),resolved:false});
    if(double){
      const secondHazard=3-safeLane-firstHazard;
      objects.push({kind:'obstacle',type:OBSTACLE_TYPES[Math.floor(Math.random()*OBSTACLE_TYPES.length)],lane:secondHazard,laneX:LANES[secondHazard],z:-52,seed:Math.floor(Math.random()*10),resolved:false});
    }
    if(Math.random()<.88)objects.push({kind:'coin',lane:safeLane,laneX:LANES[safeLane],z:-39-Math.random()*3,spin:Math.random()*6,resolved:false});
  }
  function jumpLift(now) {
    if(!jumpStarted)return 0;
    const p=(now-jumpStarted)/jumpDuration;
    if(p<0||p>1)return 0;
    return Math.sin(p*Math.PI)*(1.55+Number(activeUpgrades().jump||0)*.035);
  }
  function move(delta) {
    if(!running)return;
    const next=clamp(lane+delta,0,2);
    if(next===lane)return;
    lane=next;
    updateGuidance();
  }
  function jump() {
    if(!running)return;
    const now=performance.now();
    if(now<jumpStarted+jumpDuration-100)return;
    jumpDuration=620+Number(activeUpgrades().jump||0)*38;
    jumpStarted=now;
  }
  function updateGuidance() {
    if(!laneGuidance)return;
    const danger=[false,false,false];
    for(const obj of objects){
      if(obj.kind==='obstacle'&&!obj.resolved&&obj.z>-12&&obj.z<1.6)danger[obj.lane]=true;
    }
    [...laneGuidance.children].forEach((node,index)=>{
      node.classList.toggle('current',index===lane);
      node.classList.toggle('danger',danger[index]);
      node.classList.toggle('safe',!danger[index]);
      node.textContent=(['LEFT','MIDDLE','RIGHT'][index])+(danger[index]?' · DANGER':' · CLEAR');
    });
    const current=danger[lane];
    if(guidanceText){
      guidanceText.textContent=current?'⚠ OBSTACLE AHEAD · CHANGE LANE':'LANE OVERVIEW · RED = OBSTACLE';
      guidanceText.classList.toggle('warning',current);
    }
  }
  function updateObjects(dt,now) {
    spawnTimer-=dt;
    if(spawnTimer<=0){spawnPattern();spawnTimer=Math.max(.82,1.58-Number(state.selectedLevel||1)*.026-elapsed*.0015);}
    const speed=gameSpeed(),slowmo=Number(activeUpgrades().slowmo||0);
    const near=objects.some(o=>o.kind==='obstacle'&&!o.resolved&&o.lane===lane&&o.z>.1&&o.z<1.8);
    const scale=near&&slowmo>0?Math.max(.66,1-slowmo*.055):1;
    const lift=jumpLift(now);
    for(let i=objects.length-1;i>=0;i--){
      const obj=objects[i];obj.z+=speed*scale*dt;
      if(obj.kind==='coin'){
        const magnet=Number(activeUpgrades().magnet||0);
        const laneDistance=Math.abs(obj.lane-lane);
        if(!obj.resolved&&laneDistance<=(magnet>0?1:0)&&obj.z>=1.2&&obj.z<3.6){
          obj.resolved=true;collectedCoins++;addRunCoins(magnet>0?2:1);
          showFeedback(magnet>0?'COIN MAGNET · COIN COLLECTED':'+ COIN',520);
        }
      } else if(!obj.resolved&&obj.z>=1.65){
        if(obj.lane===lane&&lift<.86){
          if(now<invulnerableUntil){obj.resolved=true;}
          else if(shieldCharges>0){
            shieldCharges--;invulnerableUntil=now+1200;obj.resolved=true;
            showFeedback('SHIELD ACTIVE · '+shieldCharges+' LEFT',1100);
          } else {
            showFeedback('HIT!',700);finishRun('YOU WERE HIT');return false;
          }
        } else {
          obj.resolved=true;dodged++;combo++;bestCombo=Math.max(bestCombo,combo);addRunCoins(1);
          if(combo%5===0)showFeedback('PERFECT DODGE · COMBO '+combo,820);
        }
      }
    }
    objects=objects.filter(o=>o.z<7&&!((o.resolved)&&o.z>4));
    return true;
  }
  function objectiveValue(chapter) { return STORY_OBJECTIVES[chapter.metric](); }
  function finishRun(reason) {
    if(!running)return;
    running=false;gameOver=true;cancelAnimationFrame(raf);
    const previousBest=Number(state.bestScore||0),finalScore=Math.floor(score),stats=state.statistics||{};
    let storyReward=0,dailyReward=0;
    if(mode==='multiplayer'){
      overlayText.innerHTML='<strong>RACE FINISHED</strong><br><br>Score: <strong>'+fmt(finalScore)+'</strong><br>Dodges: <strong>'+fmt(dodged)+'</strong><br>Players stay in the room results while the session is open.';
    }
    if(mode==='multiplayer'&&leaveRaceBtn)leaveRaceBtn.hidden=false;else{
      const patch={
        bestScore:Math.max(previousBest,finalScore),
        bestTime:Math.max(Number(state.bestTime||0),elapsed),
        bestCombo:Math.max(Number(state.bestCombo||0),bestCombo),
        coins:Number(state.coins||0)+runCoins,
        statistics:{...stats,totalRuns:Number(stats.totalRuns||0),totalTime:Number(stats.totalTime||0)+elapsed,totalDodges:Number(stats.totalDodges||0)+dodged},
        season:{...(state.season||{}),xp:Number(state.season?.xp||0)+Math.max(0,Math.floor(finalScore/20))},
        progress:{...(state.progress||{}),lane,activeRun:null}
      };
      if(mode==='hardcore')patch.hardcoreBest=Math.max(Number(state.hardcoreBest||0),finalScore);
      if(mode==='daily'){
        patch.dailyChallengeBest=Math.max(Number(state.dailyChallengeBest||0),finalScore);
        const award=window.DontStopDailyChallenge?.rewardPatch(state,{elapsed,score:finalScore,coins:runCoins,collectedCoins,dodged,combo:bestCombo});
        if(award){dailyReward=Number(award.reward||0);patch.coins+=dailyReward;patch.dailyChallengeRewardDate=award.dailyChallengeRewardDate;patch.dailyChallengeCompleted=award.dailyChallengeCompleted;}
      }
      if(mode==='story'){
        const chapter=STORY[storyChapter-1],value=objectiveValue(chapter);
        const campaign={completed:[...(state.storyCampaign?.completed||[])],current:Number(state.storyCampaign?.current||1),claimed:[...(state.storyCampaign?.claimed||[])]};
        const complete=value>=chapter.target&&!campaign.completed.includes(chapter.id);
        if(complete){
          campaign.completed.push(chapter.id);campaign.current=Math.max(campaign.current,Math.min(STORY.length,chapter.id+1));
          if(!campaign.claimed.includes(chapter.id)){campaign.claimed.push(chapter.id);storyReward=chapter.reward;patch.coins+=storyReward;}
        }
        patch.storyCampaign=campaign;
        patch.worldUnlocksSeen=state.worldUnlocksSeen||['city'];
      }
      writeSave(patch);state=readSave();setStatus('GESPEICHERT');
      if(mode==='normal' && window.DontStopGlobal?.hasSession?.()){
        window.DontStopGlobal.socialRequest('submit_score',{score:finalScore,duration_seconds:Math.max(3,Math.floor(elapsed)),dodges,coins_collected:collectedCoins,world:currentWorld(),mode:'normal'})
          .then(result=>{ if(result?.ok) showFeedback('COMMUNITY SCORE SUBMITTED',1500); })
          .catch(error=>console.warn('Community score submission skipped:',error));
      }
      if(window.DontStopGlobal?.hasSession?.()){
        const bonusKey=patch.dailyChallengeRewardDate?'daily:'+String(patch.dailyChallengeRewardDate):null;
        const baseReward=runCoins+storyReward;
        window.DontStopGlobal.awardRun(baseReward,elapsed,dailyReward,bonusKey).then(()=>{state=readSave();updateHud();setStatus('CLOUD-SAVE');}).catch(error=>console.warn('Cloud reward sync failed:',error));
      }
      const modeLabel=mode==='story'?'STORY CHAPTER '+storyChapter:mode==='daily'?'DAILY CHALLENGE':mode==='hardcore'?'HARDCORE':'ENDLESS RUN';
      overlayText.innerHTML='<strong>'+reason+'</strong><br><br>'+modeLabel+' · '+currentWorld().toUpperCase()+
        '<br>Score: <strong>'+fmt(finalScore)+'</strong><br>Dodged: <strong>'+fmt(dodged)+'</strong>'+
        '<br>Coins collected: <strong>+'+fmt(runCoins)+'</strong>'+
        (finalScore>previousBest?'<br><strong>🏆 NEW HIGH SCORE!</strong>':'')+
        (dailyReward>0?'<br><strong>DAILY OBJECTIVE COMPLETE!</strong><br>+'+fmt(dailyReward)+' Coins':'')+
        (mode==='story'?(objectiveValue(STORY[storyChapter-1])>=STORY[storyChapter-1].target?'<br><strong>CHAPTER COMPLETE!</strong><br>+'+fmt(storyReward)+' Coins':'<br>Chapter objective not complete yet.'):'');
    }
    if(realtime){realtime.sendState({lane,jump:0,score:finalScore,elapsed,color:currentRunnerColor()});}
    if(mode==='multiplayer'&&realtime)realtime.close();
    if(mode==='story')startBtn.textContent='RETRY CHAPTER';
    else startBtn.textContent='PLAY AGAIN';
    startBtn.hidden=false;resumeBtn.hidden=true;overlay.classList.remove('hidden');
    updateHud();updateDailyHud();renderer.render({world:currentWorld(),district:currentDistrict(),time:elapsed,speed:gameSpeed(),lane,jump:0,objects,remotePlayers,userId:window.DontStopGlobal?.getUser?.()?.id||'',runnerColor:currentRunnerColor()});
  }
  function pauseRun() {
    if(!running)return;
    if(mode!=='multiplayer')saveActiveRun();
    running=false;cancelAnimationFrame(raf);overlay.classList.remove('hidden');
    if(mode==='multiplayer'){
      startBtn.hidden=false;resumeBtn.hidden=true;startBtn.textContent='RESUME RACE';
    }else{
      startBtn.hidden=true;resumeBtn.hidden=false;resumeBtn.textContent='RESUME RUN';
    }
    if(leaveRaceBtn)leaveRaceBtn.hidden=mode!=='multiplayer';
    overlayText.textContent=mode==='multiplayer'?'Race paused. Resume when you are ready.':'Run saved. Press RESUME RUN to continue.';
    renderer.render({world:currentWorld(),district:currentDistrict(),time:elapsed,speed:gameSpeed(),lane,jump:jumpLift(performance.now()),objects,remotePlayers,runnerColor:currentRunnerColor()});
  }
  function drawEffects(dt,now,playerScreen) {
    if(!fxCtx||!fxCanvas)return;
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    const w=Math.max(1,Math.floor(fxCanvas.clientWidth*dpr)),h=Math.max(1,Math.floor(fxCanvas.clientHeight*dpr));
    if(fxCanvas.width!==w||fxCanvas.height!==h){fxCanvas.width=w;fxCanvas.height=h;}
    fxCtx.clearRect(0,0,w,h);
    if(trailFx){
      trailFx.emit(playerScreen.playerX*dpr,playerScreen.playerY*dpr,state.progression?.trail||'none',dt);
      trailFx.update(dt);trailFx.draw(fxCtx);
    }
    if(now<flashUntil){fxCtx.fillStyle='rgba(255,45,65,.14)';fxCtx.fillRect(0,0,w,h);}
    if(now<districtFlashUntil){
      const progress=1-(districtFlashUntil-now)/620;
      const alpha=.10*Math.max(0,Math.sin(Math.PI*progress));
      fxCtx.fillStyle='rgba('+districtFlashColor+','+alpha.toFixed(3)+')';
      fxCtx.fillRect(0,0,w,h);
    }
    if(now<feedbackUntil&&feedback){feedback.classList.add('visible');}
    else feedback?.classList.remove('visible');
  }
  function loop(now) {
    if(!running)return;
    const dt=Math.min(.04,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
    elapsed+=dt;score+=dt*(80+Number(state.selectedLevel||1)*12+elapsed*1.2);
    const districtNow=currentDistrict();
    if(districtNow!==lastDistrict){
      lastDistrict=districtNow;
      districtFlashUntil=now+620;
      districtFlashColor=districtNow==='industrial'?'255,176,77':districtNow==='skyline'?'93,166,255':'80,232,255';
      const districtLabel=DISTRICT_LABELS[districtNow]||'NEON CITY';
      showFeedback(window.DontStopI18n?.translate?.('ENTERING '+districtLabel)||'ENTERING '+districtLabel,1700);
    }
    if(!mysterySignalSent&&elapsed>=7.07){mysterySignalSent=true;window.dispatchEvent(new CustomEvent('dontstop:mysterysignal'));}
    if(!updateObjects(dt,now))return;
    if(mode==='multiplayer'&&realtime&&now-lastBroadcast>90){
      realtime.sendState({lane,jump:jumpLift(now),score,elapsed,color:currentRunnerColor()});
      lastBroadcast=now;
    }
    updateHud();updateDailyHud();updateGuidance();
    const world=currentWorld();
    const screen=renderer.render({
      world,district:currentDistrict(),time:elapsed,speed:gameSpeed(),lane,jump:jumpLift(now),objects,remotePlayers,
      userId:window.DontStopGlobal?.getUser?.()?.id||'',runnerColor:currentRunnerColor(),laneX:LANES[lane]
    });
    drawEffects(dt,now,screen);
    saveTimer+=dt;
    if(mode!=='multiplayer'&&saveTimer>=.9){saveActiveRun();saveTimer=0;}
    raf=requestAnimationFrame(loop);
  }
  function resetRun(resume=false) {
    state=readSave();clearObjects();trailFx?.reset();gameOver=false;running=true;
    const active=state.progress?.activeRun;
    const dailyChallenge=mode==='daily'?window.DontStopDailyChallenge?.challengeForDate?.():null;
    const dailyRunMatches=mode!=='daily'||Boolean(dailyChallenge&&active?.dailyChallengeDate===dailyChallenge.date&&active?.dailyChallengeId===dailyChallenge.id);
    if(resume&&active&&active.mode===mode&&dailyRunMatches){
      state={...state,selectedLevel:clamp(Number(active.selectedLevel||dailyChallenge?.level||state.selectedLevel||1),1,20)};
      elapsed=Math.max(0,Number(active.elapsed||0));score=Math.max(0,Number(active.score||0));
      runCoins=Math.max(0,Number(active.runCoins||0));collectedCoins=Math.max(0,Number(active.collectedCoins||0));
      dodged=Math.max(0,Number(active.dodged||0));lane=clamp(Number(active.lane??1),0,2);
      combo=Math.max(0,Number(active.combo||0));bestCombo=Math.max(combo,Number(active.bestCombo||0));
      storyChapter=clamp(Number(active.storyChapter||storyChapter),1,STORY.length);
    }else{
      elapsed=0;score=0;runCoins=0;collectedCoins=0;dodged=0;combo=0;bestCombo=0;lane=1;
      const selectedLevel=mode==='daily'?clamp(Number(dailyChallenge?.level||state.selectedLevel||1),1,20):clamp(Number(state.selectedLevel||1),1,20);
      state={...state,selectedLevel};
      const activeRun={score:0,elapsed:0,runCoins:0,collectedCoins:0,dodged:0,lane,selectedLevel,mode,storyChapter,combo:0,bestCombo:0,
        ...(dailyChallenge?{dailyChallengeDate:dailyChallenge.date,dailyChallengeId:dailyChallenge.id}:{})};
      if(mode==='normal'||mode==='story'||mode==='daily'||mode==='hardcore')writeSave({statistics:{...(state.statistics||{}),totalRuns:Number(state.statistics?.totalRuns||0)+1},progress:{...(state.progress||{}),lane,activeRun}});
      state={...readSave(),selectedLevel};
    }
    lastDistrict=currentDistrict();districtFlashUntil=0;
    jumpStarted=0;shieldCharges=Math.max(0,Number(activeUpgrades().shield||0));invulnerableUntil=0;
    spawnTimer=.95;saveTimer=0;lastBroadcast=0;mysterySignalSent=false;
    startBtn.hidden=true;resumeBtn.hidden=true;overlay.classList.add('hidden');
    updateHud();updateDailyHud();setStatus('GESPEICHERT');lastFrame=performance.now();
    renderer.render({world:currentWorld(),district:currentDistrict(),time:elapsed,speed:gameSpeed(),lane,jump:0,objects,remotePlayers,runnerColor:currentRunnerColor()});
    raf=requestAnimationFrame(loop);
  }
  async function startRun(resume=false) {
    if(running)return;
    try{
      await window.DontStopGlobal?.refresh?.(true);
      if(window.DontStopGlobal?.hasSession?.())await window.DontStopGlobal.loadPlayer();
    }catch(error){console.warn('Online account refresh skipped:',error);}
    state=readSave();
    if(mode==='story'){
      const unlocked=clamp(Number(state.storyCampaign?.current||1),1,STORY.length);
      if(storyChapter>unlocked){
        storyChapter=unlocked;
        history.replaceState(null,'',location.pathname+'?mode=story&chapter='+storyChapter);
        showFeedback('THIS STORY CHAPTER IS LOCKED',1500);
      }
    }
    if(mode==='multiplayer'){
      if(!roomId){showFeedback('NO RACE ROOM SELECTED');return;}
      if(!realtime||realtime.closed)startRealtime();
      if(!realtime?.connected){showFeedback('CONNECTING TO RACE ROOM',1300);return;}
    }
    resetRun(resume);
  }
  function startRealtime() {
    if(mode!=='multiplayer'||!roomId)return;
    if(realtime&&!realtime.closed)return;
    const user=window.DontStopGlobal?.getUser?.();
    if(!user?.id){
      if(raceStatus)raceStatus.textContent='SIGN IN REQUIRED';
      if(startBtn)startBtn.disabled=true;
      return;
    }
    realtime=new window.DontStopRealtimeRoom({
      roomId,userId:user.id,username:user.username,
      onStatus:status=>{
        if(raceStatus)raceStatus.textContent=({
          CONNECTING:'CONNECTING…',CONNECTED:'LIVE CONNECTION',RECONNECTING:'RECONNECTING…',
          CHANNEL_DENIED:'ROOM ACCESS DENIED',LOGIN_REQUIRED:'SIGN IN REQUIRED',DISCONNECTED:'DISCONNECTED',
          CONNECTION_WARNING:'CONNECTION WARNING'
        }[status]||status);
        multiplayerReady=status==='CONNECTED';
        if(startBtn)startBtn.disabled=!multiplayerReady;
      },
      onState:players=>{remotePlayers=players||[];if(racePlayers)racePlayers.textContent=remotePlayers.length+' opponents online';}
    });
    realtime.connect();
    if(racePlayers)racePlayers.textContent='Connecting to the race…';
  }
  function handleAccountChange(event) {
    if(mode!=='multiplayer')return;
    if(event.detail?.signedIn){
      if(!realtime||realtime.closed)startRealtime();
      return;
    }
    realtime?.close();
    realtime=null;
    remotePlayers=[];
    multiplayerReady=false;
    if(startBtn)startBtn.disabled=true;
    if(raceStatus)raceStatus.textContent='SIGN IN REQUIRED';
    if(racePlayers)racePlayers.textContent='Sign in to reconnect to this race.';
  }
  function detectResume() {
    const active=state.progress?.activeRun;
    const dailyChallenge=mode==='daily'?window.DontStopDailyChallenge?.challengeForDate?.():null;
    const dailyRunMatches=mode!=='daily'||Boolean(dailyChallenge&&active?.dailyChallengeDate===dailyChallenge.date&&active?.dailyChallengeId===dailyChallenge.id);
    if(active&&Number(active.elapsed)>0&&active.mode===mode&&mode!=='multiplayer'&&dailyRunMatches){
      resumeBtn.hidden=false;
      overlayText.textContent='Saved run · Level '+(active.selectedLevel||1)+' · '+Number(active.elapsed).toFixed(1)+' seconds · '+fmt(active.runCoins||0)+' coins.';
    }
    if(mode==='story'){
      const chapter=STORY[storyChapter-1];
      overlayText.textContent=chapter.title+'\\n'+chapter.brief+'\\nObjective: '+chapter.objective+'.';
      startBtn.textContent='START CHAPTER';
    }
    if(mode==='multiplayer'){
      if(leaveRaceBtn)leaveRaceBtn.hidden=false;
      startBtn.textContent='START RACE';
      startBtn.disabled=true;
      resumeBtn.hidden=true;
      overlayText.textContent='Live ghost race · '+roomId.slice(0,8)+'\\nWait until the lobby is ready, then start your run.';
      startRealtime();
    }
  }
  function resizeFx(){renderer.resize();}
  startBtn.addEventListener('click',()=>{
    if(mode==='multiplayer' && gameOver===false && elapsed>0 && !running && realtime?.connected){
      running=true;overlay.classList.add('hidden');lastFrame=performance.now();raf=requestAnimationFrame(loop);return;
    }
    startRun(false);
  });
  resumeBtn.addEventListener('click',()=>startRun(true));
  pauseBtn?.addEventListener('click',pauseRun);
  async function leaveRaceRoom() {
    if(mode!=='multiplayer')return;
    if(leaveRaceBtn)leaveRaceBtn.disabled=true;
    try{
      if(window.DontStopGlobal?.hasSession?.())await window.DontStopGlobal.socialRequest('room_leave');
    }catch(error){console.warn('Race room leave request failed:',error);}
    realtime?.close();
    realtime=null;
    location.href='./online.html';
  }
  leaveRaceBtn?.addEventListener('click',leaveRaceRoom);
  leftBtn.addEventListener('click',()=>move(-1));rightBtn.addEventListener('click',()=>move(1));jumpBtn.addEventListener('click',jump);
  window.addEventListener('keydown',event=>{
    if(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)return;
    const key=event.key.toLowerCase();
    if(event.key==='ArrowLeft'||key==='a'){event.preventDefault();move(-1);}
    else if(event.key==='ArrowRight'||key==='d'){event.preventDefault();move(1);}
    else if(event.key==='ArrowUp'||key==='w'||event.code==='Space'){event.preventDefault();jump();}
    else if(event.key==='Escape'&&running){event.preventDefault();pauseRun();}
  });
  let touchStartX=0,touchStartY=0;
  canvas.addEventListener('touchstart',event=>{const t=event.changedTouches[0];if(!t)return;touchStartX=t.clientX;touchStartY=t.clientY;},{passive:true});
  canvas.addEventListener('touchend',event=>{
    const t=event.changedTouches[0];if(!t)return;const dx=t.clientX-touchStartX,dy=t.clientY-touchStartY;
    if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;
    if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy<0)jump();
  },{passive:true});
  window.addEventListener('resize',resizeFx);
  window.addEventListener('pagehide',()=>{
    if(mode!=='multiplayer')saveActiveRun();
    else if(roomId&&window.DontStopGlobal?.hasSession?.()){
      window.DontStopGlobal.socialRequest('room_leave',{}, {keepalive:true}).catch(()=>{});
    }
    realtime?.close();
  });
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&mode!=='multiplayer')saveActiveRun();});
  document.addEventListener('click',event=>{const link=event.target.closest?.('[data-discord-invite]');if(!link)return;if(window.Capacitor?.isNativePlatform?.()&&window.Capacitor?.Plugins?.App?.openUrl){event.preventDefault();window.Capacitor.Plugins.App.openUrl({url:link.href}).catch(()=>{window.location.href=link.href;});}});
  detectResume();
  updateHud();updateGuidance();renderer.render({world:currentWorld(),district:currentDistrict(),time:0,speed:gameSpeed(),lane,jump:0,objects,remotePlayers,runnerColor:currentRunnerColor()});
  window.addEventListener('dontstop:account',handleAccountChange);
  window.addEventListener('dontstop:languagechange',()=>{updateHud();updateDailyHud();});
  window.DontStop3DGame={pause:pauseRun,getState:()=>({running,mode,score,elapsed,dodged,coins:runCoins,players:remotePlayers})};
})();