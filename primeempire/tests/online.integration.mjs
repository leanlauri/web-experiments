import assert from 'node:assert/strict';
import WebSocket from '../backend/node_modules/ws/wrapper.mjs';
const base=process.env.PRIME_TEST_URL||'http://127.0.0.1:8787';
const sockets=[];
async function api(action,mode='battle',code){const r=await fetch(`${base}/api/rooms`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,mode,code})});return {status:r.status,data:await r.json()};}
function connect(room){
 const url=new URL(room.wsPath,base);url.protocol=url.protocol==='https:'?'wss:':'ws:';
 const ws=new WebSocket(url),history=[];sockets.push(ws);
 ws.on('message',raw=>{let data;try{data=JSON.parse(raw.toString());}catch{return;}history.push(data);});
 ws.on('error',()=>{});
 const until=(predicate,timeout=6000)=>new Promise((resolve,reject)=>{
  const existing=history.find(predicate);if(existing){resolve(existing);return;}
  const timer=setTimeout(()=>{ws.off('message',handler);reject(new Error('Timed out waiting for room message'));},timeout);
  const handler=raw=>{let d;try{d=JSON.parse(raw.toString());}catch{return;}if(predicate(d)){clearTimeout(timer);ws.off('message',handler);resolve(d);}};
  ws.on('message',handler);
 });
 return {ws,history,until,send:d=>ws.send(JSON.stringify(d))};
}
try{
 assert.equal((await fetch(`${base}/health`)).status,200);
 const created=await api('create');assert.equal(created.status,200);const code=created.data.code;
 const peers=[connect(created.data)];await peers[0].until(m=>m.type==='welcome');
 peers[0].send({type:'start'});await peers[0].until(m=>m.type==='error'&&m.message.includes('two'));
 for(let i=0;i<3;i++){const joined=await api('join','battle',code);assert.equal(joined.status,200);peers.push(connect(joined.data));await peers.at(-1).until(m=>m.type==='welcome');}
 await peers[0].until(m=>m.type==='lobby'&&m.players.filter(p=>p.connected).length===4);
 assert.equal((await api('join','battle',code)).status,409,'Fifth player rejected');
 assert.equal((await api('join','race',code)).status,409,'Wrong activity rejected');
 peers[1].send({type:'start'});await peers[1].until(m=>m.type==='error'&&m.message.includes('host'));
 peers[0].send({type:'start'});
 const initial=await peers[0].until(m=>m.type==='state');assert.equal(initial.game.players.length,4);
 const host=initial.game.players[0].id;
 await peers[1].until(m=>m.type==='state'&&m.game.id===initial.game.id);
 peers[0].send({type:'state',game:{phase:'finished',coins:999999}});
 peers[0].send({type:'input',input:{x:99999,action:true,score:99999}});
 const running=await peers[0].until(m=>m.type==='state'&&m.game.phase==='playing'&&m.game.time>.1);
 assert.equal(running.game.phase,'playing');assert.ok(running.game.players.every(p=>p.coins===0));
 assert.ok(Math.abs(running.game.players[0].input.x)<=1);
 await peers[1].until(m=>m.type==='state'&&m.game.time===running.game.time);
 peers[0].ws.close();await peers[1].until(m=>m.type==='lobby'&&m.host!==host&&m.players.some(p=>p.id===host&&!p.connected));
 const reconnected=connect(created.data);await reconnected.until(m=>m.type==='welcome');
 const resumed=await reconnected.until(m=>m.type==='state');assert.equal(resumed.game.id,initial.game.id);
 assert.equal(resumed.game.players.find(p=>p.id===host).connected,true);
 assert.equal((await api('join','battle',code)).status,409,'Cannot join a running match');
 const invalid=await api('join','battle','INVALID');assert.equal(invalid.status,400);
 const quick=await Promise.all(Array.from({length:4},()=>api('quick','race')));
 assert.ok(quick.every(r=>r.status===200));assert.equal(new Set(quick.map(r=>r.data.code)).size,1,'Concurrent quick matches share a room');
 const overflow=await api('quick','race');assert.equal(overflow.status,200);assert.notEqual(overflow.data.code,quick[0].data.code);
 const arbitrary=new WebSocket(`${base.replace(/^http/,'ws')}/connect/${code}?token=bad`);
 await new Promise(resolve=>{arbitrary.on('unexpected-response',(_req,res)=>{assert.equal(res.statusCode,403);res.resume();arbitrary.terminate();resolve();});arbitrary.on('error',()=>{});});
 console.log('Passed real Cloudflare runtime: four clients, room capacity, mode isolation, host authorization/transfer, authoritative snapshots, input validation, reconnect, private-room tokens, concurrent matchmaking.');
}finally{for(const ws of sockets){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'leave'}));ws.close();}setTimeout(()=>{for(const ws of sockets)ws.terminate();},200).unref();}
