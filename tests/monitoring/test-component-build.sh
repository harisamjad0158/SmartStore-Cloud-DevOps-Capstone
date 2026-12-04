#!/usr/bin/env bash
set -Eeuo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

PASS=0
TEMP=$(mktemp -d)
trap 'rm -rf "$TEMP"' EXIT

pass() {
    PASS=$((PASS + 1))
    printf '\033[1;32mPASS %s: %s\033[0m\n' "$PASS" "$1"
}

SCRIPT="scripts/monitoring/build-component.sh"

test -x "$SCRIPT"
pass "Build script executable"

bash -n "$SCRIPT"
pass "Build script syntax"

if bash "$SCRIPT" unsupported "$TEMP" >/dev/null 2>&1
then
    echo "FAIL: Unsupported component accepted"
    exit 1
fi

pass "Unsupported component rejected"

jq -e '
    .runtimeBase |
    test("@sha256:[a-f0-9]{64}$")
' monitoring/security/runtime-lock.json >/dev/null

pass "Immutable runtime base"

for SERVICE in prometheus alertmanager
do
    FILE="monitoring/security/dockerfiles/$SERVICE.Dockerfile"

    grep -Fxq 'USER 65532:65532' "$FILE"
    pass "$SERVICE non-root runtime"

    grep -Fxq 'FROM ${RUNTIME_BASE}' "$FILE"
    pass "$SERVICE controlled runtime base"

    grep -Fq "ENTRYPOINT [\"/bin/$SERVICE\"]" "$FILE"
    pass "$SERVICE executable entrypoint"
done

grep -Fq 'scan-image.sh' "$SCRIPT"
pass "Mandatory security scanner"

grep -Fq 'v0.62.0' "$SCRIPT"
pass "Patched dependency verification"

printf '\033[1;32mCOMPONENT BUILD TESTS: %s/12 PASSED\033[0m\n' "$PASS"

test "$PASS" -eq 12
