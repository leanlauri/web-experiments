#!/usr/bin/env bash
set -euo pipefail
backend_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$backend_dir"
# Use Wrangler login, or supply CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
# Credentials must never be written into public assets or this repository.
npm ci --no-audit --no-fund
log_file=$(mktemp)
trap 'rm -f "$log_file"' EXIT
./node_modules/.bin/wrangler deploy 2>&1 | tee "$log_file"
PRIME_DEPLOY_URL=$(python3 - "$log_file" <<'PY'
import re, sys
from pathlib import Path
matches=re.findall(r'https://prime-empire-online\.[a-zA-Z0-9-]+\.workers\.dev',Path(sys.argv[1]).read_text())
if not matches:
    raise SystemExit('Deployment did not return a workers.dev URL. No local assets changed.')
print(matches[-1])
PY
)
export PRIME_DEPLOY_URL
curl --fail --silent --show-error "$PRIME_DEPLOY_URL/health" | python3 -c 'import json,sys; assert json.load(sys.stdin).get("service") == "prime-empire"'
node --input-type=module <<'JS'
import {writeFileSync} from 'node:fs';
const url=process.env.PRIME_DEPLOY_URL;
if(!/^https:\/\/prime-empire-online\.[a-zA-Z0-9-]+\.workers\.dev$/.test(url))throw new Error('Invalid Worker URL');
writeFileSync('../public/online-config.js',`// Public game service URL. No credentials belong in this file.\nwindow.PRIME_ONLINE_URL = ${JSON.stringify(url)};\n`);
JS
bash ../deploy.sh
printf '\nOnline game and matchmaking: %s\n' "$PRIME_DEPLOY_URL"
