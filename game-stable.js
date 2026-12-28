(() => {
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('scene'),overlay=$('overlay'),overlayText=$('overlayText');
const startBtn=$('startBtn'),resumeBtn=$('resumeBtn'),leftBtn=$('leftBtn'),rightBtn=$('rightBtn'),jumpBtn=$('jumpBtn');
const scoreEl=$('score'),bestEl=$('best'),coinsEl=$('coins'),levelEl=$('level'),savePill=$('savePill'),pauseBtn=$('pauseBtn');
const guidance=$('laneGuidance'),guidanceText=$('guidanceText'),feedback=$('gameFeedback');
if(![canvas,overlay,overlayText,startBtn,resumeBtn,leftBtn,rightBtn,jumpBtn,scoreEl,bestEl,coinsEl,levelEl,savePill].every(Boolean)){console.error("DON'T STOP: required game elements are missing.");return;}
const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
const trailFx=window.DontStopTrailEffects?.create?.();
let dailyHudTimer=0;
if(!ctx){overlayText.textContent='Grafik konnte nicht initialisiert werden.';return;}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const readSave=()=>{try{return window.DontStopSave?.read?.()||{};}catch{return {};}};
const writeSave=patch=>{try{return Boolean(window.DontStopSave?.set?.(patch));}catch{return false;}};
const fmt=n=>window.DontStopI18n?.formatNumber(n) ?? Math.max(0,Math.floor(Number(n)||0)).toLocaleString('en-US');
const LEVEL_NAMES=['NORMAL','SCHNELL','HART','EXTREM','CHAOS','TURBO','NERVEN','RISKANT','BRUTAL','MASTER','APEX','INSANE','NIGHTMARE','OVERLOAD','MERCILESS','GODLIKE','APOCALYPSE','IMPOSSIBLE','LEGEND','ULTIMATE'];
const WORLD_IMAGES={city:'./assets/world-city.svg',night:'./assets/world-night.svg',desert:'./assets/world-desert.svg',snow:'./assets/world-snow.svg',cyber:'./assets/world-cyber.svg',volcano:'./assets/world-volcano.svg'};
const AVATARS={starter:'./assets/avatar-starter.svg',speedster:'./assets/avatar-speed.svg',collector:'./assets/avatar-starter.svg',ninja:'./assets/avatar-elite.svg',robot:'./assets/avatar-armor.svg',void:'./assets/avatar-elite.svg'};
const OBSTACLES=['./assets/obstacle-car.svg','./assets/obstacle-barrier.svg','./assets/obstacle-construction.svg'];
const LANES=['LINKS','MITTE','RECHTS'],LANE_OFFSETS=[-0.34,0,0.34],COLLISION_Z=0.982,WARNING_Z=0.50;
const imageCache=new Map();
function image(src){if(!imageCache.has(src)){const img=new Image();img.decoding='async';img.src=src;imageCache.set(src,img);}return imageCache.get(src);}
let state=readSave(),width=1,height=1,dpr=1,running=false,raf=0,lastFrame=0;
let runLevel=clamp(Number(state.selectedLevel||1),1,20),mode=new URLSearchParams(location.search).get('mode')||'normal';
let lane=clamp(Math.round(Number(state.progress?.lane??1)),0,2);
let elapsed=0,score=0,runCoins=0,collectedCoins=0,dodged=0,combo=0,bestCombo=0,spawnTimer=1.35,saveTimer=0,mysterySignalSent=false;
let jumpStarted=0,jumpDuration=650,shieldCharges=0,invulnerableUntil=0,flashUntil=0,shakeUntil=0,feedbackUntil=0;
let objects=[],guidanceSignature='';
function upgrades(){return mode==='hardcore'?{}:(state.upgrades||{});}
function levelConfig(){return {speed:0.155+runLevel*0.0058,spawn:Math.max(0.86,1.56-runLevel*0.032)};}
function resize(){
 const rect=canvas.getBoundingClientRect();dpr=clamp(window.devicePixelRatio||1,1,2.5);
 width=Math.max(1,Math.floor(rect.width||window.innerWidth));height=Math.max(1,Math.floor(rect.height||window.innerHeight));
 const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;if('imageSmoothingQuality'in ctx)ctx.imageSmoothingQuality='high';
}
function selectedCharacter(){return state.progression?.character||'starter';}
function setHud(){
 state=readSave();scoreEl.textContent=fmt(score);bestEl.textContent=fmt(state.bestScore||0);coinsEl.textContent=fmt(Number(state.coins||0)+runCoins);
 const label=mode==='daily'?'DAILY':mode==='hardcore'?'HARDCORE':LEVEL_NAMES[runLevel-1];levelEl.textContent=runLevel+' • '+label;
}
function setFeedback(message,duration=1100){feedbackUntil=performance.now()+duration;if(feedback){feedback.textContent=message;feedback.classList.add('visible');}}
function hideFeedback(now){if(feedback&&now>=feedbackUntil)feedback.classList.remove('visible');}
function saveActiveRun(){
 const activeRun={score:Math.floor(score),elapsed,runCoins,collectedCoins,dodged,lane,selectedLevel:runLevel,mode,combo,bestCombo};
 const ok=writeSave({selectedLevel:runLevel,progress:{...(state.progress||{}),lane,activeRun}});
 state=readSave();savePill.textContent=ok?'GESPEICHERT':'SAVE FEHLER';return ok;
}
function resetRun(){
 elapsed=0;score=0;runCoins=0;collectedCoins=0;dodged=0;combo=0;bestCombo=0;spawnTimer=1.35;saveTimer=0;
 jumpStarted=0;invulnerableUntil=0;flashUntil=0;shakeUntil=0;feedbackUntil=0;
 shieldCharges=Math.max(0,Number(upgrades().shield||0));objects=[];trailFx?.reset();dailyHudTimer=0;
}
async function startRun(resume=false){
 if(running)return;
 try{
  await window.DontStopGlobal?.refresh?.(true);
  if(window.DontStopGlobal?.hasSession?.())await window.DontStopGlobal.loadPlayer();
 }catch(error){console.warn('Global game sync unavailable:',error);}
 mysterySignalSent=false;
 state=readSave();mode=new URLSearchParams(location.search).get('mode')||'normal';const active=state.progress?.activeRun;
 if(resume&&active&&(active.mode==='normal'||active.mode==='daily')){
  mode=active.mode;
  history.replaceState(null,'',mode==='daily'?location.pathname+'?mode=daily':location.pathname);
  runLevel=clamp(Number(active.selectedLevel||state.selectedLevel||1),1,20);lane=clamp(Math.round(Number(active.lane??1)),0,2);resetRun();
  elapsed=Math.max(0,Number(active.elapsed||0));score=Math.max(0,Number(active.score||0));runCoins=Math.max(0,Number(active.runCoins||0));collectedCoins=Math.max(0,Number(active.collectedCoins||0));dodged=Math.max(0,Number(active.dodged||0));combo=Math.max(0,Number(active.combo||0));bestCombo=Math.max(combo,Number(active.bestCombo||0));
 }else{
  const challenge=mode==='daily'?window.DontStopDailyChallenge?.summary(state):null;
  runLevel=challenge?clamp(Number(challenge.level||5),1,20):clamp(Number(state.selectedLevel||1),1,20);lane=1;resetRun();
  const stats=state.statistics||{};
  writeSave({selectedLevel:mode==='normal'?runLevel:Number(state.selectedLevel||1),statistics:{...stats,totalRuns:Number(stats.totalRuns||0)+1},
   progress:{...(state.progress||{}),lane,activeRun:{score:0,elapsed:0,runCoins:0,collectedCoins:0,dodged:0,lane,selectedLevel:runLevel,mode,combo:0,bestCombo:0}}});
  state=readSave();
 }
 running=true;overlay.classList.add('hidden');startBtn.hidden=false;startBtn.textContent='PLAY';resumeBtn.hidden=true;
 lastFrame=performance.now();savePill.textContent='GESPEICHERT';setHud();
 window.DontStopDailyChallenge?.renderHud({elapsed,score,coins:runCoins,collectedCoins,dodged,combo:bestCombo});
 cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
function pauseRun(){
 if(!running)return;running=false;cancelAnimationFrame(raf);saveActiveRun();overlay.classList.remove('hidden');
 startBtn.hidden=true;resumeBtn.hidden=false;overlayText.textContent='Run gespeichert. Drücke RUN FORTSETZEN.';draw(performance.now());
}
function finishRun(reason){
 if(!running)return;running=false;cancelAnimationFrame(raf);
 const previousBest=Number(state.bestScore||0),finalScore=Math.floor(score),stats=state.statistics||{},season=state.season||{};
 const patch={
  bestScore:Math.max(previousBest,finalScore),bestTime:Math.max(Number(state.bestTime||0),elapsed),
  bestCombo:Math.max(Number(state.bestCombo||0),bestCombo),coins:Number(state.coins||0)+runCoins,
  statistics:{...stats,totalTime:Number(stats.totalTime||0)+elapsed,totalDodges:Number(stats.totalDodges||0)+dodged},
  season:{...season,xp:Number(season.xp||0)+Math.max(0,Math.floor(finalScore/20))},
  progress:{...(state.progress||{}),lane,activeRun:null}
 };
 let dailyChallengeReward=0;
 if(mode==='hardcore')patch.hardcoreBest=Math.max(Number(state.hardcoreBest||0),finalScore);
 if(mode==='daily'){
  patch.dailyChallengeBest=Math.max(Number(state.dailyChallengeBest||0),finalScore);
  const award=window.DontStopDailyChallenge?.rewardPatch(state,{elapsed,score:finalScore,coins:runCoins,collectedCoins,dodged,combo:bestCombo});
  if(award){
   dailyChallengeReward=Number(award.reward||0);
   patch.coins=Number(patch.coins||0)+dailyChallengeReward;
   patch.dailyChallengeRewardDate=award.dailyChallengeRewardDate;
   patch.dailyChallengeCompleted=award.dailyChallengeCompleted;
  }
 }
 const cloudAccount=Boolean(window.DontStopGlobal?.hasSession?.());
 writeSave(patch);state=readSave();setHud();savePill.textContent='GESPEICHERT';
 if(cloudAccount){
  const bonusKey=patch.dailyChallengeRewardDate?'daily:'+String(patch.dailyChallengeRewardDate):null;
  window.DontStopGlobal.awardRun(runCoins,elapsed,dailyChallengeReward,bonusKey).then(reward=>{
   if(reward){state=readSave();setHud();savePill.textContent='CLOUD-SAVE';}
  }).catch(error=>console.warn('Cloud run reward failed:',error));
 }
 window.DontStopDailyChallenge?.renderHud({elapsed,score:finalScore,coins:runCoins,dodged,combo:bestCombo});
 overlay.classList.remove('hidden');startBtn.hidden=false;startBtn.textContent='NOCHMAL';resumeBtn.hidden=true;
 const modeLabel=mode==='daily'?'DAILY CHALLENGE':mode==='hardcore'?'HARDCORE':'NORMAL';
 overlayText.innerHTML='<strong>'+reason+'</strong><br><br>'+modeLabel+' · Level '+runLevel+' • '+LEVEL_NAMES[runLevel-1]+
  '<br>Score: <strong>'+fmt(finalScore)+'</strong><br>Ausgewichen: <strong>'+fmt(dodged)+'</strong>'+
  '<br>Coins gesammelt: <strong>+'+fmt(runCoins)+'</strong>'+
  '<br>Schilde genutzt: <strong>'+Math.max(0,Number(state.upgrades?.shield||0)-shieldCharges)+'</strong>'+
  (finalScore>previousBest?'<br><strong>🏆 NEUER REKORD!</strong>':'')+
  (dailyChallengeReward>0?'<br><strong>'+((window.DontStopI18n?.translate?.('TAGESAUFTRAG ERFÜLLT'))||'TAGESAUFTRAG ERFÜLLT')+'</strong><br>+'+fmt(dailyChallengeReward)+' '+((window.DontStopI18n?.translate?.('Coins gesichert'))||'Coins gesichert'):'');
 if(mode!=='normal'){history.replaceState(null,'',location.pathname);mode='normal';}
 window.DontStopDailyChallenge?.renderHud(null);
 draw(performance.now());
}
function move(delta){
 if(!running)return;const next=clamp(lane+delta,0,2);if(next===lane)return;lane=next;
 writeSave({progress:{...(state.progress||{}),lane}});state=readSave();
}
function jump(){
 if(!running)return;const now=performance.now();if(now<jumpStarted+jumpDuration-110)return;
 jumpDuration=620+Number(upgrades().jump||0)*38;jumpStarted=now;
}
function jumpLift(now){
 if(!jumpStarted)return 0;const p=(now-jumpStarted)/jumpDuration;if(p<0||p>1)return 0;
 return Math.sin(p*Math.PI)*(0.95+Number(upgrades().jump||0)*0.035);
}
function spawnPattern(){
 const safeLane=Math.floor(Math.random()*3),level=runLevel,makeDouble=level>=4&&Math.random()<Math.min(0.24,0.035+level*0.009);
 const firstHazard=(safeLane+1+Math.floor(Math.random()*2))%3,firstImg=OBSTACLES[Math.floor(Math.random()*OBSTACLES.length)];
 objects.push({kind:'obstacle',lane:firstHazard,z:0.015,img:firstImg,resolved:false,spin:Math.random()*6});
 if(makeDouble){const secondHazard=3-safeLane-firstHazard;objects.push({kind:'obstacle',lane:secondHazard,z:-0.12,img:OBSTACLES[Math.floor(Math.random()*OBSTACLES.length)],resolved:false,spin:Math.random()*6});}
 if(Math.random()<0.82)objects.push({kind:'coin',lane:safeLane,z:0.06,spin:Math.random()*6,resolved:false});
}
function project(z){const p=clamp(z,0,1.15),eased=p*p;return {y:height*(0.345+0.565*eased),scale:0.30+eased*0.78,spread:width*(0.065+0.47*eased)};}
function drawBackground(){
 const bg=image(WORLD_IMAGES[state.progression?.world||'city']||WORLD_IMAGES.city),gradient=ctx.createLinearGradient(0,0,0,height);
 gradient.addColorStop(0,'#07152e');gradient.addColorStop(0.45,'#102d4b');gradient.addColorStop(1,'#050711');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
 if(bg.complete&&bg.naturalWidth){ctx.globalAlpha=0.60;ctx.drawImage(bg,0,0,width,height);ctx.globalAlpha=1;}
}
function drawRoad(){
 const horizon=height*0.345,road=ctx.createLinearGradient(0,horizon,0,height);
 road.addColorStop(0,'#273044');road.addColorStop(0.55,'#161d2e');road.addColorStop(1,'#090d17');
 ctx.fillStyle=road;ctx.beginPath();ctx.moveTo(width*0.465,horizon);ctx.lineTo(width*0.535,horizon);ctx.lineTo(width*0.985,height);ctx.lineTo(width*0.015,height);ctx.closePath();ctx.fill();
 for(let i=0;i<=8;i++){const z=i/8,p=project(z),half=width*(0.035+0.49*z*z);ctx.strokeStyle=i===8?'rgba(255,255,255,.16)':'rgba(255,255,255,.075)';ctx.lineWidth=i===8?1.5:1;ctx.beginPath();ctx.moveTo(width/2-half,p.y);ctx.lineTo(width/2+half,p.y);ctx.stroke();}
 [-1,1].forEach(side=>{ctx.strokeStyle='rgba(255,210,90,.72)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(width/2+side*width*0.49,height);ctx.lineTo(width/2+side*width*0.035,horizon);ctx.stroke();});
 [-0.17,0.17].forEach(offset=>{ctx.strokeStyle='rgba(255,255,255,.21)';ctx.lineWidth=2;ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(width/2+offset*width*0.49,height);ctx.lineTo(width/2+offset*width*0.035,horizon);ctx.stroke();ctx.setLineDash([]);});
 const danger=project(0.88);ctx.strokeStyle='rgba(255,205,85,.48)';ctx.lineWidth=2;ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(width*0.12,danger.y);ctx.lineTo(width*0.88,danger.y);ctx.stroke();ctx.setLineDash([]);
}
function drawCoin(obj,p,x){
 const radius=clamp(8+obj.z*11,8,19),bob=Math.sin(obj.spin)*2.5;
 ctx.save();ctx.shadowColor='rgba(255,215,70,.85)';ctx.shadowBlur=12;ctx.fillStyle='#ffcb35';ctx.beginPath();ctx.ellipse(x,p.y-radius-bob,radius*0.82,radius,0,0,Math.PI*2);ctx.fill();
 ctx.shadowBlur=0;ctx.strokeStyle='#fff2a1';ctx.lineWidth=Math.max(2,radius*0.18);ctx.stroke();
 ctx.fillStyle='#fff8c7';ctx.font='900 '+Math.max(10,radius*1.15)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('★',x,p.y-radius-bob);ctx.restore();
}
function drawObstacle(obj,p,x){
 const img=image(obj.img),scale=0.34+clamp(obj.z,0,1)*0.72,w=Math.min(width*0.185,108)*scale;
 const aspect=img.naturalWidth&&img.naturalHeight?img.naturalHeight/img.naturalWidth:0.52,h=w*aspect;
 if(img.complete&&img.naturalWidth)ctx.drawImage(img,x-w/2,p.y-h,w,h);else{ctx.fillStyle='#ed4058';ctx.fillRect(x-w/2,p.y-h,w,h);}
 if(obj.z>=WARNING_Z){ctx.save();ctx.fillStyle='rgba(255,65,84,.95)';ctx.font='900 '+clamp(10+obj.z*6,10,16)+'px system-ui';ctx.textAlign='center';ctx.fillText('!',x,p.y-h-9);ctx.restore();}
}
function drawPlayer(now){
 const p=project(1),x=width/2+LANE_OFFSETS[lane]*p.spread,avatar=image(AVATARS[selectedCharacter()]||AVATARS.starter);
 const playerHeight=clamp(height*0.135,82,126),playerWidth=playerHeight*(360/620),lift=jumpLift(now)*Math.min(105,height*0.14);
 const baseY=height*0.91-lift,invulnerable=now<invulnerableUntil;
 ctx.save();ctx.fillStyle='rgba(0,0,0,.34)';ctx.beginPath();ctx.ellipse(x,height*0.915,playerWidth*0.58,8,0,0,Math.PI*2);ctx.fill();
 if(invulnerable){ctx.strokeStyle='rgba(55,225,255,.92)';ctx.lineWidth=4;ctx.shadowColor='rgba(55,225,255,.85)';ctx.shadowBlur=17;ctx.beginPath();ctx.ellipse(x,baseY-playerHeight*0.48,playerWidth*0.76,playerHeight*0.58,0,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;}
 if(avatar.complete&&avatar.naturalWidth)ctx.drawImage(avatar,x-playerWidth/2,baseY-playerHeight,playerWidth,playerHeight);
 else{ctx.fillStyle='#28d9b0';ctx.fillRect(x-16,baseY-55,32,45);ctx.beginPath();ctx.arc(x,baseY-68,14,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function drawObjects(now){for(const obj of objects){if(obj.z< -0.10)continue;const p=project(obj.z),x=width/2+LANE_OFFSETS[obj.lane]*p.spread;if(obj.kind==='coin')drawCoin(obj,p,x);else drawObstacle(obj,p,x);}}
function drawCombo(){
 if(combo<3)return;const mult=combo>=50?10:combo>=30?5:combo>=15?3:2;
 ctx.save();ctx.textAlign='center';ctx.font='900 19px system-ui';ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.8)';ctx.shadowBlur=8;const comboLabel=window.DontStopI18n?.translate?.('COMBO')||'COMBO';ctx.fillText(comboLabel+' x'+mult+' • '+combo,width/2,height*0.29);ctx.restore();
}
function draw(now=performance.now()){
 resize();let sx=0,sy=0;
 if(now<shakeUntil){const amount=5*((shakeUntil-now)/420);sx=(Math.random()-0.5)*amount*2;sy=(Math.random()-0.5)*amount*2;}
 ctx.save();ctx.translate(sx,sy);drawBackground();drawRoad();drawObjects(now);trailFx?.draw(ctx);drawPlayer(now);drawCombo();
 if(now<flashUntil){ctx.fillStyle='rgba(255,45,65,'+(0.22*((flashUntil-now)/500))+')';ctx.fillRect(0,0,width,height);}
 ctx.restore();hideFeedback(now);updateGuidance();
}
function addRunCoins(amount=1){
 const upgradeMultiplier=clamp(1+Number(upgrades().multiplier||0)*0.25+Number(state.progression?.prestige||0)*0.05,1,4);
 const globalMultiplier=window.DontStopGlobal?.hasSession?.()?1:(window.DontStopGlobal?.getCoinMultiplier?.()||1);
 runCoins+=Math.max(1,Math.round(amount*upgradeMultiplier*globalMultiplier));
}
function hitObstacle(obj,now){
 if(now<invulnerableUntil){obj.resolved=true;return;}
 flashUntil=now+500;shakeUntil=now+420;
 if(shieldCharges>0){shieldCharges--;invulnerableUntil=now+1050;obj.resolved=true;setFeedback('SCHILD AKTIV · '+shieldCharges+' ÜBRIG',1200);return;}
 setFeedback('GETROFFEN!',800);finishRun('💥 DU WURDEST GETROFFEN');
}
function updateGuidance(){
 if(!guidance||!guidanceText)return;
 const closest=[0,1,2].map(index=>objects.filter(o=>o.kind==='obstacle'&&!o.resolved&&o.lane===index&&o.z>=WARNING_Z&&o.z<COLLISION_Z).sort((a,b)=>b.z-a.z)[0]||null);
 const danger=closest.map(Boolean),signature=danger.map(Boolean).join('')+':'+lane;
 if(signature!==guidanceSignature){
  guidanceSignature=signature;guidance.innerHTML='';
  LANES.forEach((name,index)=>{const chip=document.createElement('span');chip.className='lane-chip'+(index===lane?' current':'')+(danger[index]?' danger':' safe');chip.textContent=name+(danger[index]?' · GEFAHR':' · FREI');guidance.appendChild(chip);});
 }else{
  [...guidance.children].forEach((chip,index)=>{chip.classList.toggle('current',index===lane);chip.classList.toggle('danger',danger[index]);chip.classList.toggle('safe',!danger[index]);chip.textContent=LANES[index]+(danger[index]?' · GEFAHR':' · FREI');});
 }
 const current=closest[lane];
 if(current){
  const seconds=Math.max(0,(COLLISION_Z-current.z)/Math.max(0.01,levelConfig().speed)),safeLane=[0,1,2].find(index=>index!==lane&&!danger[index]);
  guidanceText.textContent=safeLane===undefined?'ACHTUNG · '+seconds.toFixed(1)+' s BIS ZUM HINDERNIS':'ACHTUNG · '+seconds.toFixed(1)+' s · WECHSLE NACH '+LANES[safeLane];
  guidance.classList.add('warning');
 }else{guidanceText.textContent='SPURÜBERSICHT · GELB = COIN · ROT = HINDERNIS';guidance.classList.remove('warning');}
}
function updateObjects(dt,now){
 const cfg=levelConfig();spawnTimer-=dt;if(spawnTimer<=0){spawnPattern();spawnTimer=cfg.spawn;}
 const slowmo=Number(upgrades().slowmo||0),near=objects.some(o=>o.kind==='obstacle'&&!o.resolved&&o.lane===lane&&o.z>WARNING_Z&&o.z<COLLISION_Z);
 const timeScale=near&&slowmo>0?Math.max(0.68,1-slowmo*0.055):1,speed=cfg.speed*timeScale,lift=jumpLift(now);
 for(let i=objects.length-1;i>=0;i--){
  const obj=objects[i];obj.z+=dt*speed;
  if(obj.kind==='coin'){
   const magnet=Number(upgrades().magnet||0),laneRange=magnet>0?1:0;
   if(!obj.resolved&&Math.abs(obj.lane-lane)<=laneRange&&obj.z>=(magnet>0?0.70:0.86)&&obj.z<=1.02){
    obj.resolved=true;collectedCoins++;addRunCoins(magnet>0?2:1);setFeedback(magnet>0?'COIN-MAGNET · COIN GESAMMELT':'+ COIN',550);
   }
  }else if(!obj.resolved&&obj.z>=COLLISION_Z){
   if(obj.lane===lane&&lift<0.43){hitObstacle(obj,now);if(!running)return false;}
   else{obj.resolved=true;dodged++;combo++;bestCombo=Math.max(bestCombo,combo);addRunCoins(1);if(combo%5===0)setFeedback('PERFEKT AUSGEWICHEN · COMBO '+combo,850);}
  }
  obj.spin=Number(obj.spin||0)+dt*5;
 }
 objects=objects.filter(o=>o.z<1.18&&!(o.resolved&&o.z>1.04));return true;
}
function loop(now){
 if(!running)return;const dt=Math.min(0.04,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 elapsed+=dt;score+=dt*(80+runLevel*12+elapsed*1.2);
 if(!mysterySignalSent&&elapsed>=7.07){mysterySignalSent=true;window.dispatchEvent(new CustomEvent('dontstop:mysterysignal'));if(!running)return;}
 if(!updateObjects(dt,now))return;
 if(trailFx){
  const p=project(1),x=width/2+LANE_OFFSETS[lane]*p.spread;
  const playerHeight=clamp(height*0.135,82,126),lift=jumpLift(now)*Math.min(105,height*0.14);
  trailFx.emit(x,height*0.91-lift-5,state.progression?.trail||'none',dt);trailFx.update(dt);
 }
 setHud();dailyHudTimer+=dt;
 if(dailyHudTimer>=0.12){window.DontStopDailyChallenge?.renderHud({elapsed,score,coins:runCoins,collectedCoins,dodged,combo:bestCombo});dailyHudTimer=0;}
 saveTimer+=dt;if(saveTimer>=0.85){saveActiveRun();saveTimer=0;}
 draw(now);raf=requestAnimationFrame(loop);
}
function detectResume(){
 const active=state.progress?.activeRun;
 if(active&&Number(active.elapsed)>0){resumeBtn.hidden=false;overlayText.textContent='Gespeicherter Run: Level '+(active.selectedLevel||1)+' · '+Number(active.elapsed).toFixed(1)+' Sekunden · '+fmt(active.runCoins||0)+' Coins.';}
}
startBtn.addEventListener('click',()=>startRun(false));resumeBtn.addEventListener('click',()=>startRun(true));
pauseBtn?.addEventListener('click',pauseRun);
leftBtn.addEventListener('click',()=>move(-1));rightBtn.addEventListener('click',()=>move(1));jumpBtn.addEventListener('click',jump);
window.addEventListener('keydown',event=>{
 const key=event.key.toLowerCase();
 if(event.key==='ArrowLeft'||key==='a'){event.preventDefault();move(-1);}
 else if(event.key==='ArrowRight'||key==='d'){event.preventDefault();move(1);}
 else if(event.key==='ArrowUp'||key==='w'||event.code==='Space'){event.preventDefault();jump();}
 else if(event.key==='Escape'&&running){event.preventDefault();pauseRun();}
});
let touchStartX=0,touchStartY=0;
canvas.addEventListener('touchstart',event=>{const touch=event.changedTouches[0];if(!touch)return;touchStartX=touch.clientX;touchStartY=touch.clientY;},{passive:true});
canvas.addEventListener('touchend',event=>{
 const touch=event.changedTouches[0];if(!touch)return;const dx=touch.clientX-touchStartX,dy=touch.clientY-touchStartY;
 if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy<0)jump();
},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&running)saveActiveRun();});
window.addEventListener('resize',()=>{resize();draw(performance.now());},{passive:true});
window.addEventListener('orientationchange',()=>setTimeout(()=>{resize();draw(performance.now());},100),{passive:true});
state=readSave();lane=clamp(Math.round(Number(state.progress?.lane??1)),0,2);setHud();detectResume();window.DontStopDailyChallenge?.renderHud();resize();draw(performance.now());
})();
