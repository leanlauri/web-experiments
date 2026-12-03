// This simulation runs unchanged on the local device and in a Cloudflare room.
export const MODES=['battle','race','dance'];
export const COLORS=['#79e5df','#c6a0ff','#ffd46b','#99ef8e'];
export const DT=1/20;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function cleanInput(value){
 const number=n=>typeof n==='number'&&Number.isFinite(n)?clamp(n,-1,1):0;
 let x=number(value?.x),y=number(value?.y),length=Math.max(1,Math.hypot(x,y));
 return {x:x/length,y:y/length,action:value?.action===true,dash:value?.dash===true};
}
export function makeMatch(mode,roster,id='local'){
 if(!MODES.includes(mode)||roster.length<1||roster.length>4)throw new Error('Invalid match');
 const players=roster.map((r,i)=>({id:r.id,slot:r.slot??i,color:COLORS[r.slot??i],connected:true,input:cleanInput({}),
  x:mode==='battle'?220+i*180:500,y:420,hp:6,inv:1,cool:0,dash:0,face:-Math.PI/2,score:0,coins:0,
  d:0,speed:0,boost:100,hit:0,finish:null,balance:.08,velocity:0,tip:0,fallen:false,held:false,pose:'Groove',poseTime:0,combo:0,lastMove:''}));
 const s={id,mode,phase:'countdown',countdown:3,time:0,players,enemies:[],shots:[],wave:1,tags:0,firstFinish:null,reason:'',track:[]};
 if(mode==='battle')spawnWave(s);
 // Shared fixed course: each racer gets the same cones and boost stars.
 for(let i=0;i<25;i++)s.track.push({d:130+i*67,x:Math.sin(i*8.17)*.75,star:i%3===2});
 return s;
}
function spawnWave(s){
 const count=2+s.players.length+s.wave;
 s.enemies=Array.from({length:count},(_,i)=>({x:500+Math.cos(i*6.283/count)*330,y:260+Math.sin(i*6.283/count)*150,hp:3,shield:2,cool:1+i*.3,face:0}));
}
function battle(s,dt){
 const active=s.players.filter(p=>p.connected&&p.hp>0);
 for(const p of active){
  const m=p.input;p.inv=Math.max(0,p.inv-dt);p.cool-=dt;p.dash-=dt;
  if(m.dash&&p.dash<=0&&(m.x||m.y)){p.dash=1.6;p.inv=.35;}
  const speed=p.dash>1.3?600:220;
  p.x=clamp(p.x+m.x*speed*dt,40,960);p.y=clamp(p.y+m.y*speed*dt,85,535);
  const target=s.enemies.reduce((a,b)=>!a||Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?b:a,null);
  if(target)p.face=Math.atan2(target.y-p.y,target.x-p.x);
  if(m.action&&p.cool<=0&&target){s.shots.push({x:p.x,y:p.y,vx:Math.cos(p.face)*600,vy:Math.sin(p.face)*600,team:0,owner:p.id,life:1.6});p.cool=.23;}
 }
 for(const e of s.enemies){
  const p=active.reduce((a,b)=>!a||Math.hypot(b.x-e.x,b.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?b:a,null);if(!p)continue;
  e.face=Math.atan2(p.y-e.y,p.x-e.x);const d=Math.hypot(p.x-e.x,p.y-e.y);
  if(d>200){e.x+=Math.cos(e.face)*55*dt;e.y+=Math.sin(e.face)*55*dt;}
  e.cool-=dt;if(e.cool<=0){s.shots.push({x:e.x,y:e.y,vx:Math.cos(e.face)*210,vy:Math.sin(e.face)*210,team:1,life:4});e.cool=1.8;}
 }
 for(const b of s.shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.life<=0)continue;
  if(b.team===0){const e=s.enemies.find(e=>e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<29);
   if(e){b.life=0;if(e.shield>0)e.shield--;else{e.hp--;if(e.hp<=0){s.tags++;const p=s.players.find(p=>p.id===b.owner);if(p)p.score++;}}}
  }else{const p=active.find(p=>p.inv<=0&&Math.hypot(p.x-b.x,p.y-b.y)<24);if(p){b.life=0;p.hp--;p.inv=1;}}
 }
 s.shots=s.shots.filter(b=>b.life>0&&b.x>0&&b.x<1000&&b.y>0&&b.y<580);s.enemies=s.enemies.filter(e=>e.hp>0);
 if(!s.players.some(p=>p.connected&&p.hp>0)){finish(s,'The squad needs a breather');return;}
 if(!s.enemies.length){if(s.wave===3){finish(s,'Team victory!');return;}s.wave++;for(const p of s.players)if(p.connected)p.hp=Math.min(6,p.hp+2);spawnWave(s);}
 if(s.time>=120)finish(s,'Training complete');
}
function racing(s,dt){
 for(const p of s.players){
  if(!p.connected||p.finish!==null)continue;
  const m=p.input,boost=m.action&&p.boost>0;
  p.boost=clamp(p.boost+(boost?-29:11)*dt,0,100);p.hit=Math.max(0,p.hit-dt);
  p.speed+=((boost?142:100)-p.speed)*dt*2;p.x=clamp(p.x+m.x*310*dt,40,960);
  const old=p.d;p.d+=p.speed*dt;
  for(const o of s.track){if(o.d>old&&o.d<=p.d&&Math.abs(p.x-(500+o.x*420))<95){if(o.star)p.boost=Math.min(100,p.boost+35);else{p.speed*=.45;p.hit=.35;}}}
  if(p.d>=1800){p.d=1800;p.finish=s.time;if(s.firstFinish===null)s.firstFinish=s.time;}
 }
 if(s.players.every(p=>!p.connected||p.finish!==null)||s.time>=90||s.firstFinish!==null&&s.time-s.firstFinish>=12)finish(s,'Across the finish line!');
}
function dancing(s,dt){
 for(const p of s.players){
  if(!p.connected||p.fallen)continue;
  const m=p.input;p.cool=Math.max(0,p.cool-dt);p.poseTime=Math.max(0,p.poseTime-dt);
  if(m.action&&!p.held&&p.cool<=0){
   const move=m.y<-.35?'Crane pose':m.y>.35?'Moonwalk':'Ninja spin',steady=Math.abs(p.balance)<.65;
   p.combo=steady?Math.min(5,move!==p.lastMove?p.combo+1:1):0;p.score+=steady?20+p.combo*10:5;
   p.pose=move;p.lastMove=move;p.poseTime=.8;p.cool=.6;p.velocity+=(p.balance<0?-1:1)*(steady?.04:.12);
  }
  p.held=m.action;p.velocity+=(.08+Math.sin(s.time*1.7)*.06+p.balance*.12+m.x*1.8-p.velocity*2.4)*dt;
  p.balance=clamp(p.balance+p.velocity*dt,-1.12,1.12);p.tip=Math.abs(p.balance)>=1?p.tip+dt:0;
  if(p.tip>=.9){p.fallen=true;p.finish=s.time;}
 }
 if(s.time>=30||s.players.every(p=>!p.connected||p.fallen))finish(s,'Freestyle prizes!');
}
export function finish(s,reason){
 if(s.phase==='finished')return;
 s.phase='finished';s.reason=reason;
 if(s.mode==='race'){
  const ranked=[...s.players].sort((a,b)=>(b.connected-a.connected)||(a.finish??Infinity)-(b.finish??Infinity)||b.d-a.d||a.slot-b.slot);
  ranked.forEach((p,i)=>{p.rank=i+1;p.coins=p.connected?[180,120,90,60][i]:0;});
 }else for(const p of s.players){p.coins=p.connected?(s.mode==='battle'?Math.min(240,s.tags*5+(reason==='Team victory!'?90:0)):Math.min(240,Math.floor(p.finish??s.time)*2+Math.floor(p.score/8)+(!p.fallen&&s.time>=30?60:0))):0;}
}
export function step(s,inputs,dt=DT){
 if(s.phase==='finished')return s;
 dt=clamp(dt,0,DT); // No client clock or input can speed up an online match.
 for(const p of s.players)p.input=cleanInput(inputs[p.id]);
 if(s.phase==='countdown'){s.countdown=Math.max(0,s.countdown-dt);if(s.countdown<=.00001)s.phase='playing';return s;}
 s.time+=dt;
 if(!s.players.some(p=>p.connected)){finish(s,'Everyone left');return s;}
 if(s.mode==='battle')battle(s,dt);else if(s.mode==='race')racing(s,dt);else dancing(s,dt);
 return s;
}
