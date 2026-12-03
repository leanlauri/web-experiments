(() => {
'use strict';
const canvas = document.querySelector('#game'), ctx = canvas.getContext('2d');
const overlay = document.querySelector('#overlay'), wallet = document.querySelector('#coins');
const status = document.querySelector('#status'), mode = document.querySelector('#mode');
const home = document.querySelector('#home'), touch = document.querySelector('#touch');
const stick = document.querySelector('#thumbstick'), knob = document.querySelector('#stick-knob');
const joystick = {x:0,y:0,pointer:null};
const W=1000,H=580, SAVE='primeempire-v1';
let profile={coins:80,parts:[],blaster:1,engine:1,wins:0,rewards:[]};
try { const s=JSON.parse(localStorage.getItem(SAVE)); if(s && Number.isFinite(s.coins) && s.coins>=0){profile={coins:Math.floor(s.coins),parts:Array.isArray(s.parts)?s.parts.filter(x=>['chassis','wheels','motor'].includes(x)):[],blaster:Math.max(1,Math.min(5,Math.floor(s.blaster)||1)),engine:Math.max(1,Math.min(5,Math.floor(s.engine)||1)),wins:Math.max(0,Math.floor(s.wins)||0),rewards:Array.isArray(s.rewards)?s.rewards.filter(x=>typeof x==='string'&&x.length<100).slice(-100):[]};} } catch {}
let state='garage', keys=new Set(), player, enemies=[],shots=[],sparks=[],race=null,dance=null,round=1,clock=0,last=0,shake=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function save(){wallet.textContent=profile.coins;try{localStorage.setItem(SAVE,JSON.stringify(profile));}catch{}}
function burst(x,y,color,n=12){for(let i=0;i<n;i++)sparks.push({x,y,vx:(Math.random()-.5)*230,vy:(Math.random()-.5)*230,life:.5+Math.random()*.4,color});}
function panel(html){overlay.innerHTML=`<div class="panel">${html}</div>`;overlay.hidden=false;touch.hidden=true;home.hidden=true;resetControls();}
function customCarReady(){return ['chassis','wheels','motor'].every(x=>profile.parts.includes(x));}
function garage(message=''){
 state='garage';mode.textContent='NINJA HIDEOUT';status.textContent='Battle • race • freestyle';save();
 panel(`<span class="badge">WELCOME TO YOUR HIDEOUT</span><h2>Suit up. Build up. Speed off.</h2><p>${message || 'The Red Vizers have challenged you! Your free starter car is ready to race! Tag their squad with your foam blaster, win coins, then build a faster ride.'}</p><div class="actions"><button id="battle">Play ninja battle</button><button id="race" class="secondary" >Race the Red Vizers</button><button id="dance" class="secondary">Freestyle dance</button></div><div class="actions"><button id="local-play">Local · 2–4 players</button><button id="online-play" class="secondary">Online · 2–4 players</button></div><span class="badge">STARTER CAR READY · ${profile.parts.length}/3 CUSTOM PARTS · SAVED ON THIS DEVICE</span><div class="shop">${['chassis','wheels','motor'].map((p,i)=>`<button data-buy="${p}" class="${profile.parts.includes(p)?'owned':''}" ${profile.parts.includes(p)||profile.coins<[60,70,90][i]?'disabled':''}>${['▱ Chassis','◉ Wheels','ϟ Motor'][i]}<small>${profile.parts.includes(p)?'FITTED ✓':[60,70,90][i]+' coins'}</small></button>`).join('')}<button data-buy="blaster" ${profile.blaster>=5||profile.coins<profile.blaster*80?'disabled':''}>✦ Blaster Lv.${profile.blaster}<small>${profile.blaster>=5?'MAX LEVEL':profile.blaster*80+' coins · more power'}</small></button><button data-buy="engine" ${profile.engine>=5||profile.coins<profile.engine*90?'disabled':''}>➚ Tuning Lv.${profile.engine}<small>${profile.engine>=5?'MAX LEVEL':profile.engine*90+' coins · more speed'}</small></button></div><p>Free starter car + 80 starting coins. Each fitted car part adds speed. Battles award 15 per tag + 90 for winning. Races award up to 180 coins. Dance for up to 240 prize coins. All coins are earned by playing.</p>`);
 document.querySelector('#battle').onclick=startBattle;
 document.querySelector('#race').onclick=startRace;
 document.querySelector('#dance').onclick=danceIntro;
 document.querySelector('#local-play').onclick=()=>window.PrimeMultiplayer?.open('local');
 document.querySelector('#online-play').onclick=()=>window.PrimeMultiplayer?.open('online');
 overlay.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buy(b.dataset.buy));
}
function buy(item){
 let cost; const parts={chassis:60,wheels:70,motor:90};
 if(item in parts){if(profile.parts.includes(item))return;cost=parts[item];}
 else if(item==='blaster'||item==='engine'){if(profile[item]>=5)return;cost=profile[item]*(item==='blaster'?80:90);} else return;
 if(profile.coins<cost)return;
 profile.coins-=cost;if(item in parts)profile.parts.push(item);else profile[item]++;
 garage(`${item[0].toUpperCase()+item.slice(1)} upgraded! Your next adventure is waiting.`);
}
function begin(s){state=s;overlay.hidden=true;touch.hidden=false;home.hidden=false;resetControls();sparks=[];touch.querySelector('.fire').textContent=s==='dance'?'MOVE':s==='race'?'BOOST':'FIRE';touch.querySelector('[data-key="Shift"]').hidden=s!=='battle';canvas.focus();}
function startBattle(){
 begin('battle');mode.textContent='FOAM BLASTER ARENA';round=1;clock=0;shots=[];
 player={x:500,y:420,hp:6,inv:1,cool:0,dash:0,face:-Math.PI/2};enemies=[];spawnWave();
}
function spawnWave(){
 for(let i=0;i<round+2;i++){const angle=i*Math.PI*2/(round+2);enemies.push({x:500+Math.cos(angle)*320,y:270+Math.sin(angle)*170,hp:3,shield:round===1?2:3,cool:1+i*.5,flash:0,phase:Math.random()*6});}
 burst(500,180,'#ef768c',20);
}
function endBattle(won){
 state='result';let bonus=won?90:0;profile.coins+=bonus;if(won)profile.wins++;save();
 status.textContent=won?'Arena complete!':'Ready for another try';
 panel(`<span class="badge">${won?'SQUAD TAGGED!':'TIME FOR A BREATHER'}</span><h2>${won?'Ninja victory!':'Nice moves, ninja.'}</h2><p>${won?'All three waves of Red Vizers are off to recharge their shields. You earned a 90-coin victory bonus, plus 15 coins for every tag!':'Your energy ran out. Every coin you earned is safe. Try dashing sideways to dodge foam shots, then keep firing to pop their shields.'}</p><div class="actions"><button id="again">Play again</button><button id="garage" class="secondary">Workshop & upgrades</button></div>`);
 document.querySelector('#again').onclick=startBattle;document.querySelector('#garage').onclick=()=>garage();
}
function startRace(){
 begin('race');mode.textContent='NEON CIRCUIT · 1,800 METRES';
 race={x:500,d:0,speed:0,boost:100,hp:100,time:0,obstacles:[],stars:[],rivals:[{x:375,d:25,speed:88},{x:625,d:45,speed:93}],next:130,starNext:200,hit:0};
}
function endRace(){
 const place=1+race.rivals.filter(r=>r.d>race.d).length;const reward=[180,100,60][place-1];profile.coins+=reward;save();state='result';
 status.textContent=`Finished ${place===1?'1st':place===2?'2nd':'3rd'} · +${reward} coins`;
 panel(`<span class="badge">FINISH LINE · +${reward} COINS</span><h2>${place===1?'First across the line!':place===2?'Silver speedster!':'Finish-line hero!'}</h2><p>${place===1?'You outraced the Red Vizers!':'Good race! Dodge cones and grab stars to refill your boost. Workshop tuning gives your car extra speed.'} Your ${reward} prize coins are ready in the workshop.</p><div class="actions"><button id="again">Race again</button><button id="garage" class="secondary">Back to workshop</button></div>`);
 document.querySelector('#again').onclick=startRace;document.querySelector('#garage').onclick=()=>garage();
}
function danceIntro(){
 state='danceIntro';mode.textContent='FREESTYLE CLUB';status.textContent='Balance • dance • win coins';
 panel(`<span class="badge">NEW · NINJA FREESTYLE</span><h2>Big moves. Steady feet.</h2><p>Stay on your feet for 30 seconds! Steer left or right with the thumbstick or A/D to keep the balance marker in the middle. Tap Space or MOVE for a freestyle trick. Hold up or down while tapping to try different moves. Release between taps.</p><p>Dance near the centre for bigger scores. Mix your moves to build a combo. Gentle wobble and a wide green zone help you stay steady. If you reach the edge, you have a moment to lean back! Every run earns coins for time and tricks; finish for a 60-coin bonus. Win up to 240 coins. If you tumble, a soft mat catches you.</p><div class="actions"><button id="start-dance">Hit the dance floor</button><button id="garage" class="secondary">Back to workshop</button></div>`);
 document.querySelector('#start-dance').onclick=startDance;document.querySelector('#garage').onclick=()=>garage();
}
function startDance(){
 begin('dance');mode.textContent='FREESTYLE CLUB · BALANCE CHALLENGE';
 dance={time:0,balance:.08,velocity:0,score:0,combo:0,lastMove:'',pose:'Groove',poseTime:0,cool:0,held:false,tipTime:0,fall:0,paid:false};
 status.textContent='Keep the marker in the middle · Tap Space / MOVE to dance';
}
function endDance(finished){
 if(!dance||dance.paid||state!=='dance')return;
 dance.paid=true;const prize=Math.min(240,Math.floor(dance.time)*2+Math.floor(dance.score/8)+(finished?60:0));
 profile.coins+=prize;save();state='danceResult';status.textContent=`Dance prize: +${prize} coins`;
 panel(`<span class="badge">${finished?'FREESTYLE COMPLETE!':'SOFT LANDING!'} · +${prize} COINS</span><h2>${finished?'Dance-floor legend!':'What a freestyle!'}</h2><p>${finished?'You stayed on your feet for the whole show! Your prize includes a 60-coin finish bonus.':'The soft mat caught you. Try small left/right corrections and dance when the marker is near the middle.'} You scored ${dance.score} points in ${Math.floor(dance.time)} seconds. Your ${prize} prize coins are saved for upgrades.</p><div class="actions"><button id="again">Dance again</button><button id="garage" class="secondary">Workshop & upgrades</button></div>`);
 document.querySelector('#again').onclick=startDance;document.querySelector('#garage').onclick=()=>garage();
}
function updateDance(dt){
 if(state!=='dance')return;
 const d=dance;
 if(d.fall>0){d.fall+=dt;if(d.fall>=1.2)endDance(false);return;}
 d.time=Math.min(30,d.time+dt);d.cool=Math.max(0,d.cool-dt);d.poseTime=Math.max(0,d.poseTime-dt);
 const m=moveInput(),pressed=keys.has('Space')||keys.has('KeyJ');
 if(pressed&&!d.held&&d.cool<=0){
  const move=m.y<-.35?'Crane pose':m.y>.35?'Moonwalk':'Ninja spin';
  const steady=Math.abs(d.balance)<.65;
  d.combo=steady?Math.min(5,move!==d.lastMove?d.combo+1:1):0;
  d.score+=steady?20+d.combo*10:5;
  d.lastMove=move;d.pose=move;d.poseTime=.8;d.cool=.6;
  d.velocity+=(d.balance<0?-1:1)*(steady?.04:.12);
  burst(500+d.balance*100,270,steady?'#b9fa6b':'#ffd46b',steady?16:7);
 }
 d.held=pressed;
 const wobble=.08+Math.sin(d.time*1.7)*.06;
 d.velocity+=(wobble+d.balance*.12+m.x*1.8-d.velocity*2.4)*dt;
 d.balance=clamp(d.balance+d.velocity*dt,-1.12,1.12);
 d.tipTime=Math.abs(d.balance)>=1?d.tipTime+dt:0;
 status.textContent=`${Math.ceil(30-d.time)}s left · ${d.score} points · Combo ×${d.combo} · ${Math.abs(d.balance)>=.8?(d.balance>0?'Lean left!':'Lean right!'):'Keep balanced!'}`;
 if(d.tipTime>=.9){d.balance=clamp(d.balance,-1,1);d.fall=.01;status.textContent='Whoops! Soft mat to the rescue.';burst(500+d.balance*100,395,'#7ce7e1',25);}
 else if(d.time>=30)endDance(true);
}
function moveInput(){
 const x=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0)+joystick.x;
 const y=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0)+joystick.y;
 const length=Math.max(1,Math.hypot(x,y));return {x:x/length,y:y/length};
}
function updateBattle(dt){
 clock+=dt;let m=moveInput(),len=Math.max(1,Math.hypot(m.x,m.y));
 player.inv=Math.max(0,player.inv-dt);player.cool-=dt;player.dash-=dt;
 let speed=225;if((keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('Shift'))&&player.dash<=0&&(m.x||m.y)){player.dash=1.6;player.inv=.3;burst(player.x,player.y,'#78e9ff');}
 if(player.dash>1.3)speed=630;
 player.x=clamp(player.x+m.x/len*speed*dt,42,958);player.y=clamp(player.y+m.y/len*speed*dt,85,535);
 let nearest=enemies.reduce((best,e)=>!best||distance(e,player)<distance(best,player)?e:best,null);
 if(nearest)player.face=Math.atan2(nearest.y-player.y,nearest.x-player.x);
 if((keys.has('Space')||keys.has('KeyJ'))&&player.cool<=0&&nearest){
 shots.push({x:player.x,y:player.y,vx:Math.cos(player.face)*600,vy:Math.sin(player.face)*600,team:0,life:1.7});player.cool=.29-(profile.blaster-1)*.035;
 }
 enemies.forEach(e=>{
 e.cool-=dt;e.flash=Math.max(0,e.flash-dt);const a=Math.atan2(player.y-e.y,player.x-e.x),d=distance(e,player);
 if(d>210){e.x+=Math.cos(a)*(52+round*7)*dt;e.y+=Math.sin(a)*(52+round*7)*dt;}else if(d<150){e.x-=Math.cos(a)*50*dt;e.y-=Math.sin(a)*50*dt;}
 e.x=clamp(e.x+Math.cos(clock+e.phase)*20*dt,45,955);e.y=clamp(e.y,95,515);
 if(e.cool<=0){shots.push({x:e.x,y:e.y,vx:Math.cos(a)*230,vy:Math.sin(a)*230,team:1,life:4});e.cool=1.7+Math.random()*.7-round*.1;}
 });
 for(const s of shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
 if(s.team===0){for(const e of enemies){if(e.hp>0&&distance(s,e)<29&&s.life>0){s.life=0;e.flash=.15;if(e.shield>0){e.shield=Math.max(0,e.shield-1-Math.floor((profile.blaster-1)/2));burst(e.x,e.y,'#a5cfff',7);}else{e.hp-=1;burst(e.x,e.y,'#ffd26d',8);if(e.hp<=0){profile.coins+=15;save();burst(e.x,e.y,'#b9fa6b',25);}}break;}}}
 else if(distance(s,player)<24&&s.life>0){s.life=0;if(player.inv<=0){player.hp--;player.inv=1;shake=.16;burst(player.x,player.y,'#79e5ff');}}
 }
 shots=shots.filter(s=>s.life>0&&s.x>-20&&s.x<1020&&s.y>-20&&s.y<600);enemies=enemies.filter(e=>e.hp>0);
 status.textContent=`Wave ${round}/3 · Energy ${'●'.repeat(player.hp)}${'○'.repeat(6-player.hp)} · ${enemies.length} Vizers`;
 if(player.hp<=0){endBattle(false);return;}
 if(!enemies.length){if(round===3)endBattle(true);else{round++;player.hp=Math.min(6,player.hp+1);spawnWave();}}
}
function updateRace(dt){
 const r=race,m=moveInput();r.time+=dt;r.hit=Math.max(0,r.hit-dt);
 let boosting=keys.has('Space')&&r.boost>0;
 r.boost=clamp(r.boost+(boosting?-29:11)*dt,0,100);
 const target=(boosting?132:92)+profile.parts.length*3+(profile.engine-1)*7;
 r.speed+=(target-r.speed)*dt*2;r.x=clamp(r.x+m.x*310*dt,300,700);r.d+=r.speed*dt;
 r.rivals.forEach((v,i)=>{v.d+=(v.speed+Math.sin(r.time*.6+i)*7)*dt;});
 while(r.d+550>r.next){r.obstacles.push({x:330+Math.random()*340,d:r.next,hit:false});r.next+=100+Math.random()*90;}
 while(r.d+550>r.starNext){r.stars.push({x:330+Math.random()*340,d:r.starNext,hit:false});r.starNext+=230;}
 r.obstacles.forEach(o=>{if(!o.hit&&Math.abs(o.d-r.d)<12&&Math.abs(o.x-r.x)<37){o.hit=true;r.speed*=.45;r.boost=Math.max(0,r.boost-12);r.hit=.4;burst(r.x,455,'#ffd46b');}});
 r.stars.forEach(o=>{if(!o.hit&&Math.abs(o.d-r.d)<14&&Math.abs(o.x-r.x)<36){o.hit=true;r.boost=Math.min(100,r.boost+35);burst(r.x,455,'#b9fa6b',20);}});
 r.obstacles=r.obstacles.filter(o=>o.d>r.d-90);r.stars=r.stars.filter(o=>o.d>r.d-90);
 status.textContent=`${Math.min(1800,Math.floor(r.d))} / 1800 m · Boost ${Math.floor(r.boost)}% · ${1+r.rivals.filter(v=>v.d>r.d).length}/3`;
 if(r.d>=1800)endRace();
}
function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function text(s,x,y,size=16,color='#fff',align='left'){ctx.fillStyle=color;ctx.font=`700 ${size}px system-ui`;ctx.textAlign=align;ctx.fillText(s,x,y);}
function ninja(x,y,color,angle=0,shield=0,flash=0,armed=true){
 ctx.save();ctx.translate(x,y);ctx.fillStyle='#0004';ctx.beginPath();ctx.ellipse(0,25,27,9,0,0,7);ctx.fill();
 rect(-18,5,13,24,'#10182b',5);rect(5,5,13,24,'#10182b',5);rect(-23,-8,46,29,color,10);
 rect(-15,6,30,6,'#ffd46b',2);rect(-21,-32,42,36,flash?'#fff':color,14);rect(-18,-23,36,13,'#111c30',4);
 rect(-11,-19,6,4,'#fff',1);rect(5,-19,6,4,'#fff',1);rect(17,-30,20,6,color,2);
 if(armed){ctx.save();ctx.rotate(angle);rect(17,-6,27,12,'#dce6ed',4);rect(33,-4,12,8,'#ffd46b',2);ctx.restore();}
 if(shield>0){ctx.strokeStyle='#8ecfff';ctx.lineWidth=3;ctx.fillStyle='#6fcaff25';ctx.beginPath();ctx.arc(0,-3,35,0,7);ctx.fill();ctx.stroke();text('▰'.repeat(shield),0,-46,11,'#8ecfff','center');}
 ctx.restore();
}
function car(x,y,color,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-29,-40,58,90,'#0005',14);rect(-30,-26,11,22,'#0c1021',3);rect(19,-26,11,22,'#0c1021',3);rect(-30,23,11,22,'#0c1021',3);rect(19,23,11,22,'#0c1021',3);rect(-22,-44,44,90,color,10);rect(-16,-20,32,24,'#122d48',5);rect(-4,-41,8,82,'#ffffff77',2);rect(-19,-40,10,6,'#fff7c2',2);rect(9,-40,10,6,'#fff7c2',2);rect(-27,33,54,8,'#263652',2);ctx.restore();}
function arenaBackground(){
 rect(0,0,W,H,'#17283e');
 ctx.strokeStyle='#25394f';ctx.lineWidth=1;for(let x=0;x<W;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}for(let y=0;y<H;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 rect(20,55,960,500,'#1f354855',25);ctx.strokeStyle='#4a6474';ctx.lineWidth=3;ctx.strokeRect(30,65,940,480);
 ctx.strokeStyle='#5c8a8733';ctx.lineWidth=8;ctx.beginPath();ctx.arc(500,300,130,0,7);ctx.stroke();text('PE',500,325,74,'#5c8a872a','center');
 for(const x of [65,935]){rect(x-20,130,40,100,'#314e62',7);rect(x-20,130,40,6,'#b9fa6b',2);rect(x-20,390,40,100,'#314e62',7);rect(x-20,390,40,6,'#ef768c',2);}
 text('FOAM TAG TRAINING GROUNDS',500,35,13,'#7f9eb7','center');
}
function drawRace(){
 const r=race;rect(0,0,W,H,'#183b41');
 for(let i=0;i<12;i++){const y=(i*90+r.d*2)%720-80;rect(60,y,130,45,'#244d50',9);rect(810,y,130,45,'#244d50',9);rect(248,y,12,45,'#b9fa6b',2);rect(740,y,12,45,'#ef768c',2);}
 rect(275,0,450,H,'#26364d');rect(280,0,5,H,'#90a9bb');rect(715,0,5,H,'#90a9bb');
 for(let i=0;i<12;i++){let y=(i*90+r.d*2)%720-90;rect(420,y,5,44,'#788da0');rect(575,y,5,44,'#788da0');}
 const fy=455-(1800-r.d)*2;if(fy>-40&&fy<620){for(let i=0;i<14;i++)for(let j=0;j<2;j++)rect(285+i*31,fy+j*16,31,16,(i+j)%2?'#fff':'#152139');}
 r.stars.forEach(o=>{if(!o.hit)text('★',o.x,455-(o.d-r.d)*2+8,31,'#b9fa6b','center');});
 r.obstacles.forEach(o=>{if(o.hit)return;const y=455-(o.d-r.d)*2;ctx.fillStyle='#ffad61';ctx.beginPath();ctx.moveTo(o.x,y-18);ctx.lineTo(o.x-16,y+14);ctx.lineTo(o.x+16,y+14);ctx.fill();rect(o.x-9,y,18,5,'#fff2dd',1);});
 r.rivals.forEach(v=>car(v.x,455-(v.d-r.d)*2,'#f26c85',.85));
 if(keys.has('Space')&&r.boost>0){rect(r.x-12,495,9,20+Math.random()*25,'#b9fa6b',4);rect(r.x+3,495,9,20+Math.random()*25,'#7deaff',4);}
 if(!r.hit||Math.floor(r.hit*20)%2===0)car(r.x,455,'#7ce7e1',.9);
 rect(30,22,180,70,'#101b30dd',10);text('BOOST / SPACE',45,46,12,'#aac2d2');rect(45,60,150,10,'#35455c',5);rect(45,60,r.boost*1.5,10,'#b9fa6b',5);
 text('GRAB ★ TO REFILL',790,45,12,'#b9fa6b');text('DODGE THE CONES',790,67,12,'#b4c5d4');
}
function drawDance(){
 const d=dance;rect(0,0,W,H,'#18172e');
 const beat=(Math.sin(d.time*9)+1)/2;
 for(let i=0;i<6;i++){
  const x=100+i*160;ctx.fillStyle=i%2?'#7ce7e112':'#d792ff12';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x-140,460);ctx.lineTo(x+140,460);ctx.fill();
  ninja(x,190+Math.sin(d.time*6+i)*5,i%2?'#ec6985':'#b79afb',0,0,0,false);
 }
 rect(100,255,800,210,'#324355',24);rect(115,270,770,180,'#203449',20);
 for(let row=0;row<3;row++)for(let col=0;col<10;col++)rect(130+col*75,280+row*52,67,43,(row+col+Math.floor(d.time*3))%3===0?'#5d527e':'#2d5961',5);
 text('FREESTYLE / EVERY NINJA WELCOME',500,38,17,'#b9fa6b','center');
 const x=500+d.balance*95,y=350;
 ctx.save();ctx.translate(x,y);
 if(d.fall>0){ctx.translate(0,Math.min(40,d.fall*40));ctx.rotate(Math.sign(d.balance)*Math.min(Math.PI/2,d.fall*3));}
 else{ctx.translate(0,-beat*8);ctx.rotate(d.balance*.65);}
 const pose=d.poseTime>0?d.pose:'Groove',phase=d.time*12;
 if(pose==='Ninja spin'&&d.poseTime>0)ctx.scale(.35+.65*Math.abs(Math.cos(d.poseTime*12)),1);
 if(pose==='Moonwalk')ctx.translate(Math.sin(phase)*18,0);
 // Jointed arms and legs keep each move playful and visibly different.
 ctx.strokeStyle='#7ce7e1';ctx.lineWidth=14;ctx.lineCap='round';
 const arm=pose==='Crane pose'?-55:Math.sin(phase)*20-10;
 for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*20,-25);ctx.lineTo(side*43,-30+arm);ctx.lineTo(side*58,-15+arm);ctx.stroke();}
 ctx.strokeStyle='#101b30';
 for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*11,0);ctx.lineTo(side*20,20+(pose==='Crane pose'&&side===1?-27:Math.sin(phase+side)*8));ctx.lineTo(side*28,40+(pose==='Crane pose'&&side===1?-45:0));ctx.stroke();}
 rect(-23,-43,46,51,'#7ce7e1',12);rect(-23,-4,46,8,'#ffd46b',2);rect(-25,-79,50,43,'#7ce7e1',17);rect(-21,-66,42,15,'#101b30',4);rect(-13,-61,7,5,'#fff',2);rect(6,-61,7,5,'#fff',2);rect(21,-76,28,7,'#7ce7e1',2);
 ctx.restore();
 text(d.fall>0?'Soft landing!':pose,x,230,24,'#fff','center');
 if(d.combo>1)text(`COMBO ×${d.combo}`,x,260,14,'#b9fa6b','center');
 rect(270,476,460,65,'#101b30ee',12);text('LEAN LEFT  ←     KEEP BALANCED     →  LEAN RIGHT',500,495,12,'#c8d5e5','center');
 rect(300,509,400,12,'#ef849b',6);rect(370,509,260,12,'#b9fa6b',4);rect(496+clamp(d.balance,-1,1)*195,503,8,24,'#fff',3);
 text('TAP SPACE / MOVE · UP: CRANE · DOWN: MOONWALK · CENTRE: SPIN',500,566,12,'#b9cbe1','center');
}
function draw(){
 ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*8,(Math.random()-.5)*8);
 if(state==='dance'||state==='danceResult')drawDance();
 else if(state==='race'||state==='result'&&race&&mode.textContent.startsWith('NEON'))drawRace();
 else{arenaBackground();if(state==='battle'||state==='result'&&player){
 enemies.forEach(e=>ninja(e.x,e.y,'#ec6985',Math.atan2(player.y-e.y,player.x-e.x),e.shield,e.flash));
 if(player.inv<=0||Math.floor(player.inv*15)%2===0)ninja(player.x,player.y,'#72e4de',player.face);
 shots.forEach(s=>{ctx.fillStyle=s.team?'#ffb2cc':'#b9fa6b';ctx.beginPath();ctx.arc(s.x,s.y,s.team?7:5,0,7);ctx.fill();});
 text('HOLD SPACE TO AUTO-AIM & FIRE',500,571,11,'#96b8c9','center');
 }else{ninja(785,270,'#72e4de',-.6);ctx.save();ctx.translate(780,425);ctx.rotate(-.3);car(0,0,customCarReady()?'#b9fa6b':'#7891a2',1.4);ctx.restore();text(customCarReady()?'YOUR CUSTOM CAR':'YOUR STARTER CAR',785,535,12,'#83a0ba','center');}}
 sparks.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);rect(p.x,p.y,5,5,p.color,2);});ctx.globalAlpha=1;ctx.restore();
}
function frame(t){let dt=Math.min((t-last)/1000||0,.035);last=t;shake=Math.max(0,shake-dt);
 if(!document.hidden){if(state==='battle')updateBattle(dt);if(state==='race')updateRace(dt);if(state==='dance')updateDance(dt);sparks.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});sparks=sparks.filter(p=>p.life>0);if(state!=='multiplayer')draw();}requestAnimationFrame(frame);}
