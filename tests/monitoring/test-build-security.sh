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

jq -e '
    length == 3 and
    all(.[]; .commit | test("^[a-f0-9]{40}$"))
' monitoring/security/upstream-lock.json >/dev/null

pass "Immutable source lock"

jq -e '
    .security.maximumHigh == 0 and
    .security.maximumCritical == 0 and
    .security.ignoreUnfixed == false
' monitoring/security/build-config.json >/dev/null

pass "Strict build security policy"

bash -n scripts/monitoring/prepare-source.sh
pass "Source preparation syntax"

bash -n scripts/monitoring/verify-image-references.sh
pass "Image validator syntax"

if bash scripts/monitoring/prepare-source.sh \
    unsupported "$TEMP/source" >/dev/null 2>&1
then
    exit 1
fi

test ! -e "$TEMP/source"
pass "Unsupported component rejected"

mkdir "$TEMP/existing"

if bash scripts/monitoring/prepare-source.sh \
    prometheus "$TEMP/existing" >/dev/null 2>&1
then
    exit 1
fi

test -d "$TEMP/existing"
pass "Existing destination protected"

printf '\033[1;32mBUILD SECURITY: %s/6 PASSED\033[0m\n' "$PASS"
