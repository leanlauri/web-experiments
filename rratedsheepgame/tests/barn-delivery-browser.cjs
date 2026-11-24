const { chromium } = require("/home/lauri/node_modules/playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.route("http://localhost/__barn-delivery-test", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas><script type="module">import {Game} from '/web-experiments/rratedsheepgame/simulation.js';import {createWorld} from '/web-experiments/rratedsheepgame/world.js';import {HOME} from '/web-experiments/rratedsheepgame/region.js';import {initVehicleHealth} from '/web-experiments/rratedsheepgame/vehicle-damage.js';const g=new Game();g.phase='heist';g.animals=[];g.guards=[];g.updateOpponents=()=>{};g.vehicles=[initVehicleHealth({id:0,x:0,z:HOME.z+25,kind:'van',heading:-Math.PI/2,stolen:true,seats:7,disabled:0,vx:0,vz:0})];g.vehicle=0;Object.assign(g.player,{x:0,z:HOME.z+25});for(let i=0;i<28;i++){g.addAnimal('cow',0,(i%3-1)*3.2,HOME.z+65+Math.floor(i/3)*3.2);const a=g.animals.at(-1);a.following=true;if(i<6){a.boarded=0;a.x=0;a.z=HOME.z+25;}}const w=createWorld(document.querySelector('canvas'));window.fixture={advance(seconds){let entered=0,first=null;for(let i=0;i<seconds*60&&g.delivered<28;i++){g.update(1/60);entered=Math.max(entered,g.animals.filter(a=>a.barnStored).length);if(g.delivered&&!first){w.render(g);first={delivered:g.delivered,money:g.money,text:document.querySelector('.delivery-credit-layer span')?.textContent};}if(i%60===0)w.render(g);}w.render(g);return{entered,first,delivered:g.delivered,herd:g.herd.length,money:g.money,stats:w.stats()};}};w.render(g);</script>`,
      }),
    );
    await page.goto("http://localhost/__barn-delivery-test");
    await page.waitForFunction(() => window.fixture);
    const state = await page.evaluate(() => fixture.advance(90));
    assert(state.entered > 0);
    assert.deepEqual(state.first, { delivered: 1, money: 8, text: "+1" });
    assert.equal(state.delivered, 28);
    assert.equal(state.herd, 0);
    assert.equal(state.money, 224);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: deployed mobile WebGL mixed passengers and far-behind overflow herd, vehicle-aware barn navigation, stored-animal rendering and full 28-cow payout.",
      state.stats.barn,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