const controlCodes=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','KeyJ','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if((state==='battle'||state==='race'||state==='dance'||state==='multiplayer'&&overlay.hidden)&&controlCodes.includes(e.code)){e.preventDefault();keys.add(e.code);}});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',resetControls);document.addEventListener('visibilitychange',()=>{resetControls();last=performance.now();});
const pointers=new Map();
function resetStick(){joystick.x=0;joystick.y=0;joystick.pointer=null;knob.style.transform='translate(0px, 0px)';stick.classList.remove('active');}
function resetControls(){keys.clear();pointers.clear();resetStick();}
function dragStick(e){
 if(e.pointerId!==joystick.pointer)return;
 const bounds=stick.getBoundingClientRect(),radius=bounds.width*.32;
 const dx=e.clientX-(bounds.left+bounds.width/2),dy=e.clientY-(bounds.top+bounds.height/2);
 const length=Math.hypot(dx,dy),travel=Math.min(length,radius),scale=length?travel/length:0;
 knob.style.transform=`translate(${dx*scale}px, ${dy*scale}px)`;
 const strength=Math.max(0,(travel/radius-.12)/.88);
 joystick.x=length?dx/length*strength:0;joystick.y=length?dy/length*strength:0;
}
stick.addEventListener('pointerdown',e=>{
 if(joystick.pointer!==null||!(state==='battle'||state==='race'||state==='dance'||state==='multiplayer'))return;
 e.preventDefault();joystick.pointer=e.pointerId;stick.setPointerCapture(e.pointerId);stick.classList.add('active');dragStick(e);
});
stick.addEventListener('pointermove',dragStick);
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId===joystick.pointer)resetStick();});
touch.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.key);keys.add(b.dataset.key);});const release=e=>{const key=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(![...pointers.values()].includes(key))keys.delete(key);};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);});
home.onclick=()=>state==='multiplayer'?window.PrimeMultiplayer?.leave():garage('Adventure paused at the garage. Your earned coins are safe. Start a fresh battle or race whenever you’re ready.');
const gameShell=document.querySelector('.game-shell'), fullscreenButton=document.querySelector('#fullscreen');
const screenMessage=document.querySelector('#screen-message');
let expanded=false;
function fullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement;}
function syncFullscreen(){
 const active=expanded||fullscreenElement()===gameShell;
 gameShell.classList.toggle('fullscreen-layout',active);
 document.body.classList.toggle('game-expanded',active);
 fullscreenButton.textContent=active?'Exit fullscreen':'Fullscreen';
 fullscreenButton.setAttribute('aria-pressed',String(active));
 resetControls();
}
fullscreenButton.onclick=async()=>{
 fullscreenButton.disabled=true;screenMessage.hidden=true;resetControls();
 try{
  if(expanded){expanded=false;syncFullscreen();}
  else if(fullscreenElement()===gameShell){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   await exit.call(document);
  }else{
   const enter=gameShell.requestFullscreen||gameShell.webkitRequestFullscreen;
   if(enter&&document.fullscreenEnabled!==false){await enter.call(gameShell);}
   else{expanded=true;}
  }
 }catch{
  screenMessage.textContent='Fullscreen could not open. Please try the Fullscreen button again.';
  screenMessage.hidden=false;
 }finally{syncFullscreen();fullscreenButton.disabled=false;}
};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncFullscreen);
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&expanded){expanded=false;syncFullscreen();}});
window.PrimeSolo={
 suspend(){state='multiplayer';resetControls();overlay.hidden=true;touch.hidden=true;home.hidden=false;},
 resume:garage,
 input(){return {...moveInput(),action:keys.has('Space')||keys.has('KeyJ'),dash:keys.has('Shift')||keys.has('ShiftLeft')||keys.has('ShiftRight')};},
 touchInput(){return {...joystick,action:pointers.size>0&&[...pointers.values()].includes('Space'),dash:[...pointers.values()].includes('Shift')};},
 controls(kind){begin('multiplayer');touch.querySelector('.fire').textContent=kind==='race'?'BOOST':kind==='dance'?'MOVE':'FIRE';touch.querySelector('[data-key="Shift"]').hidden=kind!=='battle';},
 clear:resetControls,
 reward(id,coins){if(typeof id!=='string'||id.length>=100||profile.rewards.includes(id)||!Number.isFinite(coins)||coins<0||coins>240)return;profile.rewards.push(id);profile.rewards=profile.rewards.slice(-100);profile.coins+=Math.floor(coins);save();},
 render:{ctx,canvas,ninja,car,rect,text,arenaBackground}
};
save();garage();requestAnimationFrame(frame);
})();
