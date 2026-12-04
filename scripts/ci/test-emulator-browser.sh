#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

source scripts/ci/emulator-env.sh

export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-/tmp/smartstore-playwright}"

WORK="${SMARTSTORE_EMULATOR_WORKDIR:-/tmp/smartstore-emulator-app}"
E="${SMARTSTORE_TEST_EVIDENCE:-/tmp/smartstore-browser-evidence}"

mkdir -p "$E"

test -s "$WORK/.next/standalone/server.js"

node --input-type=module -e '
import { assertEmulatorEnvironment } from "./tests/integration/emulator/safety.mjs";
assertEmulatorEnvironment();
'

./node_modules/.bin/tsc -p tsconfig.seed.json

node tests/integration/emulator/seed.mjs

if ss -ltn | grep -Eq ':18082[[:space:]]'; then
    echo "FAIL: Test application port occupied"
    exit 1
fi

(
    cd "$WORK/.next/standalone"

    exec env \
        NODE_ENV=production \
        HOSTNAME=127.0.0.1 \
        PORT=18082 \
        node server.js
) > "$E/application.log" 2>&1 &

PID=$!

cleanup() {
    kill "$PID" 2>/dev/null || true
    wait "$PID" 2>/dev/null || true
}

trap cleanup EXIT

READY=false

for ATTEMPT in $(seq 1 60); do
    kill -0 "$PID" 2>/dev/null || {
        tail -n 50 "$E/application.log"
        exit 1
    }

    if curl -fsS "$SMARTSTORE_BASE_URL/api/ready" \
        2>/dev/null | jq -e '.success == true' >/dev/null
    then
        READY=true
        break
    fi

    sleep 2
done

test "$READY" = true

echo "PASS: Isolated application readiness"

export PLAYWRIGHT_JSON_OUTPUT_NAME="$E/browser-results.json"

./node_modules/.bin/playwright test \
    --workers=2 \
    --retries=0 \
    --reporter=list,json

test -s "$E/browser-results.json"

jq -e '
    .stats.unexpected == 0 and
    .stats.flaky == 0 and
    .stats.skipped == 0 and
    .stats.expected == 40
' "$E/browser-results.json"

printf '\033[1;32mISOLATED BROWSER TESTS PASSED\033[0m\n'
