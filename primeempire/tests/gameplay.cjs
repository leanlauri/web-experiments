// Run the real game logic with a lightweight DOM/canvas stand-in.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(`${__dirname}/../public/game.js`, 'utf8');
function load(stored) {
 const nodes = new Map(); const storage = new Map(stored ? [['primeempire-v1', stored]] : []);
 const context2d = new Proxy({}, {get:()=>()=>{},set:()=>true});
 function eventTarget(){const events=new Map();return {addEventListener(name,handler){if(!events.has(name))events.set(name,[]);events.get(name).push(handler);},emit(name,event={}){for(const handler of events.get(name)||[])handler(event);}};}
 function node(sel){
  if(!nodes.has(sel))nodes.set(sel,{...eventTarget(),textContent:'',innerHTML:'',hidden:false,dataset:{},style:{},setAttribute(name,value){this[name]=value;},classList:new Set(),getContext:()=>context2d,querySelector:node,querySelectorAll:()=>[],focus(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:112,height:112})});
  const n=nodes.get(sel);n.classList.remove=n.classList.delete;n.classList.toggle=function(name,force){if(force)this.add(name);else this.delete(name);};return n;
 }
 const fire=node('.fire');fire.dataset.key='Space';
 const dash=node('[data-key="Shift"]');dash.dataset.key='Shift';
 node('#touch').querySelectorAll=()=>[fire,dash];
 const sandbox={document:{body:node('body'),querySelector:node,...eventTarget(),hidden:false},window:eventTarget(),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame(){},Math,console};
 vm.createContext(sandbox);
 vm.runInContext(source.replace('save();garage();requestAnimationFrame(frame);','globalThis.test = {run: code => eval(code)};save();garage();requestAnimationFrame(frame);'),sandbox);
 return {run:sandbox.test.run,nodes,storage,sandbox};
}
const game = load(), run=game.run;
assert.equal(run('profile.coins'),80);
run('startRace()');assert.equal(run('state'),'race','Free starter car races immediately');
assert.equal(run('profile.coins'),80,'Starter car costs no coins');
run('garage()');
run("buy('chassis')");assert.equal(run('profile.coins'),20);
run("buy('motor')");assert.equal(run('profile.parts.length'),1,'Unaffordable purchase rejected');
run('startBattle()');assert.equal(run('enemies.length'),3);
run('player.inv=10; const e=enemies[0]; shots=[{x:e.x,y:e.y,vx:0,vy:0,team:0,life:1}]; updateBattle(0)');
assert.equal(run('enemies[0].shield'),1);assert.equal(run('enemies[0].hp'),3,'Shield absorbs foam');
run('enemies[0].shield=0;enemies[0].hp=1; const e=enemies[0];shots=[{x:e.x,y:e.y,vx:0,vy:0,team:0,life:1}];updateBattle(0)');
assert.equal(run('profile.coins'),35,'Tag pays 15 coins');
run('updateBattle(0)');assert.equal(run('profile.coins'),35,'Tag does not pay twice');
for(let wave=1;wave<=3;wave++){
 run('enemies=[];updateBattle(0)');
 if(wave<3)assert.equal(run('round'),wave+1);
}
assert.equal(run('state'),'result');assert.equal(run('profile.coins'),125,'Battle victory pays 90 bonus');
run('startBattle();player.hp=0;updateBattle(0)');assert.equal(run('state'),'result');assert.equal(run('profile.coins'),125,'Loss keeps earned coins');
run("profile.coins=1000;buy('wheels');buy('motor');buy('blaster');buy('engine')");
assert.equal(run('customCarReady()'),true);assert.equal(run('profile.blaster'),2);assert.equal(run('profile.engine'),2);
const restored=load(game.storage.get('primeempire-v1'));assert.equal(restored.run('customCarReady()'),true);assert.equal(restored.run('profile.coins'),670);
run('startRace();race.speed=100;race.obstacles=[{x:race.x,d:race.d,hit:false}];updateRace(0)');
assert.equal(run('race.speed'),45,'Cones slow car');
run('race.boost=10;race.stars=[{x:race.x,d:race.d,hit:false}];updateRace(0)');assert.equal(run('race.boost'),45,'Stars refill boost');
run("keys.add('Space');updateRace(.1)");assert.ok(run('race.boost')<45,'Boost consumes charge');
run('race.rivals.forEach(v=>v.d=0);race.d=1800;updateRace(0)');assert.equal(run('state'),'result');assert.equal(run('profile.coins'),850,'Race win pays 180');
run('startRace();race.rivals.forEach(v=>v.d=1900);race.d=1800;updateRace(0)');assert.equal(run('profile.coins'),910,'Third place pays 60');
run('startBattle(); keys.add("ArrowRight");player.x=957;updateBattle(.035)');assert.ok(run('player.x')<=958,'Player stays in arena');
run('player.hp=6;player.inv=0;shots=[0,1].map(()=>({x:player.x,y:player.y,vx:0,vy:0,team:1,life:1}));updateBattle(0)');assert.equal(run('player.hp'),5,'Invulnerability prevents stacked damage');
run('draw();garage();draw();startRace();draw()');
assert.equal(load('{broken').run('profile.coins'),80,'Malformed save falls back safely');
// Exercise actual pointer handlers, including simultaneous movement and fire.
const stick=game.nodes.get('#thumbstick'),fire=game.nodes.get('.fire');
const pointer=(id,x=56,y=56)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}});
run('startBattle();player.x=500;player.y=400;enemies=[]');
stick.emit('pointerdown',pointer(1,74,56));
run('updateBattle(.1)');
assert.ok(run('player.x')>500&&run('player.x')<522.5,'Partial stick tilt moves slowly');
stick.emit('pointermove',pointer(1,500,500));
assert.ok(run('Math.hypot(moveInput().x,moveInput().y)')<=1.00001,'Diagonal stick speed capped');
fire.emit('pointerdown',pointer(2));assert.equal(run("keys.has('Space')"),true,'Can fire while steering');
stick.emit('pointerdown',pointer(3,0,56));assert.equal(run('joystick.pointer'),1,'Second finger cannot steal stick');
stick.emit('pointerup',pointer(2));assert.equal(run('joystick.pointer'),1,'Other finger cannot release stick');
stick.emit('pointercancel',pointer(1));assert.equal(run('joystick.x'),0,'Cancel centers stick');
assert.equal(run("keys.has('Space')"),true,'Stick release preserves firing finger');
fire.emit('pointerup',pointer(2));assert.equal(run("keys.has('Space')"),false);
stick.emit('pointerdown',pointer(4));assert.equal(run('joystick.x'),0,'Center has a dead zone');
stick.emit('pointermove',pointer(4,112,56));game.sandbox.window.emit('blur');
assert.equal(run('joystick.x'),0,'Focus loss stops movement');
stick.emit('pointerdown',pointer(5,112,56));game.sandbox.document.emit('visibilitychange');
assert.equal(run('joystick.pointer'),null,'Tab switch releases thumbstick');
run('startRace()');assert.equal(fire.textContent,'BOOST');
stick.emit('pointerdown',pointer(6,112,56));run('updateRace(.1)');assert.ok(run('race.x')>500,'Stick steers starter car');
stick.emit('lostpointercapture',pointer(6));assert.equal(run('joystick.x'),0);
stick.emit('pointerdown',pointer(7,0,56));run('garage();startBattle()');assert.equal(run('joystick.x'),0,'Scene changes reset controls');
assert.equal(fire.textContent,'FIRE');
const legacy=load(JSON.stringify({coins:255,parts:['wheels'],blaster:3,engine:2,wins:1}));
legacy.run('startRace()');assert.equal(legacy.run('state'),'race','Existing saves get starter car');
assert.equal(legacy.run('profile.coins'),255);assert.equal(legacy.run('profile.parts[0]'),'wheels');assert.equal(legacy.run('profile.blaster'),3);
run('profile.parts=[];profile.engine=1;startRace();updateRace(.1)');const starterSpeed=run('race.speed');
run("profile.parts=['chassis','wheels','motor'];startRace();updateRace(.1)");assert.ok(run('race.speed')>starterSpeed,'Custom parts improve starter car speed');
console.log('Passed: gameplay, starter car, existing saves, analog movement, multi-touch firing, steering, dead zone, cancellation, focus loss, scene resets, car upgrades.');

