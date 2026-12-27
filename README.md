# Web Experiments

The experiments are linked from `index.html`. Projects with a `package.json`
are built with Vite. The others are served as static HTML.

[Buttie RP](buttie-rp/README.md) includes a Cloudflare multiplayer Worker.
The static build supports Local Practise on its own.

## Public site

[Web Experiments](https://webexperiments.createdinformed.com/) uses the GitHub
Pages workflow on pushes to `main`. The Cloudflare Worker in `scripts/pages.mjs`
serves the published Pages files on the custom domain. The more specific routes
for Axolotl Olivia and Buttie RP still go to their own multiplayer Workers.

Update `index.html` and add a matching symbol to `catalog/icons.svg` for new
projects. Use the D-pad, left stick or arrow keys to select a project and A,
cross or Enter to open it. Move up from the top row to switch collections.

Run `node --test scripts/pages.test.mjs` to check the proxy. Only changes to the
Worker or its routes need a separate deployment. From the repository root with
an authenticated Wrangler installation, run the following after pushing.

```sh
npx wrangler deploy --config wrangler.jsonc
```

Check the public root, project links and both multiplayer routes after deployment.

## Local server deployment

This machine uses Debian's Nginx service on port 80, with `/var/www/html` as
its document root. The experiments are published under `/web-experiments/`.
Nginx starts automatically at boot.

From this repository, run:

```sh
./scripts/deploy-local.sh
```

Requires Node.js 24, npm, and passwordless sudo for the publishing commands.
The script installs locked dependencies, builds every project, and assembles
only build outputs and plain HTML projects. It switches
`/var/www/html/web-experiments` to a new release only after every build passes.
Prior releases stay in `/var/www/web-experiments-releases/`.

Open <http://localhost/web-experiments/> on the server, or use the machine's
LAN address from another device. Each experiment has its own subfolder, such
as `/web-experiments/ants/`. Source edits require running the script again.

Useful server commands:

```sh
systemctl status nginx
sudo nginx -t
sudo systemctl reload nginx
```

GitHub Pages deployment is also configured in `.github/workflows/`.
