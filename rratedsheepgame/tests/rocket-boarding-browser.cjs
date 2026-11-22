const { chromium } = require("/home/lauri/node_modules/playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    async function ready(mobile = false, controller = false) {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1000, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(
        ({ controller }) => {
          localStorage.setItem(
            "little-pastures-moon-v1",
            JSON.stringify({
              version: 1,
              phase: "heist",
              delivered: 56,
              parts: 5,
              owned: [0],
            }),
          );
          if (controller) {
            window.testPad = {
              index: 0,
              connected: true,
              mapping: "standard",
              axes: [0, 0, 0, 0],
              buttons: Array.from({ length: 17 }, () => ({
                pressed: false,
                value: 0,
              })),
            };
            Object.defineProperty(navigator, "getGamepads", {
              value: () => [window.testPad],
            });
          }
        },
        { controller },
      );
      await page.goto("http://localhost/web-experiments/rratedsheepgame/");
      await page.waitForFunction(() => window.sheepGame);
      // Walk from the normal saved-game spawn to the finished rocket, using real controls.
      await page.keyboard.down("KeyW");
      await page.waitForFunction(
        () => sheepGame.getState().canBoardRocket,
        null,
        { timeout: 15000 },
      );
      await page.keyboard.up("KeyW");
      await page.waitForFunction(
        () => !document.querySelector("#rocket-board").hidden,
      );
      assert(
        (await page.evaluate(() => sheepGame.getState())).stats.rocket
          .boardingMarker,
      );
      return page;
    }
    const mobile = await ready(true);
    assert.equal(
      await mobile
        .locator('.touch-actions [data-action="interact"]')
        .textContent(),
      "Launch",
    );
    await mobile.locator('.touch-actions [data-action="interact"]').tap();
    await mobile.waitForFunction(() => sheepGame.getState().phase === "launch");
    await mobile.locator("#launch-countdown").waitFor({ state: "visible" });
    await mobile.waitForFunction(
      () => sheepGame.getState().stats.rocket.height > 2,
      null,
      { timeout: 15000 },
    );
    let state = await mobile.evaluate(() => sheepGame.getState());
    assert(state.rocketBoarded);
    assert(!state.stats.rocket.playerVisible);
    assert(!state.stats.rocket.boardingMarker);
    await mobile.waitForFunction(
      () => sheepGame.getState().phase === "credits",
      null,
      { timeout: 30000 },
    );
    await mobile.locator("#credits").waitFor({ state: "visible" });
    assert(
      (await mobile.evaluate(() => sheepGame.getState())).stats.rocket.orbiting,
    );
    await mobile.screenshot({ path: "/tmp/rratedsheepgame-rocket-moon.png" });
    await mobile.close();
    const keyboard = await ready();
    await keyboard.keyboard.press("KeyE");
    await keyboard.waitForFunction(
      () => sheepGame.getState().phase === "launch",
    );
    await keyboard.close();
    const pad = await ready(false, true);
    await pad.evaluate(() => {
      testPad.buttons[1] = { pressed: true, value: 1 };
    });
    await pad.waitForFunction(() => sheepGame.getState().phase === "launch");
    await pad.close();
    assert.deepEqual(errors, []);
    console.log(
      "PASS: real walk to finished pad, visible ready marker, mobile Launch, keyboard E, controller B, boarding/countdown/liftoff camera and Moon credits without console errors.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
