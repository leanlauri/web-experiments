# Castle Game

[Play Castle Game](https://webexperiments.createdinformed.com/castle-game/)

Explore three castles as a little knight. Bring 10 gold to the gate at Briar Keep, 20 to the gate at Emberwatch and 30 to the throne at Crownspire. You keep your gold and weapon when you change castles.

- Move with A/D or the left and right arrows. Press Space to jump.
- When a prompt appears, push up on the touchscreen thumbstick, left controller stick or D-pad to open a chest, enter the workshop or pass through an unlocked gate. Up also claims the crown. When climbing diagonally, roll the stick straight up to interact. The keyboard equivalents are W and ↑.
- On a standard controller, use the left stick or D-pad to move, A / cross to jump or confirm, X / square to attack, B / circle to go back and Start / Options to pause.
- Hold W or Up at a wall or rope to climb. Use S or Down to descend a rope or drop through a wooden walkway.
- Press F to swing your sword, or jump on a Wonkosaurus. Go left to the house and press E to craft a pop gun. F fires it. Return to the workshop to repair your armor.
- Walk through apples for three hearts and 12 seconds of faster running and higher jumps. Press E near treasure chests, gates and the throne.
- Jump over the slingshot marked with a skull. Landing in poop means restarting from the beginning. Losing your hearts lets you retry the current castle.
- Escape pauses. On a touchscreen, drag the thumbstick a little to walk or farther to run. Push up to climb or down to descend. Use the other thumb to jump or attack, and tap the prompts over the knight.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. This Vite game uses Three.js and requires WebGL 2. Sounds are synthesized in the browser.

Run `npm test` for the fixed-step simulation. With the dev server running, use `npx playwright install chromium` and `npm run test:e2e` to play through the adventure and check mobile controls. Set `CHROME_CHANNEL=chrome` to use an installed Chrome. Set `GAME_URL` to test a built or live copy.

The Sculta source is in [pieces.sculta](model/pieces.sculta). Run `npm run model` to regenerate the checked-in GLB. The [valley artwork notes](model/artwork.md) include its generation prompt.

## Publishing

`npm run build` creates a self-contained `dist/` with relative asset paths. The repository’s GitHub Pages workflow builds and publishes the game under `castle-game/` on pushes to main. The shared Cloudflare Worker serves that build on the custom domain. After the deployment succeeds, check the catalog link and run `GAME_URL=https://webexperiments.createdinformed.com/castle-game/ npm run test:e2e`.
