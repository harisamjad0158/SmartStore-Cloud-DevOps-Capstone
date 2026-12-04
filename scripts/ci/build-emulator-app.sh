#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

source scripts/ci/emulator-env.sh

export NEXT_TELEMETRY_DISABLED=1

test "$GOOGLE_CLOUD_PROJECT" = "demo-smartstore"

python3 <<'PY'
from pathlib import Path
import shutil

root = Path.cwd()
work = Path("/tmp/smartstore-emulator-app")

assert not work.is_symlink()

if work.exists():
    shutil.rmtree(work)

work.mkdir()

for name in ["src", "public", "config"]:
    shutil.copytree(
        root / name,
        work / name,
        ignore=shutil.ignore_patterns(
            ".env", ".env.*", "*.pem", "*.key"
        )
    )
    print(f"PASS: Copied {name}")

for name in [
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tsconfig.json",
    "postcss.config.mjs",
    "next-env.d.ts"
]:
    source = root / name

    if source.exists():
        shutil.copy2(source, work / name)

assert not (work / ".env.local").exists()

print("PASS: Isolated workspace prepared")
PY

cd /tmp/smartstore-emulator-app

export npm_config_cache=/tmp/smartstore-npm-cache

npm ci --engine-strict --no-audit --no-fund

test ! -L node_modules
test -f node_modules/next/package.json
test ! -f .env.local

npm run build

test -s .next/standalone/server.js

mkdir -p .next/standalone/.next

cp -a .next/static .next/standalone/.next/
cp -a public .next/standalone/

test ! -f .next/standalone/.env.local

node --check .next/standalone/server.js

du -sh .next/standalone

printf '\033[1;32mISOLATED BUILD PASSED\033[0m\n'
