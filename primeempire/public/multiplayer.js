import {makeMatch,step,cleanInput,COLORS,DT,clamp} from './multiplayer-engine.js';
const solo=window.PrimeSolo;
const {ctx,canvas,ninja,car,rect,text,arenaBackground}=solo.render;
const overlay=document.querySelector('#overlay'),status=document.querySelector('#status'),mode=document.querySelector('#mode'),touch=document.querySelector('#touch');
const pressed=new Set(),taps=new Set(), paid=new Set();
const newMatchId=()=>[...crypto.getRandomValues(new Uint32Array(4))].map(n=>n.toString(16).padStart(8,'0')).join('');
const titles={battle:'Team battle',race:'Ninja race',dance:'Freestyle dance'};
let active=false,kind='local',activity='battle',game=null,localCount=2,myId=null,room=null,socket=null;
let epoch=0,abort=null,heartbeat=null,sendTimer=null,retryTimer=null,retries=0,last=0,accumulator=0,lastState=0,lobbyStamp='';
const hostedOnline=location.hostname.endsWith('.workers.dev')||location.port==='8787';
const endpoint=hostedOnline?location.origin:window.PRIME_ONLINE_URL?.replace(/\/$/,'')||'';
function safe(value){const node=document.createElement('span');node.textContent=String(value);return node.innerHTML;}
function show(html){overlay.innerHTML=`<div class="panel mp-panel">${html}</div>`;overlay.hidden=false;touch.hidden=true;pressed.clear();taps.clear();solo.clear();}
function button(id,fn){document.querySelector(id).onclick=fn;}
function closeConnection(){
 epoch++;abort?.abort();abort=null;clearInterval(heartbeat);clearInterval(sendTimer);clearTimeout(retryTimer);
 heartbeat=sendTimer=retryTimer=null;
 if(socket){const ws=socket;socket=null;ws.onclose=null;ws.onmessage=null;ws.onerror=null;if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'leave'}));ws.close();}
 room=null;myId=null;retries=0;lobbyStamp='';
}
function leave(){closeConnection();active=false;game=null;pressed.clear();taps.clear();solo.clear();solo.resume();}
function modes(){return Object.entries(titles).map(([id,title])=>`<option value="${id}" ${id===activity?'selected':''}>${title}</option>`).join('');}
function open(type='local',notice=''){
 closeConnection();solo.suspend();active=true;kind=type;game=null;mode.textContent=type==='local'?'LOCAL SQUAD':'ONLINE SQUAD';status.textContent='Up to four ninjas';
 show(`<span class="badge">PLAY TOGETHER · 2–4 PLAYERS</span><h2>${type==='local'?'Same screen. Big squad.':'Your squad, wherever you are.'}</h2><div class="actions"><button id="choose-local" class="${type==='local'?'':'secondary'}">Local play</button><button id="choose-online" class="${type==='online'?'':'secondary'}">Online play</button></div><p id="mp-notice" role="status">${safe(notice)}</p><label class="mp-label">Activity <select id="mp-activity">${modes()}</select></label>${type==='local'?`<label class="mp-label">Players <select id="mp-count"><option>2</option><option>3</option><option>4</option></select></label><div class="mp-controls"><p><b>P1</b> WASD · Space · Left Shift<br><b>P2</b> Arrows · Enter · Right Shift<br><b>P3</b> IJKL · U · O<br><b>P4</b> Numpad 8456 · 0 · Decimal</p><p>Move · Fire / Boost / Dance · Dash<br>Or connect up to four gamepads: left stick to move, A to act, B to dash. The touch stick controls P1.</p></div><p>Team up in battles, race each other, or dance for prizes. Player 1 uses this workshop; guest prizes appear on the results screen. Everyone uses equal starter gear.</p><div class="actions"><button id="local-start">Start local game</button><button id="mp-back" class="secondary">Back to workshop</button></div>`:endpoint?`<p>Quick Match finds other ninjas playing the same activity. Or create a private room and invite friends with its code. The host starts when 2–4 players are in the lobby.</p><div class="actions"><button id="quick-match">Quick Match</button><button id="create-room" class="secondary">Create private room</button></div><label class="mp-label">Friend’s room code <input id="room-code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="8-character code"></label><div class="actions"><button id="join-room">Join room</button><button id="mp-back" class="secondary">Back to workshop</button></div><p>No chat or personal details. Each device earns its own workshop coins. Refreshing or closing the tab leaves your room.</p>`:`<p>Online play is being set up. Local multiplayer is ready to play on this device.</p><div class="actions"><button id="mp-back" class="secondary">Back to workshop</button></div>`}`);
 button('#choose-local',()=>open('local'));button('#choose-online',()=>open('online'));button('#mp-back',leave);
 document.querySelector('#mp-activity').onchange=e=>{activity=e.target.value;};
 if(type==='local'){
  document.querySelector('#mp-count').value=String(localCount);
  button('#local-start',()=>{localCount=Number(document.querySelector('#mp-count').value);myId='local-0';game=makeMatch(activity,Array.from({length:localCount},(_,slot)=>({id:`local-${slot}`,slot})),newMatchId());activateGame();});
 }else if(endpoint){button('#quick-match',()=>findRoom('quick'));button('#create-room',()=>findRoom('create'));button('#join-room',()=>findRoom('join'));}
}
async function findRoom(action){
 const code=document.querySelector('#room-code')?.value.trim().toUpperCase();
 if(action==='join'&&!/^[A-F0-9]{8}$/.test(code||'')){document.querySelector('#mp-notice').textContent='Enter the 8-character room code from your friend.';return;}
 const current=epoch;abort=new AbortController();
 show('<span class="badge">ONLINE SQUAD</span><h2>Finding your squad…</h2><p>This should only take a moment.</p><div class="actions"><button id="mp-cancel">Cancel</button></div>');button('#mp-cancel',()=>open('online'));
 const timeout=setTimeout(()=>abort?.abort(),10000);
 try{
  const response=await fetch(`${endpoint}/api/rooms`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,mode:activity,code}),signal:abort.signal});
  const data=await response.json();if(current!==epoch)return;if(!response.ok)throw new Error(data.error||'Could not join this room.');
  room=data;myId=data.id;connect();
 }catch(error){if(current===epoch)open('online',error.name==='AbortError'?'The connection timed out. Please try again.':error.message||'Could not connect. Please try again.');}
 finally{clearTimeout(timeout);}
}
function connect(){
 const current=epoch;let url=new URL(room.wsPath,endpoint);url.protocol=url.protocol==='https:'?'wss:':'ws:';
 const ws=new WebSocket(url);socket=ws;
 const timeout=setTimeout(()=>{if(ws.readyState!==WebSocket.OPEN)ws.close();},8000);
 ws.onopen=()=>{
  if(current!==epoch){ws.close();return;}clearTimeout(timeout);retries=0;lastState=performance.now();
  clearInterval(heartbeat);clearInterval(sendTimer);
  heartbeat=setInterval(()=>{if(ws.readyState===WebSocket.OPEN)ws.send('ping');},10000);
  sendTimer=setInterval(()=>{if(ws.readyState===WebSocket.OPEN&&game&&game.phase!=='finished')ws.send(JSON.stringify({type:'input',input:document.hidden?{}:playerInput(0)}));if(game&&game.phase!=='finished'&&performance.now()-lastState>5000)status.textContent='Connection slow · waiting for the squad…';},50);
 };
 ws.onmessage=e=>{
  if(current!==epoch)return;let data;try{data=JSON.parse(e.data);}catch{return;}
  if(data.type==='welcome'){myId=data.id;return;}
  if(data.type==='lobby'){
   room={...room,...data};
   if(data.phase==='waiting'){game=null;renderLobby();}else if(game?.phase==='finished')results();
  }
  if(data.type==='state'){
   const changed=game?.id!==data.game.id;game=data.game;lastState=performance.now();
   if(changed){activateGame();}
   if(game.phase==='finished')results();
  }
  if(data.type==='error'){const notice=document.querySelector('#mp-notice');if(notice)notice.textContent=data.message;else status.textContent=data.message;}
 };
 ws.onerror=()=>{};
 ws.onclose=e=>{
  clearTimeout(timeout);if(current!==epoch||socket!==ws)return;
  clearInterval(heartbeat);clearInterval(sendTimer);pressed.clear();taps.clear();solo.clear();
  if(e.code===4001){open('online','This room connection was opened elsewhere. Join again to play.');return;}
  if(++retries>5){open('online','The connection was lost. Your finished-match prizes are safe. Please join again.');return;}
  status.textContent='Reconnecting to your squad…';retryTimer=setTimeout(()=>{if(current===epoch)connect();},Math.min(3000,retries*500));
 };
}
function renderLobby(){
 const stamp=JSON.stringify([room.players,room.host,room.code]);if(stamp===lobbyStamp)return;lobbyStamp=stamp;
 const host=room.host===myId,count=room.players.filter(p=>p.connected).length;
 mode.textContent=`ONLINE · ${titles[room.mode]}`;status.textContent=`${count}/4 ninjas in lobby`;
 show(`<span class="badge">${titles[room.mode]} · ONLINE LOBBY</span><h2>Room <span class="room-code">${safe(room.code)}</span></h2><p>Share this code with your friends. Choose the same activity to join. ${host?'You are the host. Start when your squad is ready.':'Waiting for the host to start.'}</p><div class="mp-roster">${room.players.map(p=>`<div style="border-color:${COLORS[p.slot]}"><b>Player ${p.slot+1}</b> ${p.id===myId?'(you)':''}<small>${p.id===room.host?'Host · ':''}${p.connected?'Ready':'Connecting…'}</small></div>`).join('')}</div><p id="mp-notice" role="status"></p><div class="actions">${host?`<button id="room-start" ${count<2?'disabled':''}>Start ${count}-player game</button>`:''}<button id="copy-invite" class="secondary">Copy invite</button><button id="room-leave" class="secondary">Leave room</button></div><p>Keyboard: WASD / Arrows, Space to act, Shift to dash. Touch and gamepads work too. At least two ninjas are needed.</p>`);
 if(host)button('#room-start',()=>send({type:'start'}));button('#room-leave',()=>open('online'));
 button('#copy-invite',async()=>{const url=new URL(location.href);url.hash=`room=${room.code}&activity=${room.mode}`;try{await navigator.clipboard.writeText(url.href);document.querySelector('#mp-notice').textContent='Invite copied!';}catch{document.querySelector('#mp-notice').textContent=`Share room code ${room.code} with your friends.`;}});
}
function send(data){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data));}
function activateGame(){
 lobbyStamp='';solo.controls(game.mode);overlay.hidden=true;pressed.clear();taps.clear();solo.clear();mode.textContent=`${kind==='local'?'LOCAL':'ONLINE'} · ${titles[game.mode]}`;last=performance.now();accumulator=0;
}
function results(){
 if(!game)return;
 if(!paid.has(game.id)){paid.add(game.id);const me=game.players.find(p=>p.id===myId);if(me)solo.reward(game.id,me.coins);}
 show(`<span class="badge">SQUAD RESULTS</span><h2>${safe(game.reason)}</h2><div class="mp-roster">${game.players.map(p=>`<div style="border-color:${p.color}"><b>Player ${p.slot+1}${p.id===myId?' · you':''}</b><small>${!p.connected?'Disconnected · ':''}${game.mode==='race'?`Place ${p.rank}`:game.mode==='dance'?`${p.score} dance points`: `${p.score} tags`} · +${p.coins} coins</small></div>`).join('')}</div><p>${kind==='local'?'Player 1’s coins were added to the workshop. Guest prizes are shown above.':'Your coins were added to your workshop.'}</p><p id="mp-notice" role="status"></p><div class="actions">${kind==='local'?'<button id="mp-again">Play again</button>':room?.host===myId?'<button id="mp-rematch">Return squad to lobby</button>':'<span>Waiting for the host to return to the lobby.</span>'}<button id="mp-done" class="secondary">Back to workshop</button></div>`);
 if(kind==='local')button('#mp-again',()=>{game=makeMatch(activity,game.players,newMatchId());activateGame();});
 else if(room?.host===myId)button('#mp-rematch',()=>send({type:'rematch'}));button('#mp-done',leave);
}
const maps=[['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft'],['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','ShiftRight'],['KeyI','KeyK','KeyJ','KeyL','KeyU','KeyO'],['Numpad8','Numpad5','Numpad4','Numpad6','Numpad0','NumpadDecimal']];
function playerInput(index){
 let input;
 if(kind==='online'){input=solo.input();input.action||=taps.has('Space')||taps.has('KeyJ')||taps.has('TouchAction');taps.delete('Space');taps.delete('KeyJ');taps.delete('TouchAction');}
 else{const [up,down,left,right,action,dash]=maps[index];input={x:Number(pressed.has(right))-Number(pressed.has(left)),y:Number(pressed.has(down))-Number(pressed.has(up)),action:pressed.has(action)||taps.has(action),dash:pressed.has(dash)};
  taps.delete(action);
  if(index===0){input.action||=taps.has('TouchAction');taps.delete('TouchAction');const t=solo.touchInput();input.x+=t.x;input.y+=t.y;input.action||=t.action;input.dash||=t.dash;}}
 const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[],pad=pads[index];
 if(pad){input.x+=(Math.abs(pad.axes[0]||0)>.15?pad.axes[0]:0);input.y+=(Math.abs(pad.axes[1]||0)>.15?pad.axes[1]:0);input.action||=!!pad.buttons[0]?.pressed;input.dash||=!!pad.buttons[1]?.pressed;}
 return cleanInput(input);
}
function racerView(p,x,y,w,h){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y);ctx.scale(w/1000,h/580);
 rect(0,0,1000,580,'#172d3e');rect(100,0,800,580,'#293b50');
 for(let i=0;i<9;i++){rect(340,(i*100+p.d*2)%700-100,8,45,'#8d9eac');rect(650,(i*100+p.d*2)%700-100,8,45,'#8d9eac');}
 for(const o of game.track){const yy=450-(o.d-p.d)*2;if(yy<-20||yy>600)continue;
  if(o.star)text('★',500+o.x*420,yy,38,'#b9fa6b','center');else{rect(480+o.x*420,yy-15,40,30,'#ffa36d',7);rect(485+o.x*420,yy-3,30,7,'#fff');}}
 const finishY=450-(1800-p.d)*2;if(finishY>-30&&finishY<600){for(let i=0;i<16;i++)rect(100+i*50,finishY,50,25,i%2?'#fff':'#101b30');}
 if(p.input.action&&p.boost>0)rect(p.x-10,500,20,35,'#b9fa6b',5);
 car(p.x,445,p.color,.95);text(`${Math.floor(p.d)} / 1800 m`,500,110,26,'#fff','center');
 text(`BOOST ${Math.floor(p.boost)}%`,500,550,22,'#b9fa6b','center');ctx.restore();
}
function dancerView(p,x,y,w,h){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y);ctx.scale(w/1000,h/580);
 rect(0,0,1000,580,'#1f2039');
 for(let i=0;i<12;i++)rect(70+i%4*220,240+Math.floor(i/4)*70,205,60,(i+Math.floor(game.time*3))%3?'#305963':'#665485',8);
 text(`${p.score} POINTS · COMBO ×${p.combo}`,500,82,25,p.color,'center');
 ctx.save();ctx.translate(500+p.balance*100,355);ctx.rotate(p.fallen?Math.sign(p.balance)*1.5:p.balance*.5);
 const pose=p.poseTime>0?p.pose:'Groove',beat=Math.sin(game.time*10);
 if(pose==='Ninja spin')ctx.scale(.4+.6*Math.abs(Math.cos(p.poseTime*12)),1);
 if(pose==='Moonwalk')ctx.translate(beat*20,0);
 ctx.strokeStyle=p.color;ctx.lineWidth=18;ctx.lineCap='round';for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*15,-8);ctx.lineTo(side*57,pose==='Crane pose'?-65:-15+beat*20);ctx.stroke();}
 ninja(0,-Math.abs(beat)*8,p.color,0,0,0,false);ctx.restore();
 text(p.fallen?'Soft landing!':p.poseTime>0?p.pose:'Stay steady!',500,200,29,'#fff','center');
 rect(170,477,660,20,'#ef849b',10);rect(285,477,430,20,'#b9fa6b',6);rect(493+clamp(p.balance,-1,1)*320,467,14,40,'#fff',3);
 text(p.fallen?'Cheer on your friends!':Math.abs(p.balance)>.8?(p.balance>0?'← LEAN LEFT':'LEAN RIGHT →'):'← BALANCE →   ·   TAP TO DANCE',500,545,22,'#b9fa6b','center');ctx.restore();
}
function draw(){
 if(!game){arenaBackground();text('BUILD YOUR SQUAD',500,300,40,'#7ce7e1','center');return;}
 if(game.mode==='battle'){
  arenaBackground();for(const e of game.enemies)ninja(e.x,e.y,'#ed6985',e.face,e.shield);
  for(const p of game.players){if(p.hp>0){ctx.globalAlpha=p.connected?1:.3;ninja(p.x,p.y,p.color,p.face);text(`P${p.slot+1} ${'♥'.repeat(p.hp)}`,p.x,p.y-53,15,p.color,'center');ctx.globalAlpha=1;}else{text(`P${p.slot+1} resting`,p.x,p.y,17,p.color,'center');}}
  for(const b of game.shots){ctx.fillStyle=b.team?'#ffa9c6':'#b9fa6b';ctx.beginPath();ctx.arc(b.x,b.y,6,0,7);ctx.fill();}
  text(`WAVE ${game.wave}/3 · ${game.tags} TEAM TAGS`,500,570,14,'#bfd2e3','center');
 }else{
  const count=game.players.length,columns=count===2?2:2,rows=count>2?2:1,w=1000/columns,h=580/rows;
  game.players.forEach((p,i)=>{const x=(i%columns)*w,y=Math.floor(i/columns)*h;
   if(game.mode==='race')racerView(p,x,y,w,h);else dancerView(p,x,y,w,h);
   rect(x+8,y+8,w-16,26,'#101b30dd',6);text(`P${p.slot+1}${p.id===myId?' · YOU':''}${!p.connected?' · OFFLINE':''}${p.finish!==null&&game.mode==='race'?' · FINISHED':''}`,x+w/2,y+27,15,p.color,'center');
   ctx.strokeStyle='#667188';ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);
  });
 }
 if(game.phase==='countdown'){rect(340,190,320,165,'#101b30ee',18);text('SQUAD READY?',500,230,22,'#b9fa6b','center');text(String(Math.ceil(game.countdown)),500,318,72,'#fff','center');}
 if(kind==='online'&&socket?.readyState!==WebSocket.OPEN)status.textContent='Reconnecting to your squad…';
 else if(kind==='online'&&performance.now()-lastState>5000&&game.phase!=='finished')status.textContent='Connection slow · waiting for the squad…';
 else if(game.phase!=='finished')status.textContent=game.phase==='countdown'?'Get ready…':`${game.players.filter(p=>p.connected).length} ninjas · ${titles[game.mode]} · ${game.mode==='dance'?Math.max(0,Math.ceil(30-game.time))+'s left':Math.floor(game.time)+'s'}`;
}
function frame(now){
 const dt=Math.min(.15,(now-last)/1000||0);last=now;
 if(active&&!document.hidden){
  if(kind==='local'&&game&&game.phase!=='finished'){
   accumulator+=dt;let steps=0;while(accumulator>=DT&&steps++<4){const inputs={};game.players.forEach((p,i)=>{inputs[p.id]=playerInput(i);});step(game,inputs);accumulator-=DT;}
   if(game.phase==='finished')results();
  }
  draw();
 }
 requestAnimationFrame(frame);
}
const keyCodes=new Set(maps.flat());
touch.querySelector('.fire').addEventListener('pointerdown',()=>{if(active&&game&&game.phase!=='finished')taps.add('TouchAction');});
window.addEventListener('keydown',e=>{if(active&&game&&game.phase!=='finished'&&keyCodes.has(e.code)){e.preventDefault();if(!pressed.has(e.code)&&([...maps.map(m=>m[4]),...(kind==='online'?['KeyJ']:[])].includes(e.code)))taps.add(e.code);pressed.add(e.code);}});
window.addEventListener('keyup',e=>pressed.delete(e.code));
window.addEventListener('blur',()=>{pressed.clear();taps.clear();solo.clear();});
document.addEventListener('visibilitychange',()=>{pressed.clear();taps.clear();solo.clear();accumulator=0;last=performance.now();if(document.hidden)send({type:'input',input:{}});});
window.addEventListener('pagehide',()=>closeConnection());
window.PrimeMultiplayer={open,leave};
requestAnimationFrame(frame);
const invite=new URLSearchParams(location.hash.slice(1));
if(/^[A-F0-9]{8}$/.test(invite.get('room')||'')&&titles[invite.get('activity')]){activity=invite.get('activity');open('online');const input=document.querySelector('#room-code');if(input)input.value=invite.get('room');}