// Multiplayer rewards are atomic with the wallet save and survive reconnect/reload.
const rewards=load();rewards.sandbox.window.PrimeSolo.reward('match-test',120);
assert.equal(rewards.run('profile.coins'),200);rewards.sandbox.window.PrimeSolo.reward('match-test',120);assert.equal(rewards.run('profile.coins'),200);
const savedRewards=load(rewards.storage.get('primeempire-v1'));savedRewards.sandbox.window.PrimeSolo.reward('match-test',120);assert.equal(savedRewards.run('profile.coins'),200);
rewards.sandbox.window.PrimeSolo.reward('bad',999999);assert.equal(rewards.run('profile.coins'),200);

// A full dance run with feedback steering exercises balance physics and payouts.
const dancer=load(),dr=dancer.run;
dancer.nodes.get('#dance').onclick();assert.equal(dr('state'),'danceIntro');
dancer.nodes.get('#start-dance').onclick();assert.equal(dr('state'),'dance');
assert.equal(dancer.nodes.get('.fire').textContent,'MOVE');
assert.equal(dancer.nodes.get('[data-key="Shift"]').hidden,true);
dr("keys.add('Space');updateDance(.02)");const firstScore=dr('dance.score');
dr('updateDance(.1)');assert.equal(dr('dance.score'),firstScore,'Holding MOVE cannot repeat tricks');
dr("keys.delete('Space');updateDance(.65);keys.add('ArrowUp');keys.add('Space');updateDance(.02)");
assert.equal(dr('dance.pose'),'Crane pose');assert.ok(dr('dance.combo')>1,'Mixing moves builds combo');
dr("keys.clear();updateDance(.65);keys.add('ArrowDown');keys.add('Space');updateDance(.02)");assert.equal(dr('dance.pose'),'Moonwalk');
dr('startDance()');
for(let i=0;i<1600&&dr('state')==='dance';i++){
 const correction=dr('dance.balance+dance.velocity*.7');
 dr('keys.clear()');
 if(correction>.03)dr("keys.add('ArrowLeft')");
 else if(correction<-.03)dr("keys.add('ArrowRight')");
 if(i%40<3){dr("keys.add('Space')");if(Math.floor(i/40)%3===1)dr("keys.add('ArrowUp')");else if(Math.floor(i/40)%3===2)dr("keys.add('ArrowDown')");}
 dr('updateDance(.02)');
}
assert.equal(dr('state'),'danceResult');assert.equal(dr('dance.time'),30,'Full 30-second run is achievable');
assert.ok(dr('dance.score')>100,'Controlled dancing earns score');
assert.ok(dr('profile.coins')>=140&&dr('profile.coins')<=320,'Completion prize includes bonus and respects cap');
const paidCoins=dr('profile.coins');dr('endDance(true);updateDance(1)');assert.equal(dr('profile.coins'),paidCoins,'Results cannot pay twice');
assert.equal(load(dancer.storage.get('primeempire-v1')).run('profile.coins'),paidCoins,'Dance prize persists');
dr('startDance()');for(let i=0;i<1500&&dr('state')==='dance';i++)dr('updateDance(.02)');
assert.equal(dr('state'),'danceResult');assert.ok(dr('dance.time')<30,'Uncorrected wobble causes a tumble');
assert.ok(dr('profile.coins')<paidCoins+60,'Tumble receives no finish bonus');
dr('startDance();dance.balance=1.1;dance.velocity=0;dance.tipTime=.89;updateDance(.02)');
assert.ok(dr('dance.fall')>0);assert.equal(dr('state'),'dance','Soft landing animates before results');
const beforeTumble=dr('profile.coins');dr('updateDance(1.3)');assert.equal(dr('profile.coins'),beforeTumble,'Instant tumble pays no coins');
dr('startDance()');
dancer.nodes.get('#thumbstick').emit('pointerdown',pointer(12,0,56));dr('updateDance(.1)');assert.ok(dr('dance.velocity')<0,'Touch stick balances dancer');
dancer.nodes.get('.fire').emit('pointerdown',pointer(13));dr('updateDance(.02)');assert.ok(dr('dance.score')>0,'Touch MOVE performs trick');
dr('draw();garage()');assert.equal(dr('joystick.x'),0);assert.equal(dr('keys.size'),0);
dr('startDance();dance.balance=.8;keys.add("Space");updateDance(0)');assert.equal(dr('dance.score'),5,'Off-centre tricks score less');
// Beginners can freestyle for ten seconds without constant balance corrections.
dr('startDance()');
for(let i=0;i<500;i++){dr('keys.clear()');if(i%40<3)dr("keys.add('Space')");dr('updateDance(.02)');}
assert.equal(dr('state'),'dance');assert.equal(dr('dance.fall'),0,'Gentler wobble gives beginners time');assert.ok(dr('dance.score')>0);
dr('startDance();dance.balance=.6;keys.add("Space");updateDance(0)');assert.equal(dr('dance.combo'),1,'Wider safe zone allows good tricks');
dr('startDance();dance.balance=1.01;updateDance(.1)');assert.equal(dr('dance.fall'),0,'Edge gives recovery time');
dr("keys.add('ArrowLeft')");for(let i=0;i<20;i++)dr('updateDance(.02)');
assert.ok(dr('dance.balance')<1,'Leaning back recovers from edge');assert.equal(dr('dance.tipTime'),0);assert.equal(dr('dance.fall'),0);
dr('startBattle()');assert.equal(dancer.nodes.get('.fire').textContent,'FIRE');assert.equal(dancer.nodes.get('[data-key="Shift"]').hidden,false);
console.log('Passed: dance moves, combos, full balanced run, tumbles, touch controls, prizes, save/load, single payout, scene resets.');

