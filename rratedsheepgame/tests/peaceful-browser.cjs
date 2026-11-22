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
    await page.goto("http://localhost/web-experiments/rratedsheepgame/");
    await page.waitForFunction(() => window.sheepGame);
    assert.equal(
      (await page.evaluate(() => sheepGame.getState())).peaceful,
      false,
    );
    await page.locator("#menu-button").tap();
    const toggle = page.locator("#peaceful-button");
    await toggle.tap();
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    assert.equal(
      (await page.evaluate(() => sheepGame.getState())).peaceful,
      true,
    );
    await page.reload();
    await page.waitForFunction(() => window.sheepGame);
    assert.equal(
      (await page.evaluate(() => sheepGame.getState())).peaceful,
      true,
    );
    await page.keyboard.press("Escape");
    await page.locator("#peaceful-button").focus();
    await page.keyboard.press("Enter");
    assert.equal(
      (await page.evaluate(() => sheepGame.getState())).peaceful,
      false,
    );
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    assert.deepEqual(errors, []);
    console.log(
      "PASS: touch and keyboard menu cheat, pressed state, saved preference and disabling after reload.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
