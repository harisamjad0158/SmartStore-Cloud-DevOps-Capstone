#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

source scripts/ci/emulator-env.sh

export FIREBASE_SKIP_UPDATE_CHECK=true
export NEXT_TELEMETRY_DISABLED=1
export JAVA_TOOL_OPTIONS="-Xmx512m"

export SMARTSTORE_TEST_EVIDENCE="$PWD/reports/integration/browser"

mkdir -p "$SMARTSTORE_TEST_EVIDENCE"

REPORT="$PWD/reports/integration"

echo "===== EMULATOR SAFETY TESTS ====="

node --test tests/integration/emulator/safety.test.mjs |
    tee "$REPORT/safety.log"

echo "===== FIREBASE CONNECTIVITY ====="

firebase emulators:exec \
    --project demo-smartstore \
    --config config/firebase/firebase.json \
    --only auth,firestore \
    'node tests/integration/emulator/connectivity.mjs' |
    tee "$REPORT/connectivity.log"

echo "===== APPLICATION INTEGRATION ====="

firebase emulators:exec \
    --project demo-smartstore \
    --config config/firebase/firebase.json \
    --only auth,firestore \
    'bash scripts/ci/test-emulator-app.sh' |
    tee "$REPORT/application.log"

echo "===== BROWSER AUTOMATION ====="

firebase emulators:exec \
    --project demo-smartstore \
    --config config/firebase/firebase.json \
    --only auth,firestore \
    'bash scripts/ci/test-emulator-browser.sh' |
    tee "$REPORT/browser.log"

jq -e '
    .stats.expected == 40 and
    .stats.unexpected == 0 and
    .stats.flaky == 0 and
    .stats.skipped == 0
' "$SMARTSTORE_TEST_EVIDENCE/browser-results.json"

grep -F "EMULATOR APPLICATION TESTS PASSED" \
    "$REPORT/application.log"

grep -F "EMULATOR CONNECTIVITY TESTS PASSED" \
    "$REPORT/connectivity.log"

printf '\033[1;32mCOMPLETE INTEGRATION TESTING PASSED\033[0m\n'