(async()=>{
 const g=load(),doc=g.sandbox.document,button=g.nodes.get('#fullscreen'),shell=g.nodes.get('.game-shell');
 await button.onclick();assert.equal(button['aria-pressed'],'true','Unsupported browsers expand within page');
 assert.ok(shell.classList.has('fullscreen-layout'));
 g.sandbox.window.emit('keydown',{code:'Escape'});assert.equal(button['aria-pressed'],'false','Escape exits expanded view');
 let entered=0,exited=0;
 shell.requestFullscreen=async()=>{entered++;doc.fullscreenElement=shell;doc.emit('fullscreenchange');};
 doc.exitFullscreen=async()=>{exited++;doc.fullscreenElement=null;doc.emit('fullscreenchange');};
 g.run('startRace();keys.add("Space")');
 await button.onclick();assert.equal(entered,1);assert.equal(button.textContent,'Exit fullscreen');
 assert.equal(g.run('state'),'race','Fullscreen preserves run');assert.equal(g.run('keys.size'),0,'Fullscreen releases held controls');
 await button.onclick();assert.equal(exited,1);assert.equal(button['aria-pressed'],'false');
 await button.onclick();doc.fullscreenElement=null;doc.emit('fullscreenchange');
 assert.equal(button.textContent,'Fullscreen','Native Escape updates button');assert.equal(shell.classList.has('fullscreen-layout'),false);
 shell.requestFullscreen=async()=>{throw new Error('Denied');};
 await button.onclick();assert.equal(button.disabled,false);assert.equal(button['aria-pressed'],'false');assert.equal(g.nodes.get('#screen-message').hidden,false,'Rejected request gives feedback');
 delete shell.requestFullscreen;
 shell.webkitRequestFullscreen=()=>{doc.webkitFullscreenElement=shell;doc.emit('webkitfullscreenchange');};
 delete doc.exitFullscreen;doc.webkitExitFullscreen=()=>{doc.webkitFullscreenElement=null;doc.emit('webkitfullscreenchange');};
 await button.onclick();assert.equal(button['aria-pressed'],'true');await button.onclick();assert.equal(button['aria-pressed'],'false');
 console.log('Passed: fullscreen enter/exit, external Escape, unsupported-browser fallback, rejection, prefixed API, gameplay preservation.');
})().catch(error=>{console.error(error);process.exitCode=1;});
