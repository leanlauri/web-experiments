import { DurableObject } from 'cloudflare:workers';
import { makeMatch,step,cleanInput,MODES,DT } from '../../public/multiplayer-engine.js';

const json=(body,status=200)=>Response.json(body,{status,headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}});
const roomCode=()=>crypto.randomUUID().replaceAll('-','').slice(0,8).toUpperCase();
const validCode=code=>/^[A-F0-9]{8}$/.test(code||'');
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/health')return json({ok:true,service:'prime-empire',version:1});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
  if(url.pathname==='/api/rooms'){
   if(request.method!=='POST')return json({error:'Use POST'},405);
   if(Number(request.headers.get('Content-Length'))>1024)return json({error:'Request too large'},413);
   return env.MATCHMAKER.get(env.MATCHMAKER.idFromName('lobbies-v1')).fetch(request);
  }
  const match=url.pathname.match(/^\/connect\/([A-F0-9]{8})$/);
  if(match){
   if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
   return env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);
  }
  if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/connect/'))return json({error:'Not found'},404);
  return env.ASSETS.fetch(request);
 }
};

export class Matchmaker extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.limits=new Map();this.queue=Promise.resolve();ctx.blockConcurrencyWhile(async()=>{this.rooms=await ctx.storage.get('rooms')||[];});}
 fetch(request){const next=this.queue.then(()=>this.handle(request));this.queue=next.catch(()=>{});return next;}
 async handle(request){
  const ip=request.headers.get('CF-Connecting-IP')||'local';const now=Date.now();
  const rate=this.limits.get(ip);if(rate&&rate.until>now&&rate.n>=20)return json({error:'Too many room requests. Please wait a minute.'},429);
  this.limits.set(ip,rate&&rate.until>now?{...rate,n:rate.n+1}:{n:1,until:now+60000});
  if(this.limits.size>1000)for(const [key,value]of this.limits)if(value.until<now)this.limits.delete(key);
  let data;try{const raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);data=JSON.parse(raw);}catch{return json({error:'Invalid request'},400);}
  if(!data||typeof data!=='object'||!MODES.includes(data.mode)||!['create','join','quick'].includes(data.action))return json({error:'Choose a game and room action'},400);
  if(data.action==='join'&&!validCode(data.code))return json({error:'Enter an 8-character room code'},400);
  this.rooms=this.rooms.filter(r=>r.expires>now);
  let codes=data.action==='join'?[data.code]:data.action==='quick'?this.rooms.filter(r=>r.mode===data.mode).map(r=>r.code):[];
  for(const code of codes){const response=await this.reserve(code,data.mode,false,false);if(response.ok)return response;if(data.action==='join')return response;this.rooms=this.rooms.filter(r=>r.code!==code);}
  if(this.rooms.length>=200)return json({error:'The lobby is busy. Try again shortly.'},503);
  const code=roomCode(),response=await this.reserve(code,data.mode,true,data.action==='quick');
  if(response.ok&&data.action==='quick')this.rooms.push({code,mode:data.mode,expires:now+5*60000});
  await this.ctx.storage.put('rooms',this.rooms);
  return response;
 }
 async reserve(code,mode,create,isPublic){
  const room=this.env.ROOMS.get(this.env.ROOMS.idFromName(code));
  return room.fetch(new Request('https://room/reserve',{method:'POST',body:JSON.stringify({code,mode,create,isPublic})}));
 }
}

