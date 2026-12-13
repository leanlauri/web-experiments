# Axolotl Olivia development instructions

- Keep browser-served files in `public/`. The game has no build step.
- After each completed change, run checks and then run `./finish.sh "Describe the change"` from this directory. The script deploys to local nginx, commits only this game's files, and pushes to the configured upstream. The repository's GitHub Pages workflow deploys pushes to `main`.
- Keep development files outside `public/` and keep other projects' changes out of game commits.
