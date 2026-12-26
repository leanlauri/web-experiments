# Buttie RP

[Play Buttie RP](https://webexperiments.createdinformed.com/buttie-rp/)

Play as Buttie, the rainbow plush. Find your twin Butko and your friends Zip, Snorlax, William and Ferendina among the mushroom cottages. Running fills the stink meter. Friends who smell you run away. Fart to drop the meter by 55 points or poop to empty it. A pink heart means a friend is coming back.

## Your cottage

Your Buddy number matches the sign on your mushroom cottage. It stays yours until you leave that village. Walk up to the door or tap **My door**, then press **R** or tap **Enter home**. You keep your hat and your stink meter. Each of the eight players has a separate interior.

Walk up to the bed to nap or sit on the sofa in the living room. In the kitchen, eating a taco adds 35 stink points. The toilet and bubble bath both clear the meter. Move to finish an activity early. Walk to the mat or tap **Go outside** to return to the village.

## Run locally

Use Node.js 24 and npm. From this directory run `npm ci`, then `npm run dev`. Open the Vite URL (usually <http://127.0.0.1:5173/>). This starts the front end and a local Cloudflare Worker on port 8806. Local Practise also works with just `npm run dev:client`.

- **Quick Play** fills open public villages, up to eight people each.
- **Private Match** lets you create a room or join with a six-character code. Tap the code during play to copy it. The room closes when the last player leaves.
- **Local Practise** runs the village simulation in your browser. The menu pauses this mode. Online villages continue while the menu is open.
- **Dress up** lets you turn Buttie and try on the Bat’s Gut hat. Your hat and mute choices stay on this device.

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Run | WASD or arrows | Left stick |
| Turn | Q and E | Drag to look, then move |
| Look around | Drag the scene | Drag the scene |
| Enter, use furniture or go out | R | Tap the action prompt |
| Jump | Space | Jump |
| Fart | F | Fart |
| Poop | P | Poop |
| Toggle hat | H | Hat |
| Menu | Escape | Pause button |

## Cloudflare

`npm run deploy` builds the Vite client and publishes it together with the Worker and SQLite-backed Village Durable Object binding. Each public slot or private code maps to a separate object. The object owns the simulation and sends snapshots over WebSockets 15 times per second. Room state is ephemeral. No database or credentials are needed in the browser.

For a local production check, run `npm run build` then `npx wrangler dev --port 8807`. Open <http://127.0.0.1:8807/buttie-rp/>. Test the package without publishing with `npx wrangler deploy --dry-run`.

The Worker serves both the game and its API under `/buttie-rp/` on the Web Experiments domain. After publishing, check the [health endpoint](https://webexperiments.createdinformed.com/buttie-rp/api/health) and run `GAME_URL=https://webexperiments.createdinformed.com/buttie-rp/ npm run test:e2e`.

The repository build also copies `dist/` under `/web-experiments/buttie-rp/`. A static host alone supports Local Practise. For multiplayer, route `/buttie-rp/api/*` on the same origin to the Worker. Alternatively set `VITE_MULTIPLAYER_ORIGIN` to the Worker’s HTTPS origin when building the static client and set the Worker variable `GAME_ORIGIN` to that client’s exact origin, without a trailing slash.

## Verification and artwork

- `npm test` exercises the shared simulation.
- With the dev server running, use `npx playwright install chromium` and `npm run test:e2e`. Set `CHROME_CHANNEL=chrome` to use an installed Chrome. Set `GAME_URL` to test another local instance.
- `npm run model` regenerates `public/toys.glb` with the Sculta CLI. The exported mesh is checked into the project so builds need no modeling tools. The game adds the rainbow bands, fur, facial details, accessories and animation in Three.js.
- [Artwork prompts](model/artwork.md) record the source of the title illustration and logo.
