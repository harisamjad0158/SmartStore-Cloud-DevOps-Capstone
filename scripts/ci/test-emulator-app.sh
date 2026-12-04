#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

source scripts/ci/emulator-env.sh

WORK="${SMARTSTORE_EMULATOR_WORKDIR:-/tmp/smartstore-emulator-app}"
LOG="${SMARTSTORE_EMULATOR_LOG:-/tmp/smartstore-emulator-app.log}"

test -s "$WORK/.next/standalone/server.js"

node --input-type=module -e '
import { assertEmulatorEnvironment } from "./tests/integration/emulator/safety.mjs";
assertEmulatorEnvironment();
'

./node_modules/.bin/tsc -p tsconfig.seed.json

node tests/integration/emulator/seed.mjs

if ss -ltn | grep -Eq ':18082[[:space:]]'; then
    echo "FAIL: Application test port occupied"
    exit 1
fi

(
    cd "$WORK/.next/standalone"
    exec env \
        NODE_ENV=production \
        HOSTNAME=127.0.0.1 \
        PORT=18082 \
        node server.js
) > "$LOG" 2>&1 &

PID=$!

cleanup() {
    kill "$PID" 2>/dev/null || true
    wait "$PID" 2>/dev/null || true
}

trap cleanup EXIT

READY=false

for ATTEMPT in $(seq 1 60); do
    kill -0 "$PID" 2>/dev/null || {
        tail -n 50 "$LOG"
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

test "$READY" = true || {
    tail -n 50 "$LOG"
    exit 1
}

echo "PASS: Isolated application readiness"

curl -fsS "$SMARTSTORE_BASE_URL/api/health" |
    jq -e '.success == true'

node tests/integration/emulator/test_transactions.mjs
node tests/integration/emulator/test_admin.mjs

printf '\033[1;32mEMULATOR APPLICATION TESTS PASSED\033[0m\n'
