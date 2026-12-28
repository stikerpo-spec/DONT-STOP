(() => {
'use strict';
const chapters=[
{id:1,title:'THE FIRST ESCAPE',subtitle:'The city is waking up.',brief:'A delivery drone has lost control. Find your rhythm and stay on the road.',objective:'SURVIVE 35 SECONDS',metric:'elapsed',target:35,reward:1800,world:'CITY'},
{id:2,title:'NEON PURSUIT',subtitle:'The night shift begins.',brief:'Traffic is getting faster. Dodge a full wave without losing your focus.',objective:'DODGE 30 OBSTACLES',metric:'dodged',target:30,reward:2600,world:'NIGHT CITY'},
{id:3,title:'COIN CIRCUIT',subtitle:'Every coin counts.',brief:'The route is packed with collectibles. Take the safe lines and fill your wallet.',objective:'COLLECT 20 COINS',metric:'collectedCoins',target:20,reward:3400,world:'CYBER'},
{id:4,title:'DESERT RUN',subtitle:'Heat on the horizon.',brief:'The road disappears into the sand. Keep your combo going through the long stretch.',objective:'REACH A COMBO OF 18',metric:'combo',target:18,reward:4200,world:'DESERT'},
{id:5,title:'THE LAST LINE',subtitle:'One final run.',brief:'The city is yours to escape. Push through the final route and beat your best.',objective:'REACH 12,000 SCORE',metric:'score',target:12000,reward:7000,world:'VOLCANO'}
];
const $=id=>document.getElementById(id);
const fmt=n=>window.DontStopI18n?.formatNumber?.(n)??String(Math.max(0,Math.floor(Number(n)||0)));
function render(){
 const save=window.DontStopSave?.read?.()||{};
 const campaign=save.storyCampaign||{completed:[],current:1,claimed:[]};
 const completed=new Set(campaign.completed||[]);
 const unlocked=Math.max(1,Math.min(5,Number(campaign.current||1)));
 $('storyProgress').textContent=completed.size+' / '+chapters.length;
 $('storyCompleted').textContent=completed.size;
 $('storyCurrent').textContent=String(unlocked).padStart(2,'0');
 $('chapters').replaceChildren();
 for(const chapter of chapters){
  const done=completed.has(chapter.id),available=chapter.id<=unlocked;
  const card=document.createElement('article');card.className='chapter'+(!available?' locked':'')+(done?' completed':'');
  const top=document.createElement('div');top.className='chapter-top';
  const num=document.createElement('span');num.className='chapter-num';num.textContent='CHAPTER '+String(chapter.id).padStart(2,'0')+' · '+chapter.world;
  const status=document.createElement('span');status.className='status';status.textContent=done?'COMPLETED':available?'AVAILABLE':'LOCKED';
  top.append(num,status);
  const title=document.createElement('h2');title.textContent=chapter.title;
  const subtitle=document.createElement('div');subtitle.className='subtitle';subtitle.textContent=chapter.subtitle;
  const brief=document.createElement('p');brief.textContent=chapter.brief;
  const objective=document.createElement('div');objective.className='objective';objective.textContent='OBJECTIVE · '+chapter.objective;
  const bottom=document.createElement('div');bottom.className='chapter-bottom';
  const reward=document.createElement('span');reward.className='reward';reward.textContent='REWARD · '+fmt(chapter.reward)+' COINS';
  const button=document.createElement('button');button.className='action';button.type='button';button.disabled=!available;
  button.textContent=done?'PLAY AGAIN':available?'START CHAPTER':'LOCKED';
  button.addEventListener('click',()=>{if(!available)return;location.href='./game-3d.html?mode=story&chapter='+chapter.id;});
  bottom.append(reward,button);card.append(top,title,subtitle,brief,objective,bottom);$('chapters').append(card);
 }
}
window.addEventListener('dontstop:saved',render);
window.addEventListener('dontstop:languagechange',render);
render();
})();