export class GameRoom extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);this.members=new Map();this.game=null;this.timer=null;this.room=null;this.last=Date.now();
  ctx.blockConcurrencyWhile(async()=>{
   const saved=await ctx.storage.get('lobby');this.room=saved?.room||null;this.game=saved?.game||null;this.recovered=!!saved?.inProgress;
   for(const m of saved?.members||[])if(m.expires>Date.now())this.members.set(m.token,{...m,ws:null,input:cleanInput({}),lastInput:0,seen:Date.now()});
   for(const ws of ctx.getWebSockets()){
    const m=ws.deserializeAttachment();if(m){this.members.set(m.token,{...m,ws,input:cleanInput({}),lastInput:0,seen:Date.now()});}
   }
  });
 }
 prune(){
  for(const [token,m]of this.members){if(!m.ws&&m.expires<Date.now())this.members.delete(token);}
 }
 host(){return [...this.members.values()].filter(m=>m.ws).sort((a,b)=>a.slot-b.slot)[0]?.id||null;}
 roster(){return [...this.members.values()].sort((a,b)=>a.slot-b.slot).map(m=>({id:m.id,slot:m.slot,connected:!!m.ws}));}
 async persist(){await this.ctx.storage.put('lobby',{room:this.room,game:this.game?.phase==='finished'?this.game:null,inProgress:!!this.game&&this.game.phase!=='finished',members:[...this.members.values()].map(({token,id,slot,expires})=>({token,id,slot,expires}))});}
 send(ws,data){try{ws.send(JSON.stringify(data));}catch{/* Close callback removes dead sockets. */}}
 broadcast(data){for(const m of this.members.values())if(m.ws)this.send(m.ws,data);}
 lobby(){this.broadcast({type:'lobby',code:this.room.code,mode:this.room.mode,host:this.host(),players:this.roster(),phase:this.game?'playing':'waiting'});}
 async fetch(request){
  const url=new URL(request.url);this.prune();
  if(url.pathname==='/reserve'){
   const {code,mode,create,isPublic}=await request.json();
   if(!this.room){if(!create)return json({error:'That room was not found'},404);this.room={code,mode,isPublic,created:Date.now()};}
   if(this.room.mode!==mode)return json({error:`This room is playing ${this.room.mode}. Select that activity first.`},409);
   if(this.game)return json({error:'That match has already started'},409);
   if(this.members.size>=4)return json({error:'That room already has four players'},409);
   const used=new Set([...this.members.values()].map(m=>m.slot));let slot=0;while(used.has(slot))slot++;
   const token=crypto.randomUUID(),m={id:crypto.randomUUID(),token,slot,ws:null,input:cleanInput({}),lastInput:0,seen:Date.now(),expires:Date.now()+20000};
   this.members.set(token,m);await this.persist();await this.ctx.storage.setAlarm(Date.now()+30000);
   return json({code:this.room.code,token,id:m.id,mode:this.room.mode,wsPath:`/connect/${this.room.code}?token=${token}`});
  }
  const token=url.searchParams.get('token'),m=this.members.get(token);
  if(!m)return json({error:'Room access expired. Join again.'},403);
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);
  if(m.ws){try{m.ws.close(4001,'Connection replaced');}catch{}}
  m.ws=server;m.seen=Date.now();m.expires=Date.now()+20000;m.input=cleanInput({});
  server.serializeAttachment({token:m.token,id:m.id,slot:m.slot,expires:m.expires});this.ctx.acceptWebSocket(server);
  if(this.game){const p=this.game.players.find(p=>p.id===m.id);if(p)p.connected=true;}
  this.send(server,{type:'welcome',id:m.id,slot:m.slot,code:this.room.code});this.lobby();
  if(this.game)this.send(server,{type:'state',game:this.game});
  await this.persist();await this.ctx.storage.setAlarm(Date.now()+30000);
  return new Response(null,{status:101,webSocket:client});
 }
 async webSocketMessage(ws,message){
  const a=ws.deserializeAttachment(),m=a&&this.members.get(a.token);if(!m||m.ws!==ws)return;
  if(typeof message!=='string'||message.length>1024){ws.close(1009,'Message too large');return;}
  const now=Date.now();m.seen=now;
  if(message==='ping'){this.send(ws,{type:'pong'});if(this.recovered){this.recovered=false;this.lobby();if(this.game)this.broadcast({type:'state',game:this.game});}return;}
  let data;try{data=JSON.parse(message);}catch{return;}if(!data||typeof data!=='object')return;
  if(m.window&&now-m.window<1000){if(++m.messages>80){ws.close(1008,'Too many messages');return;}}else{m.window=now;m.messages=1;}
  if(data.type==='input'){m.input=cleanInput(data.input);m.lastInput=now;return;}
  if(data.type==='start'){
   if(this.host()!==m.id){this.send(ws,{type:'error',message:'Only the host can start the match.'});return;}
   if(this.game)return;
   const players=this.roster().filter(p=>p.connected);
   if(players.length<2){this.send(ws,{type:'error',message:'Wait for at least two players.'});return;}
   // Remove expired invitations so only the connected squad is in this match.
   for(const [token,p]of this.members)if(!p.ws)this.members.delete(token);
   this.recovered=false;this.game=makeMatch(this.room.mode,players,crypto.randomUUID());
   this.broadcast({type:'state',game:this.game});this.last=Date.now();
   this.timer=setInterval(()=>this.tick(),DT*1000);this.lobby();await this.persist();return;
  }
  if(data.type==='rematch'&&this.host()===m.id&&this.game?.phase==='finished'){
   clearInterval(this.timer);this.timer=null;this.game=null;this.prune();this.lobby();await this.persist();return;
  }
  if(data.type==='leave'){this.drop(ws,true);try{ws.close(1000,'Left room');}catch{}await this.persist();}
 }
 tick(){
  if(!this.game)return;
  const now=Date.now();this.prune();
  for(const m of this.members.values())if(m.ws&&now-m.seen>35000){const ws=m.ws;this.drop(ws,false);try{ws.close(4000,'Connection timed out');}catch{}}
  for(const p of this.game.players)p.connected=[...this.members.values()].some(m=>m.id===p.id&&m.ws);
  // Pause briefly if the entire squad is reconnecting.
  if(!this.game.players.some(p=>p.connected)&&this.members.size){return;}
  const inputs={};for(const m of this.members.values())inputs[m.id]=m.ws&&now-m.lastInput<300?m.input:cleanInput({});
  step(this.game,inputs,DT);this.broadcast({type:'state',game:this.game});
  if(this.game.phase==='finished'){clearInterval(this.timer);this.timer=null;this.ctx.waitUntil(this.persist());}
 }
 drop(ws,leave){
  const a=ws.deserializeAttachment(),m=a&&this.members.get(a.token);if(!m||m.ws!==ws)return;
  m.ws=null;m.expires=Date.now()+(leave?0:20000);m.input=cleanInput({});
  if(leave)this.members.delete(m.token);
  const p=this.game?.players.find(p=>p.id===m.id);if(p)p.connected=false;
  this.lobby();
 }
 async webSocketClose(ws){this.drop(ws,false);await this.persist();await this.ctx.storage.setAlarm(Date.now()+30000);}
 async webSocketError(ws){await this.webSocketClose(ws);}
 async alarm(){
  this.prune();const now=Date.now();
  for(const m of this.members.values())if(m.ws&&now-m.seen>35000){const ws=m.ws;this.drop(ws,false);try{ws.close(4000,'Connection timed out');}catch{}}
  if(![...this.members.values()].some(m=>m.ws)&&this.members.size===0){clearInterval(this.timer);this.timer=null;this.game=null;this.room=null;await this.ctx.storage.deleteAll();return;}
  await this.persist();await this.ctx.storage.setAlarm(now+30000);
 }
}
