# Prime Empire · Ninja & Nitro

A kid-friendly ninja adventure with foam blasters, shielded Red Vizers,
a car-building workshop, a racing circuit, and a freestyle dance challenge. No blood, real weapons,
paid coins, or external advertising.

## Play

- Choose **Play ninja battle**. Move with WASD or arrow keys, hold Space
  (or J) to auto-aim and fire, and use Shift while moving to dash.
- Pop shields, tag ninjas, and clear three waves. Tags earn 15 coins each;
  completing the battle earns another 90 coins. Running out of energy
  keeps your earnings, and each new battle restores your energy.
- Start with a free starter car and 80 coins. Race immediately, including
  with existing saves. Buy the chassis (60), wheels (70), and motor (90)
  to build a custom car; each fitted part adds speed. Upgrade blaster
  power/fire rate and car tuning up to level 5.
- In races, steer left/right, hold Space to boost, dodge cones, and collect
  stars to refill boost. First place earns 180 coins, second 100, third 60.
- On touch devices, drag the thumbstick to move or steer. A small tilt
  moves slowly; release to stop. Hold FIRE or BOOST with your other thumb,
  and use DASH during battles. Exit to garage ends the
  current run and keeps earned coins. Switching tabs releases held controls
  and pauses the simulation. The stick also resets on focus loss or scene changes.

Choose **Freestyle dance** for a 30-second balance challenge. Steer left/right
with A/D, arrows, or the thumbstick to keep the balance marker in the middle.
Tap Space, J, or MOVE to dance; release between taps. Hold up for a crane
pose, down for a moonwalk, or centre for a ninja spin. Mixing moves near the
centre builds a combo. Gentle wobble, small trick nudges, and a wide green
scoring zone make balancing forgiving. If the marker reaches the edge, you
have 0.9 seconds to lean back before tumbling. Direction hints tell you
which way to lean. Tumbles land on a soft mat. Prizes are 2 coins per full second plus
one per 8 score points, with a 60-coin completion bonus, capped at 240 coins.
Prizes are saved when the result appears; exiting mid-dance forfeits that run.

Use **Fullscreen** in the game toolbar to fill the screen. Choose **Exit
fullscreen** or press Escape to return. Browsers without the Fullscreen API
expand the game to the browser viewport instead. The game keeps its aspect
ratio, and the thumbstick and action buttons remain available.

Coins, car parts, and upgrades save automatically in local storage on this
browser. If browser storage is unavailable, you can still play for the session.

## Multiplayer: local or online

Choose **Local · 2–4 players** or **Online · 2–4 players** in the workshop.
All three activities work with 2–4 ninjas: cooperative team battles, competitive
races, and freestyle dance contests. Gear is equal in multiplayer; solo upgrades
and progress remain available in solo modes.

Local play shares one screen. Select the player count and activity, then start:

| Player | Movement | Fire / boost / dance | Dash |
| --- | --- | --- | --- |
| 1 | WASD | Space | Left Shift |
| 2 | Arrow keys | Enter | Right Shift |
| 3 | IJKL | U | O |
| 4 | Numpad 8456 | Numpad 0 | Numpad Decimal |

Gamepads work too: left stick, A to act, B to dash. Connected controllers map
in order to players 1–4. The thumbstick controls player 1 locally, or your own
ninja online. Keyboards may limit simultaneous key presses; controllers help.
Player 1 earns workshop coins on this browser; local guest prizes are shown
on the results screen without overwriting the workshop profile.

Online play offers **Quick Match**, private room creation, and an 8-character
room code to join friends. Choose the same activity as the room. The host
starts with 2–4 connected ninjas and can return the squad to the lobby for a
rematch. Everyone plays on their own device and earns their own workshop coins.
Room capacity includes invitations connecting within their 20-second window.
No chat, names, accounts, or personal details are needed. Invite links include
only room and activity, never the secret connection token.

If a connection drops, the client retries for up to 20 seconds. Disconnected
players stop moving; a connected ninja takes over as host. Closing or refreshing
the page leaves the room. Online simulations continue if a player hides the
tab, with their controls released; local games pause when the tab is hidden.
Finished-match coins are applied once, including after reconnecting. Online
match state and prizes are computed on the server, while workshop currency
remains a browser-local game save, not an account-backed currency system.

### Cloudflare backend

`backend/` contains a Cloudflare Worker with SQLite-backed Durable Objects:

- `Matchmaker` serializes quick matchmaking and assigns reservations to lobbies.
- `GameRoom` owns four player slots, WebSocket connections, the host, and the
  authoritative simulation at 20 updates per second.
- `public/multiplayer-engine.js` is the shared rules engine for local and online
  play. Clients send bounded controls, never positions, scores, or prizes.
- Waiting and finished rooms can hibernate. Finished results persist through
  hibernation. Empty rooms expire, and input stops after 300 ms without updates.
- Room creation is limited per IP, messages are bounded and rate limited, and
  random connection tokens protect individual player slots. There is no chat.

Install backend tools with `npm ci --prefix backend`. For development:

```sh
cd backend
npm run dev
```

Open `http://localhost:8787/`. Wrangler serves both the game and its local
Durable Objects backend; production credentials are unnecessary for local tests.

To publish to your Cloudflare account, authenticate with Wrangler, or provide
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` through your environment.
New Worker creation needs Workers product-level Admin access. See
[Cloudflare’s Wrangler permission guide](https://developers.cloudflare.com/workers/authorization/workers/).
Never put a token in `public/`, source control, or `online-config.js`.

```sh
bash backend/deploy.sh
```

This publishes the `prime-empire-online` Worker with both Durable Object
bindings and static game assets, checks its health, writes its **public URL**
to `public/online-config.js`, and runs the normal local Nginx deployment.
The Worker’s HTTPS URL also hosts the game for friends outside your LAN.
Local Nginx and GitHub Pages use that configured URL for online connections.
Until this deployment succeeds, local multiplayer works and online play shows
that it is still being set up. Production requires Cloudflare account access
and is subject to that account’s Workers/Durable Objects quotas and pricing.
Deploying server code interrupts active matches; players can rejoin the lobby.

Backend checks (with `npm run dev` running for the integration tests):

```sh
npm test --prefix backend
npm run test:online --prefix backend
npm run test:browser --prefix backend
```

The browser suite uses installed Chromium at `/usr/bin/chromium`, configurable
with `CHROMIUM_PATH`. Integration suites default to `http://127.0.0.1:8787`;
set `PRIME_TEST_URL` to test another deployment. They cover four simultaneous
clients, capacity, mode isolation, host authorization and migration, reconnects,
concurrent matchmaking, local inputs, touch controls, prizes, and rematches.
Tests that allocate many rooms can hit the intentional per-IP request limit.

## Development and deployment

Browser assets live in `public/`. No frontend build step or external assets are required.
The optional online backend has its own locked dependencies in `backend/`. Keep development files outside `public/`.

Run logic checks with `node tests/gameplay.cjs`. They cover shields, rewards,
purchases, saving, wave progression, racing, boost, damage protection,
analog steering, simultaneous touch controls, pointer cancellation, fullscreen,
and dance balance, moves, prizes, and soft landings
in a simulated browser environment.

After every game change:

```sh
bash ./deploy.sh
```

Open http://localhost/web-experiments/primeempire/ on this host, or
`http://<host-address>/web-experiments/primeempire/` from another device.
The script requires passwordless sudo, rsync, curl, and cmp. It synchronizes
only this project's public assets and verifies the served HTML.

The repository-wide deployment script and GitHub Pages workflow automatically
include this project's `public/` directory.
