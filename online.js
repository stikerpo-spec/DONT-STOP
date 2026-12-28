(() => {
'use strict';
const $=id=>document.getElementById(id);
const api=()=>window.DontStopGlobal;
const state={room:null,roomMembers:[],poll:0,scope:'all',busy:false};
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=value=>window.DontStopI18n?.formatNumber?.(value)??Math.max(0,Math.floor(Number(value)||0)).toLocaleString('en-US');
function message(text,warning=false){
 const el=$('roomMessage');if(!el)return;el.textContent=text;el.classList.toggle('warn',warning);
}
function signedIn(){return Boolean(api()?.hasSession?.());}
async function call(action,data={}){
 if(!signedIn())throw new Error('Sign in with your player account on the main menu first.');
 return api().socialRequest(action,data);
}
function empty(text){const el=document.createElement('div');el.className='empty';el.textContent=text;return el;}
function item(title,subtitle,actions=[]){
 const row=document.createElement('div');row.className='item';
 const main=document.createElement('div');main.className='item-main';
 const b=document.createElement('b');b.textContent=title;
 const small=document.createElement('small');small.textContent=subtitle||'';
 main.append(b,small);
 const buttons=document.createElement('div');buttons.className='item-actions';
 for(const action of actions){const btn=document.createElement('button');btn.className='button '+(action.secondary?'secondary':'');btn.type='button';btn.textContent=action.label;btn.disabled=Boolean(action.disabled);btn.addEventListener('click',action.onClick);buttons.append(btn);}
 row.append(main,buttons);return row;
}
async function loadFriends(){
 const result=await call('friend_requests');
 const list=$('friendList');list.replaceChildren();
 const accepted=(result.requests||[]).filter(r=>r.status==='accepted');
 const pending=(result.requests||[]).filter(r=>r.status==='pending');
 $('friendCount').textContent=accepted.length+' FRIENDS';
 if(!result.requests?.length){list.append(empty('No friends or requests yet. Search for a player above.'));return;}
 for(const r of result.requests){
  const player=r.player||{},isIncoming=r.direction==='incoming';
  let actions=[];
  if(r.status==='pending'&&isIncoming){
   actions=[{label:'ACCEPT',onClick:async()=>{await call('friend_respond',{request_id:r.id,accept:true});await loadFriends();}},
            {label:'DECLINE',secondary:true,onClick:async()=>{await call('friend_respond',{request_id:r.id,accept:false});await loadFriends();}}];
  }else if(r.status==='accepted'){
   actions=[{label:'REMOVE',secondary:true,onClick:async()=>{await call('friend_remove',{friend_id:player.id});await loadFriends();}}];
  }
  list.append(item(player.display_name||'Runner',(r.status==='accepted'?'FRIEND · ':isIncoming?'INCOMING REQUEST · ':'OUTGOING REQUEST · ')+'LEVEL '+(player.level||1),actions));
 }
}
async function searchPlayers(event){
 event?.preventDefault();
 const query=$('playerSearch').value.trim(),root=$('searchResults');root.replaceChildren();
 if(query.length<2){root.append(empty('Enter at least two characters.'));return;}
 const result=await call('search_players',{query});
 if(!result.players?.length){root.append(empty('No players found.'));return;}
 for(const p of result.players){
  root.append(item(p.display_name,'LEVEL '+p.level,[{label:'ADD FRIEND',onClick:async()=>{const r=await call('friend_request',{recipient_id:p.id});message(r.already_friends?'You are already friends.':r.accepted?'Friend request accepted.':'Friend request sent.');await loadFriends();}}]));
 }
}
async function loadClans(){
 const result=await call('clan_list');
 const mine=$('myClan');mine.replaceChildren();
 if(result.my_clan_id){
  const clan=(result.clans||[]).find(c=>c.id===result.my_clan_id);
  if(clan){
   mine.append(item('YOUR CLAN · '+clan.name+' ['+clan.tag+']',(clan.member_count||0)+' / '+clan.member_limit+' MEMBERS · '+(clan.my_role||'MEMBER').toUpperCase(),[
    {label:'VIEW MEMBERS',secondary:true,onClick:()=>showClan(clan.id)},
    {label:'LEAVE CLAN',secondary:true,onClick:async()=>{await call('clan_leave');await loadClans();}}
   ]));
  }
 }else mine.append(empty('You are not in a clan yet.'));
 const list=$('clanList');list.replaceChildren();
 const clans=result.clans||[];
 if(!clans.length){list.append(empty('No public clans are available yet. Create the first one!'));return;}
 for(const c of clans){
  const joined=Boolean(c.my_role),full=Number(c.member_count)>=Number(c.member_limit);
  const title=c.name+' ['+c.tag+']';
  const actions=joined?[]:[{label:full?'FULL':'JOIN',disabled:full,onClick:async()=>{await call('clan_join',{clan_id:c.id});await loadClans();}}];
  list.append(item(title,(c.description?c.description+' · ':'')+c.member_count+' / '+c.member_limit+' MEMBERS',actions));
 }
}
async function showClan(clanId){
 const result=await call('clan_details',{clan_id:clanId});
 const members=result.members||[];
 const text=members.map(m=>(m.player?.display_name||'Runner')+' · '+String(m.role||'member').toUpperCase()+' · LEVEL '+(m.player?.level||1)).join('\n');
 message((result.clan?.name||'CLAN')+' MEMBERS\n'+text);
}
async function createClan(event){
 event.preventDefault();
 const name=$('clanName').value.trim(),tag=$('clanTag').value.trim().toUpperCase(),description=$('clanDescription').value.trim();
 await call('clan_create',{name,tag,description});
 $('clanForm').reset();await loadClans();message('Clan created. Invite your friends to join.');
}
function drawRoom(room,members){
 state.room=room;state.roomMembers=members||[];
 $('roomPanel').classList.remove('hidden');
 $('roomCode').textContent=room.room_code||'------';
 const list=$('roomMembers');list.replaceChildren();
 for(const m of state.roomMembers){
  const role=m.user_id===room.host_id?'HOST':'RUNNER';
  list.append(item(m.display_name||'Runner',role+' · '+(m.ready?'READY':'NOT READY')+' · LEVEL '+(m.level||1)));
 }
 const user=api()?.getUser?.();
 const me=state.roomMembers.find(m=>m.user_id===user?.id);
 const allReady=state.roomMembers.length>=2&&state.roomMembers.every(m=>m.ready);
 $('readyRoom').textContent=me?.ready?'CANCEL READY':'I\'M READY';
 $('readyRoom').disabled=!me||room.status!=='waiting';
 $('startRoom').disabled=room.host_id!==user?.id||!allReady||room.status!=='waiting';
 $('startRoom').textContent=room.status==='running'?'RACE STARTED':'START RACE';
 $('roomMessage').textContent='Share code '+(room.room_code||'')+' with your friends. All runners must be ready before the host starts.';
}
function stopPolling(){if(state.poll)clearInterval(state.poll);state.poll=0;}
function beginPolling(){
 stopPolling();if(!state.room)return;
 state.poll=setInterval(async()=>{
  try{
   const result=await call('room_status',{room_id:state.room.id});
   drawRoom(result.room,result.members);
   if(result.room.status==='running'){
    stopPolling();
    location.href='./game-3d.html?mode=multiplayer&room='+encodeURIComponent(result.room.id);
   }
  }catch(error){message(error.message,true);stopPolling();}
 },1800);
}
async function createRoom(){
 const result=await call('room_create',{mode:'casual'});
 drawRoom(result.room,result.members);beginPolling();
}
async function joinRoom(){
 const code=$('roomCodeInput').value.trim().toUpperCase();
 const result=await call('room_join',{room_code:code});
 drawRoom(result.room,result.members);beginPolling();
}
async function updateReady(){
 if(!state.room)return;
 const user=api()?.getUser?.();
 const me=state.roomMembers.find(m=>m.user_id===user?.id);
 await call('room_ready',{room_id:state.room.id,ready:!me?.ready});
 const result=await call('room_status',{room_id:state.room.id});
 drawRoom(result.room,result.members);
}
async function startRoom(){
 if(!state.room)return;
 await call('room_start',{room_id:state.room.id});
 const result=await call('room_status',{room_id:state.room.id});
 drawRoom(result.room,result.members);
 if(result.room.status==='running'){stopPolling();location.href='./game-3d.html?mode=multiplayer&room='+encodeURIComponent(result.room.id);}
}
async function leaveRoom(){
 stopPolling();
 await call('room_leave');
 state.room=null;state.roomMembers=[];$('roomPanel').classList.add('hidden');
 message('You left the race room.');
}
async function copyCode(){
 const code=$('roomCode').textContent;
 try{await navigator.clipboard.writeText(code);message('Room code copied: '+code);}
 catch{message('Your room code is '+code);}
}
async function loadLeaderboard(scope=state.scope){
 state.scope=scope;
 document.querySelectorAll('[data-scope]').forEach(btn=>btn.classList.toggle('active',btn.dataset.scope===scope));
 const root=$('leaderboard');root.replaceChildren(empty('Loading leaderboard…'));
 const result=await call('leaderboard',{scope});
 root.replaceChildren();
 if(!result.entries?.length){root.append(empty('No community scores have been submitted yet.'));return;}
 result.entries.forEach((entry,index)=>{
  root.append(item('#'+(index+1)+' · '+(entry.display_name||'Runner'),fmt(entry.score)+' SCORE · '+fmt(entry.duration_seconds)+' SEC · '+(entry.world||'CITY').toUpperCase()));
 });
 const note=document.createElement('div');note.className='notice warn';note.textContent='Community results · not anti-cheat verified.';root.append(note);
}
async function loadAll(){
 if(!signedIn()){
  $('friendList').replaceChildren(empty('Sign in on the main menu to use friends, clans and races.'));
  $('clanList').replaceChildren(empty('Player account required.'));
  $('leaderboard').replaceChildren(empty('Player account required.'));
  return;
 }
 await Promise.all([loadFriends(),loadClans(),loadLeaderboard('all')]);
}
function bind(id,event,fn){$(id)?.addEventListener(event,e=>Promise.resolve(fn(e)).catch(error=>message(error.message,true)));}
bind('searchForm','submit',searchPlayers);bind('refreshFriends','click',loadFriends);bind('refreshClans','click',loadClans);
bind('clanForm','submit',createClan);bind('createRoom','click',createRoom);bind('joinRoom','click',joinRoom);
bind('readyRoom','click',updateReady);bind('startRoom','click',startRoom);bind('leaveRoom','click',leaveRoom);bind('copyRoomCode','click',copyCode);
document.querySelectorAll('[data-scope]').forEach(btn=>btn.addEventListener('click',()=>loadLeaderboard(btn.dataset.scope).catch(error=>message(error.message,true))));
window.addEventListener('dontstop:account',()=>loadAll().catch(error=>message(error.message,true)));
window.addEventListener('dontstop:languagechange',()=>loadAll().catch(()=>{}));
document.addEventListener('DOMContentLoaded',()=>loadAll().catch(error=>message(error.message,true)),{once:true});
if(document.readyState!=='loading')loadAll().catch(error=>message(error.message,true));
})();