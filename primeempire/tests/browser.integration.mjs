import assert from 'node:assert/strict';
import {chromium} from '../backend/node_modules/playwright/index.mjs';
const base=process.env.PRIME_TEST_URL||'http://127.0.0.1:8787';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,timeout:15000,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
const errors=[];
async function pageFor(options={}){
 const context=await browser.newContext(options);const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__texts=[];const original=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText=function(value,x,y,...args){window.__texts.push({text:String(value),x,y});if(window.__texts.length>1500)window.__texts.splice(0,500);return original.call(this,value,x,y,...args);};
 });
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Local · 2–4 players'}).waitFor();return page;
}
try{
 const local=await pageFor({viewport:{width:1280,height:950}});
 await local.getByRole('button',{name:'Local · 2–4 players'}).click();await local.locator('#mp-count').selectOption('4');await local.getByRole('button',{name:'Start local game'}).click();
 await local.waitForFunction(()=>window.__texts.some(t=>t.text.includes('WAVE'))&&document.querySelector('#status').textContent.includes('Team battle'),null,{timeout:8000});
 const positions=()=>local.evaluate(()=>{const texts=window.__texts;return [1,2,3,4].map(n=>[...texts].reverse().find(t=>t.text.startsWith(`P${n} ♥`)));});
 const before=await positions();await local.keyboard.down('KeyD');await local.keyboard.down('ArrowLeft');
 await local.waitForFunction(({x1,x2})=>{const a=[...window.__texts].reverse();return a.find(t=>t.text.startsWith('P1 ♥'))?.x>x1+30&&a.find(t=>t.text.startsWith('P2 ♥'))?.x<x2-30;},{x1:before[0].x,x2:before[1].x});
 await local.keyboard.up('KeyD');await local.keyboard.up('ArrowLeft');
 await local.screenshot({path:'/tmp/primeempire-local-four.png'});
 await local.getByRole('button',{name:'Fullscreen',exact:true}).click();assert.equal(await local.locator('#fullscreen').getAttribute('aria-pressed'),'true');
 await local.getByRole('button',{name:'Exit fullscreen'}).click();await local.getByRole('button',{name:'Exit to garage'}).click();
 await local.getByRole('button',{name:'Local · 2–4 players'}).click();await local.locator('#mp-activity').selectOption('dance');await local.getByRole('button',{name:'Start local game'}).click();
 await local.waitForFunction(()=>document.querySelector('#status').textContent.includes('Freestyle dance'),null,{timeout:8000});
 await local.keyboard.press('Space');await local.keyboard.press('Enter');await local.keyboard.press('KeyU');await local.keyboard.press('Numpad0');
 await local.waitForFunction(()=>window.__texts.filter(t=>t.text.includes('30 POINTS')).length>=4);
 await local.screenshot({path:'/tmp/primeempire-dance-four.png'});await local.getByRole('button',{name:'Exit to garage'}).click();
 const peers=[];
 for(let i=0;i<4;i++){
  const p=await pageFor({viewport:{width:1150,height:900}});peers.push(p);
  await p.getByRole('button',{name:'Online · 2–4 players'}).click();await p.locator('#mp-activity').selectOption('race');
  if(i===0){await p.getByRole('button',{name:'Create private room'}).click();await p.locator('.room-code').waitFor();}
  else{await p.locator('#room-code').pressSequentially(await peers[0].locator('.room-code').textContent());await p.getByRole('button',{name:'Join room',exact:true}).click();await p.locator('.room-code').waitFor();}
 }
 await peers[0].getByRole('button',{name:'Start 4-player game'}).click();
 await Promise.all(peers.map(p=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Ninja race'),null,{timeout:8000})));
 await Promise.all(peers.map(p=>p.keyboard.down('Space')));
 await peers[0].screenshot({path:'/tmp/primeempire-online-four.png'});
 await Promise.all(peers.map(p=>p.getByText('SQUAD RESULTS',{exact:true}).waitFor({timeout:40000})));
 for(const p of peers){await p.keyboard.up('Space');assert.equal(await p.locator('.mp-roster > div').count(),4);assert.ok(Number(await p.locator('#coins').textContent())>80);}
 await peers[0].getByRole('button',{name:'Return squad to lobby'}).click();
 await peers[0].getByRole('button',{name:'Start 4-player game'}).waitFor();
 await peers[0].getByRole('button',{name:'Leave room',exact:true}).click();
 await peers[1].getByRole('button',{name:'Start 3-player game'}).waitFor();
 await Promise.all(peers.slice(1).map(p=>p.getByRole('button',{name:'Leave room',exact:true}).click()));
 const mobile=await pageFor({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await mobile.getByRole('button',{name:'Local · 2–4 players'}).click();await mobile.locator('#mp-activity').selectOption('dance');await mobile.getByRole('button',{name:'Start local game'}).click();
 await mobile.waitForFunction(()=>document.querySelector('#status').textContent.includes('Freestyle dance'),null,{timeout:8000});
 const stick=await mobile.locator('#thumbstick').boundingBox(),fire=await mobile.locator('.fire').boundingBox();
 const session=await mobile.context().newCDPSession(mobile);
 const point={id:1,x:stick.x+stick.width/2,y:stick.y+stick.height/2};
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point,{id:2,x:fire.x+fire.width/2,y:fire.y+fire.height/2}]});
 await mobile.waitForFunction(()=>window.__texts.some(t=>t.text.includes('30 POINTS')));
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await mobile.screenshot({path:'/tmp/primeempire-mobile-multiplayer.png'});
 assert.deepEqual(errors,[],'No browser runtime errors');
 console.log('Passed browser checks: 4-player local input, every dance action key, fullscreen, 4 online browsers racing to saved prizes, rematch, host migration, mobile multitouch, no runtime errors.');
}finally{await browser.close();}
