import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeMatch,step,finish,cleanInput,DT} from '../public/multiplayer-engine.js';
const roster=Array.from({length:4},(_,slot)=>({id:`p${slot}`,slot}));
const playing=mode=>{const s=makeMatch(mode,roster);for(let i=0;i<61;i++)step(s,{});return s;};
test('only valid modes and up to four players; inputs are normalized',()=>{
 assert.throws(()=>makeMatch('unknown',roster));assert.throws(()=>makeMatch('battle',[...roster,roster[0]]));
 assert.deepEqual(cleanInput({x:Infinity,y:'1',action:'true'}),{x:0,y:0,action:false,dash:false});
 assert.ok(Math.hypot(...Object.values(cleanInput({x:1,y:1})).slice(0,2))<=1);
});
test('four independent players move without shared input; countdown blocks play',()=>{
 const s=makeMatch('battle',roster);const initial=s.players.map(p=>p.x);
 step(s,{p0:{x:1}});assert.equal(s.players[0].x,initial[0]);
 while(s.phase==='countdown')step(s,{});
 step(s,{p0:{x:1},p1:{x:-1},p2:{y:-1},p3:{y:1}});
 assert.ok(s.players[0].x>initial[0]);assert.ok(s.players[1].x<initial[1]);
 assert.ok(s.players[2].y<420);assert.ok(s.players[3].y>420);
});
test('team blasters hit shields and cannot hurt friends; victory pays each connected ninja once',()=>{
 const s=playing('battle'),p=s.players[0],friend=s.players[1];
 s.shots=[{x:friend.x,y:friend.y,vx:0,vy:0,life:1,team:0,owner:p.id}];step(s,{});assert.equal(friend.hp,6);
 s.enemies=[{x:500,y:100,hp:1,shield:1,cool:10}];
 s.shots=[{x:500,y:100,vx:0,vy:0,life:1,team:0,owner:p.id}];step(s,{});assert.equal(s.enemies[0].shield,0);
 s.shots=[{x:500,y:100,vx:0,vy:0,life:1,team:0,owner:p.id}];step(s,{});assert.equal(s.tags,1);assert.equal(s.wave,2);
 s.players[3].connected=false;s.enemies=[];step(s,{});s.enemies=[];step(s,{});
 assert.equal(s.phase,'finished');assert.ok(s.players[0].coins>=90);assert.equal(s.players[3].coins,0);
 const reward=s.players[0].coins;step(s,{});finish(s,'other');assert.equal(s.players[0].coins,reward);
});
test('server clock and movement are bounded even with forged fast or invalid input',()=>{
 const s=playing('battle'),old=s.time,x=s.players[0].x;
 step(s,{p0:{x:9999}},10000);assert.ok(s.time-old<=DT+.00001);assert.ok(s.players[0].x-x<=11.0001);
});
test('races use equal starter cars, independent boost, actual finish order and ranked prizes',()=>{
 const s=playing('race');assert.ok(s.players.every(p=>p.x===500));
 step(s,{p0:{action:true}});assert.ok(s.players[0].boost<s.players[1].boost);
 s.players[2].d=1799;s.players[2].speed=100;step(s,{});assert.notEqual(s.players[2].finish,null);
 s.players[0].d=1799;s.players[0].speed=100;step(s,{});
 s.players[1].d=1600;s.players[3].connected=false;finish(s,'finish');
 assert.equal(s.players[2].rank,1);assert.equal(s.players[2].coins,180);assert.equal(s.players[0].coins,120);assert.equal(s.players[3].coins,0);
});
test('dancers have independent balance and scoring, with forgiving controls',()=>{
 const s=playing('dance');step(s,{p0:{action:true},p1:{x:-1},p2:{y:-1,action:true}});
 assert.equal(s.players[0].score,30);assert.equal(s.players[1].score,0);assert.equal(s.players[2].pose,'Crane pose');
 const score=s.players[0].score;step(s,{p0:{action:true}});assert.equal(s.players[0].score,score);
 const t=playing('dance');for(let i=0;i<200;i++)step(t,{});assert.ok(t.players.every(p=>!p.fallen));
 t.players[0].balance=1.1;t.players[0].tip=.89;step(t,{});assert.ok(t.players[0].fallen);assert.ok(!t.players[1].fallen);
 t.time=29.99;step(t,{});assert.equal(t.phase,'finished');assert.ok(t.players[1].coins>=120);assert.ok(t.players[0].coins<120);
});
