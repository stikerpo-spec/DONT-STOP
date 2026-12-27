(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fmt = value => Math.max(0, Math.floor(Number(value) || 0)).toLocaleString('de-DE');
  const save = () => window.DontStopSave.read();
  const write = patch => {
    if (!window.DontStopSave.set(patch)) {
      toast('Speichern fehlgeschlagen. Prüfe den freien Speicherplatz deines Geräts.');
      return false;
    }
    return true;
  };
  const LEVEL_COSTS = [0,15,40,90,180,350,650,1100,1800,3000,5000,8000,12500,20000,32000,50000,80000,125000,200000,325000];
  const LEVEL_NAMES = ['NORMAL','SCHNELL','HART','EXTREM','CHAOS','TURBO','NERVEN','RISKANT','BRUTAL','MASTER','APEX','INSANE','NIGHTMARE','OVERLOAD','MERCILESS','GODLIKE','APOCALYPSE','IMPOSSIBLE','LEGEND','ULTIMATE'];
  const CHARACTERS = [
    {id:'starter',name:'STARTER',cost:0,emoji:'🏃',image:'./assets/avatar-starter.svg',desc:'Der klassische Runner.'},
    {id:'speedster',name:'SPEEDSTER',cost:15000,emoji:'⚡',image:'./assets/avatar-speed.svg',desc:'Ein schneller Look für deine Runs.'},
    {id:'collector',name:'COLLECTOR',cost:50000,emoji:'🪙',image:'./assets/avatar-starter.svg',desc:'Der Coin-Sammler.'},
    {id:'ninja',name:'NINJA',cost:150000,emoji:'🥷',image:'./assets/avatar-elite.svg',desc:'Leise und schnell unterwegs.'},
    {id:'robot',name:'ROBOT',cost:500000,emoji:'🤖',image:'./assets/avatar-armor.svg',desc:'Ein Runner aus der Zukunft.'},
    {id:'void',name:'VOID RUNNER',cost:2500000,emoji:'🌀',image:'./assets/avatar-elite.svg',desc:'Ein seltener Endgame-Runner.'}
  ];
  const WORLDS = [
    {id:'city',name:'CITY',level:1,image:'./assets/world-city.svg',desc:'Die klassische Startwelt.'},
    {id:'night',name:'NIGHT CITY',level:5,image:'./assets/world-night.svg',desc:'Neon und Nachtverkehr.'},
    {id:'desert',name:'DESERT',level:9,image:'./assets/world-desert.svg',desc:'Sandige Straßen und warme Farben.'},
    {id:'snow',name:'SNOW',level:13,image:'./assets/world-snow.svg',desc:'Schnee, Kälte und klare Sicht.'},
    {id:'cyber',name:'CYBER',level:17,image:'./assets/world-cyber.svg',desc:'Eine futuristische Stadt.'},
    {id:'volcano',name:'VOLCANO',level:20,image:'./assets/world-volcano.svg',desc:'Die letzte freischaltbare Welt.'}
  ];
  const TRAILS = [
    {id:'fire',name:'FIRE',emoji:'🔥',cost:5000},{id:'lightning',name:'LIGHTNING',emoji:'⚡',cost:15000},
    {id:'plasma',name:'PLASMA',emoji:'💜',cost:50000},{id:'rainbow',name:'RAINBOW',emoji:'🌈',cost:150000},
    {id:'galaxy',name:'GALAXY',emoji:'🌌',cost:500000},{id:'void',name:'VOID',emoji:'🌀',cost:2500000}
  ];
  const UPGRADES = [
    {id:'multiplier',name:'COIN-MULTIPLIKATOR',emoji:'💰',desc:'Mehr Coins für eingesammelte Münzen und erfolgreiche Ausweichmanöver.',base:250,factor:2.15,max:10,effect:'Bis zu 4× Coin-Belohnung.'},
    {id:'magnet',name:'COIN-MAGNET',emoji:'🧲',desc:'Sammelt Coins auch aus einer benachbarten Spur ein.',base:400,factor:2.05,max:8,effect:'Sammelt Coins aus Nachbarspuren.'},
    {id:'shield',name:'SCHILD',emoji:'🛡️',desc:'Fängt einen Treffer pro Schild-Level und Run ab.',base:750,factor:2.3,max:5,effect:'Ein zusätzlicher Treffer-Puffer pro Level.'},
    {id:'slowmo',name:'SLOW-MOTION',emoji:'⏱️',desc:'Bremst das Spiel kurz, wenn ein Hindernis in deiner Spur nahekommt.',base:1000,factor:2.25,max:5,effect:'Mehr Zeit bei nahenden Hindernissen.'},
    {id:'jump',name:'JUMP-BOOST',emoji:'🦘',desc:'Verlängert deinen Sprung und hilft beim Überwinden von Hindernissen.',base:600,factor:2.1,max:8,effect:'Längeres Sprungfenster.'}
  ];
  const MISSIONS = [
    {id:'dodges100',name:'100 AUSWEICHMANÖVER',desc:'Weiche insgesamt 100 Hindernissen aus.',target:100,reward:500,value:s=>Number(s.statistics?.totalDodges||0)},
    {id:'dodges500',name:'500 AUSWEICHMANÖVER',desc:'Weiche insgesamt 500 Hindernissen aus.',target:500,reward:2500,value:s=>Number(s.statistics?.totalDodges||0)},
    {id:'coins5000',name:'COIN-HUNTER',desc:'Sammle 5.000 Coins.',target:5000,reward:1000,value:s=>Number(s.coins||0)},
    {id:'time120',name:'ZWEI MINUTEN',desc:'Spiele insgesamt 120 Sekunden.',target:120,reward:1200,value:s=>Number(s.statistics?.totalTime||0)},
    {id:'score10000',name:'HIGH SCORE',desc:'Erreiche 10.000 Punkte in einem Run.',target:10000,reward:2000,value:s=>Number(s.bestScore||0)},
    {id:'level10',name:'MASTER',desc:'Schalte Level 10 frei.',target:10,reward:3000,value:s=>highestLevel(s)},
    {id:'level20',name:'ULTIMATE',desc:'Schalte Level 20 frei.',target:20,reward:15000,value:s=>highestLevel(s)}
  ];
  const ACHIEVEMENTS = [
    {id:'first',name:'FIRST STEPS',desc:'Starte deinen ersten Run.',done:s=>Number(s.statistics?.totalRuns||0)>=1},
    {id:'rich',name:'RICH',desc:'Besitze 100.000 Coins.',done:s=>Number(s.coins||0)>=100000},
    {id:'millionaire',name:'MILLIONAIRE',desc:'Besitze 1.000.000 Coins.',done:s=>Number(s.coins||0)>=1000000},
    {id:'dodge100',name:'UNTOUCHABLE',desc:'Weiche 100 Hindernissen aus.',done:s=>Number(s.statistics?.totalDodges||0)>=100},
    {id:'score10k',name:'SPEED DEMON',desc:'Erreiche 10.000 Punkte.',done:s=>Number(s.bestScore||0)>=10000},
    {id:'prestige10',name:'PRESTIGE MASTER',desc:'Erreiche Prestige 10.',done:s=>Number(s.progression?.prestige||0)>=10},
    {id:'level20',name:'THE IMPOSSIBLE',desc:'Schalte Level 20 frei.',done:s=>highestLevel(s)>=20}
  ];
  let toastTimer = 0;
  function toast(message) {
    const el=$('garageToast');
    if(!el)return;
    el.textContent=message;el.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>el.classList.remove('visible'),2400);
  }
  function highestLevel(s=save()) {
    return Math.max(1,...(s.unlockedLevels||[1]).map(Number).filter(Number.isFinite));
  }
  function localDateKey() {
    const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+day;
  }
  function ensureState() {
    const s=save();
    const upgraded={multiplier:0,magnet:0,shield:0,slowmo:0,jump:0,...(s.upgrades||{})};
    const progression={world:'city',prestige:0,dailyStreak:0,dailyClaimedAt:'',highestLevel:highestLevel(s),character:'starter',trail:'none',...(s.progression||{})};
    const patch={
      upgrades:upgraded,progression,
      ownedCharacters:Array.from(new Set(['starter',...(s.ownedCharacters||[])])),
      ownedTrails:Array.from(new Set(['none',...(s.ownedTrails||[])])),
      missionClaimed:s.missionClaimed||{},season:{xp:0,...(s.season||{})},
      statistics:{totalRuns:0,totalTime:0,totalDodges:0,...(s.statistics||{})}
    };
    write(patch);
  }
  function upgradeCost(def,level){return Math.round(def.base*Math.pow(def.factor,level));}
  function dailyInfo(s=save()) {
    const date=localDateKey(),claimed=s.progression?.dailyClaimedAt===date,streak=Number(s.progression?.dailyStreak||0);
    return {date,claimed,streak,reward:Math.min(25000,100+streak*250)};
  }
  function missionValue(m,s) {return Math.min(m.target,Math.max(0,Number(m.value(s)||0)));}
  function renderLevels(s) {
    const max=highestLevel(s),selected=Number(s.selectedLevel||1);
    $('levels').innerHTML=LEVEL_NAMES.map((name,i)=>{
      const level=i+1,cost=LEVEL_COSTS[i],unlocked=(s.unlockedLevels||[1]).map(Number).includes(level),next=level===max+1;
      const buttonText=unlocked?(selected===level?'AUSGEWÄHLT':'AUSWÄHLEN'):next?'FREISCHALTEN':'GESPERRT';
      return '<article class="level-card '+(selected===level?'selected':'')+'">'+
        '<div class="card-topline"><span>LEVEL '+level+'</span><span class="level-state">'+(unlocked?'FREI':next?'ALS NÄCHSTES':'LOCKED')+'</span></div>'+
        '<h3>'+name+'</h3><p>'+(level===1?'Kostenloser Einstieg.':level<6?'Mehr Tempo, aber noch viel Platz zum Reagieren.':level<13?'Schnellere Runs und gelegentliche Doppel-Hindernisse.':'Für erfahrene Runner: präzise Spurwechsel sind wichtig.')+'</p>'+
        '<div class="price">'+(cost===0?'KOSTENLOS':fmt(cost)+' 🪙')+'</div>'+
        '<button class="action-button '+(unlocked?'primary':'')+'" data-action="level" data-id="'+level+'" '+(!unlocked&&!next?'disabled':'')+' '+(unlocked&&selected===level?'disabled':'')+'>'+buttonText+'</button></article>';
    }).join('');
  }
  function renderCharacters(s) {
    const owned=new Set(s.ownedCharacters||['starter']),active=s.progression?.character||'starter';
    $('characters').innerHTML=CHARACTERS.map(c=>{
      const has=owned.has(c.id),equipped=active===c.id;
      return '<article class="item-card '+(equipped?'selected':'')+'"><img class="avatar-preview" src="'+c.image+'" alt="'+c.name+'"><div class="item-info"><h3>'+c.emoji+' '+c.name+'</h3><p>'+c.desc+'</p><div class="price">'+(has?'Freigeschaltet':fmt(c.cost)+' 🪙')+'</div><button class="action-button '+(equipped?'primary':'')+'" data-action="character" data-id="'+c.id+'" '+(equipped?'disabled':'')+'>'+(equipped?'AUSGERÜSTET':has?'AUSRÜSTEN':'KAUFEN')+'</button></div></article>';
    }).join('');
  }
  function renderWorlds(s) {
    const current=s.progression?.world||'city',max=highestLevel(s);
    $('worlds').innerHTML=WORLDS.map(w=>{
      const unlocked=max>=w.level,active=current===w.id;
      return '<article class="world-card '+(active?'selected':'')+'"><img src="'+w.image+'" alt="'+w.name+'"><div class="world-info"><div class="card-topline"><h3>'+w.name+'</h3><span class="level-state">LEVEL '+w.level+'</span></div><p>'+w.desc+'</p><button class="action-button '+(active?'primary':'')+'" data-action="world" data-id="'+w.id+'" '+(!unlocked||active?'disabled':'')+'>'+(active?'AUSGEWÄHLT':unlocked?'WELT AUSWÄHLEN':'🔒 GESPERRT')+'</button></div></article>';
    }).join('');
  }
  function renderTrails(s) {
    const owned=new Set(s.ownedTrails||['none']),active=s.progression?.trail||'none';
    $('trails').innerHTML=TRAILS.map(t=>{
      const has=owned.has(t.id),equipped=active===t.id;
      return '<article class="shop-card '+(equipped?'selected':'')+'"><div class="shop-emoji">'+t.emoji+'</div><h3>'+t.name+'</h3><p class="price">'+(has?'Freigeschaltet':fmt(t.cost)+' 🪙')+'</p><button class="action-button '+(equipped?'primary':'')+'" data-action="trail" data-id="'+t.id+'" '+(equipped?'disabled':'')+'>'+(equipped?'AUSGERÜSTET':has?'AUSRÜSTEN':'KAUFEN')+'</button></article>';
    }).join('');
  }
  function renderUpgrades(s) {
    $('upgrades').innerHTML=UPGRADES.map(d=>{
      const level=Math.max(0,Number(s.upgrades?.[d.id]||0)),cost=upgradeCost(d,level),max=level>=d.max;
      const effect=d.id==='shield'?level+' Treffer-Puffer':d.id==='multiplier'?'x'+(1+level*.25+Number(s.progression?.prestige||0)*.05).toFixed(2)+' Coin-Faktor':level+'/'+d.max+' Level';
      return '<article class="upgrade-card"><div class="upgrade-heading"><span class="upgrade-emoji">'+d.emoji+'</span><div><h3>'+d.name+'</h3><p>'+d.desc+'</p></div></div>'+
        '<div class="upgrade-meta"><span>LEVEL '+level+'/'+d.max+'</span><strong>'+(max?'MAX':fmt(cost)+' 🪙')+'</strong></div>'+
        '<div class="progress-track"><span style="width:'+(level/d.max*100)+'%"></span></div>'+
        '<div class="upgrade-effect">'+(max?'MAXIMAL AUSGEBAUT':d.effect)+' · '+effect+'</div>'+
        '<button class="action-button primary" data-action="upgrade" data-id="'+d.id+'" '+(max?'disabled':'')+'>'+(max?'MAX LEVEL':'UPGRADE KAUFEN')+'</button></article>';
    }).join('');
  }
  function renderDaily(s) {
    const daily=dailyInfo(s),missions=$('missions');
    $('dailyMeta').innerHTML='<div class="daily-reward"><span class="shop-emoji">🎁</span><div><b>'+fmt(daily.reward)+' Coins</b><p>'+daily.streak+' Tage in Folge · Tagesbelohnung</p></div><button class="action-button primary" data-action="daily" '+(daily.claimed?'disabled':'')+'>'+(daily.claimed?'HEUTE ABGEHOLT':'REWARD ABHOLEN')+'</button></div>';
    missions.innerHTML=MISSIONS.map(m=>{
      const progress=missionValue(m,s),claimed=Boolean(s.missionClaimed?.[m.id]),done=progress>=m.target;
      return '<div class="mission-row"><div class="mission-copy"><b>'+m.name+'</b><p>'+m.desc+'</p><div class="progress-track"><span style="width:'+(progress/m.target*100)+'%"></span></div><small>'+fmt(progress)+' / '+fmt(m.target)+'</small></div><button class="action-button '+(done&&!claimed?'primary':'')+'" data-action="mission" data-id="'+m.id+'" '+(!done||claimed?'disabled':'')+'>'+(claimed?'ERLEDIGT':done?'BELOHNUNG HOLEN':'+'+fmt(m.reward)+' 🪙')+'</button></div>';
    }).join('');
    $('modes').innerHTML='<article class="mode-card"><span class="mode-icon">🎯</span><div><h3>DAILY CHALLENGE</h3><p>Eine tägliche Herausforderung mit einem festen Level. Dein Bestwert wird gespeichert.</p><small>Bester Score: '+fmt(s.dailyChallengeBest||0)+'</small></div><button class="action-button primary" data-action="mode" data-id="daily">STARTEN</button></article>'+
      '<article class="mode-card"><span class="mode-icon">🔥</span><div><h3>HARDCORE</h3><p>Keine Upgrades im Run. Hier zählt deine Reaktion.</p><small>Bester Score: '+fmt(s.hardcoreBest||0)+'</small></div><button class="action-button" data-action="mode" data-id="hardcore">STARTEN</button></article>';
  }
  function renderAchievements(s) {
    const earned=new Set(s.achievements||[]),eligible=ACHIEVEMENTS.filter(a=>a.done(s)).map(a=>a.id);
    const all=new Set([...earned,...eligible]);
    if(eligible.some(id=>!earned.has(id)))write({achievements:[...all]});
    $('achievements').innerHTML=ACHIEVEMENTS.map(a=>{
      const done=all.has(a.id);
      return '<article class="achievement-card '+(done?'done':'')+'"><span>'+(done?'🏆':'🔒')+'</span><div><b>'+a.name+'</b><p>'+a.desc+'</p></div></article>';
    }).join('');
  }
  function renderSeason(s) {
    const xp=Number(s.season?.xp||0),level=Math.min(25,Math.floor(xp/100)+1),progress=xp%100;
    $('season').innerHTML='<div class="season-summary"><span>SEASON LEVEL</span><strong>'+level+' / 25</strong><span>'+fmt(xp)+' XP</span></div><div class="progress-track season-track"><span style="width:'+progress+'%"></span></div><p>Spiele Runs, sammle XP und arbeite dich bis zum Season-Level 25 hoch.</p>';
  }
  function renderPrestige(s) {
    const p=Number(s.progression?.prestige||0),max=highestLevel(s),gems=Number(s.gems||0);
    $('prestige').innerHTML='<div class="prestige-box"><div><span class="eyebrow">LANGZEIT-FORTSCHRITT</span><h3>PRESTIGE '+(p+1)+'</h3><p>Ab Level 20 kannst du neu starten und dauerhafte Gems erhalten. Deine freigeschalteten Runner und Trails bleiben erhalten.</p><div class="prestige-stats"><span>Aktuelles Prestige <b>'+p+'</b></span><span>Gems <b>'+fmt(gems)+'</b></span></div></div><button class="action-button primary" data-action="prestige" '+(max<20?'disabled':'')+'>'+(max<20?'LEVEL 20 BENÖTIGT':'PRESTIGE STARTEN')+'</button></div>';
  }
  function render() {
    const s=save();
    $('coinBalance').textContent=fmt(s.coins||0);
    $('gemBalance').textContent=fmt(s.gems||0);
    $('levelBalance').textContent=highestLevel(s)+' / 20';
    $('prestigeBalance').textContent=Number(s.progression?.prestige||0);
    renderLevels(s);renderCharacters(s);renderWorlds(s);renderTrails(s);renderUpgrades(s);
    renderDaily(s);renderAchievements(s);renderSeason(s);renderPrestige(s);
  }

  function buyCharacter(id) {
    const def=CHARACTERS.find(c=>c.id===id);if(!def)return;
    const s=save(),owned=new Set(s.ownedCharacters||['starter']);
    if(!owned.has(id)){
      if(Number(s.coins||0)<def.cost){toast('Du brauchst '+fmt(def.cost)+' Coins.');return;}
      if(!write({coins:Number(s.coins||0)-def.cost,ownedCharacters:[...owned,id]}))return;
    }
    const now=save();write({progression:{...(now.progression||{}),character:id}});
    toast(def.name+' ausgerüstet.');render();
  }
  function buyTrail(id) {
    const def=TRAILS.find(t=>t.id===id);if(!def)return;
    const s=save(),owned=new Set(s.ownedTrails||['none']);
    if(!owned.has(id)){
      if(Number(s.coins||0)<def.cost){toast('Du brauchst '+fmt(def.cost)+' Coins.');return;}
      if(!write({coins:Number(s.coins||0)-def.cost,ownedTrails:[...owned,id]}))return;
    }
    const now=save();write({progression:{...(now.progression||{}),trail:id}});
    toast(def.name+' ausgerüstet.');render();
  }
  function buyUpgrade(id) {
    const def=UPGRADES.find(d=>d.id===id);if(!def)return;
    const s=save(),level=Number(s.upgrades?.[id]||0);
    if(level>=def.max){toast('Dieses Upgrade ist bereits auf MAX.');return;}
    const cost=upgradeCost(def,level);
    if(Number(s.coins||0)<cost){toast('Du brauchst '+fmt(cost)+' Coins.');return;}
    if(!write({coins:Number(s.coins||0)-cost,upgrades:{...(s.upgrades||{}),[id]:level+1}}))return;
    toast(def.name+' auf Level '+(level+1)+' verbessert.');render();
  }
  function selectLevel(id) {
    const level=Number(id),s=save(),unlocked=new Set((s.unlockedLevels||[1]).map(Number)),max=highestLevel(s);
    if(unlocked.has(level)){write({selectedLevel:level});toast('Level '+level+' ausgewählt.');render();return;}
    if(level!==max+1){toast('Schalte zuerst das vorherige Level frei.');return;}
    const cost=LEVEL_COSTS[level-1];
    if(Number(s.coins||0)<cost){toast('Du brauchst '+fmt(cost)+' Coins.');return;}
    const next=[...unlocked,level].sort((a,b)=>a-b);
    write({coins:Number(s.coins||0)-cost,unlockedLevels:next,selectedLevel:level,progression:{...(s.progression||{}),highestLevel:level}});
    toast('Level '+level+' freigeschaltet.');render();
  }
  function selectWorld(id) {
    const world=WORLDS.find(w=>w.id===id);if(!world)return;
    if(highestLevel(save())<world.level){toast('Diese Welt wird ab Level '+world.level+' freigeschaltet.');return;}
    const s=save();write({progression:{...(s.progression||{}),world:id}});toast(world.name+' ausgewählt.');render();
  }
  function claimDaily() {
    const s=save(),daily=dailyInfo(s);if(daily.claimed){toast('Deine Tagesbelohnung hast du bereits abgeholt.');return;}
    write({coins:Number(s.coins||0)+daily.reward,progression:{...(s.progression||{}),dailyClaimedAt:daily.date,dailyStreak:daily.streak+1}});
    toast('🎁 +'+fmt(daily.reward)+' Coins.');render();
  }
  function claimMission(id) {
    const m=MISSIONS.find(x=>x.id===id);if(!m)return;
    const s=save(),claimed={...(s.missionClaimed||{})};
    if(claimed[id]){toast('Mission bereits eingelöst.');return;}
    const progress=missionValue(m,s);if(progress<m.target){toast('Mission ist noch nicht abgeschlossen.');return;}
    claimed[id]=true;write({coins:Number(s.coins||0)+m.reward,missionClaimed:claimed});
    toast('Mission geschafft: +'+fmt(m.reward)+' Coins.');render();
  }
  function prestige() {
    const s=save();if(highestLevel(s)<20){toast('Schalte zuerst Level 20 frei.');return;}
    const next=Number(s.progression?.prestige||0)+1,reward=Math.min(100,next*2);
    if(!window.confirm('Prestige '+next+' starten? Coins, Level und Upgrades werden zurückgesetzt. Runner und Trails bleiben erhalten.'))return;
    write({coins:0,gems:Number(s.gems||0)+reward,unlockedLevels:[1],selectedLevel:1,
      upgrades:{multiplier:0,magnet:0,shield:0,slowmo:0,jump:0},
      progression:{...(s.progression||{}),prestige:next,highestLevel:1,world:'city',character:'starter',trail:'none'}});
    toast('PRESTIGE '+next+' erreicht · +'+reward+' Gems.');render();
  }
  function startMode(mode) {
    location.href='./game.html?mode='+encodeURIComponent(mode);
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||button.disabled)return;
    const action=button.dataset.action,id=button.dataset.id;
    if(action==='level')selectLevel(id);
    else if(action==='character')buyCharacter(id);
    else if(action==='trail')buyTrail(id);
    else if(action==='upgrade')buyUpgrade(id);
    else if(action==='world')selectWorld(id);
    else if(action==='daily')claimDaily();
    else if(action==='mission')claimMission(id);
    else if(action==='prestige')prestige();
    else if(action==='mode')startMode(id);
  });

  ensureState();
  render();
  window.addEventListener('dontstop:saved',()=>{try{render();}catch(error){console.error('Garage refresh failed:',error);}});
})();
