#!/usr/bin/env bash
set -Eeuo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

LOCK=monitoring/security/grafana-lock.json
DOCKERFILE=monitoring/security/dockerfiles/grafana.Dockerfile

PASS=0

pass() {
    PASS=$((PASS + 1))
    printf '\033[1;32mPASS %s: %s\033[0m\n' "$PASS" "$1"
}

jq -e '.version == "13.3.2"' "$LOCK" >/dev/null
pass "Grafana version"

jq -e '.commit | test("^[a-f0-9]{40}$")' \
    "$LOCK" >/dev/null
pass "Immutable source commit"

jq -e '.upstreamImage | test("@sha256:[a-f0-9]{64}$")' \
    "$LOCK" >/dev/null
pass "Immutable upstream image"

jq -e '.runtimeBase | test("@sha256:[a-f0-9]{64}$")' \
    "$LOCK" >/dev/null
pass "Immutable runtime base"

jq -e '.dependencies["github.com/openfga/openfga"] == "v1.23.0"' \
    "$LOCK" >/dev/null
pass "OpenFGA remediation configured"

jq -e '
    .security.maximumHigh == 0 and
    .security.maximumCritical == 0 and
    .security.ignoreUnfixed == false and
    .security.allowExceptions == false
' "$LOCK" >/dev/null
pass "Strict vulnerability policy"

jq -e '.bundledPlugins == ["prometheus"]' \
    "$LOCK" >/dev/null
pass "Required plugin allowlist"

grep -Fxq 'USER 65532:65532' "$DOCKERFILE"
pass "Non-root runtime"

grep -Fq 'GF_AUTH_ANONYMOUS_ENABLED=false' "$DOCKERFILE"
pass "Anonymous access disabled"

grep -Fq 'GF_USERS_ALLOW_SIGN_UP=false' "$DOCKERFILE"
pass "Public registration disabled"

for SCRIPT in prepare-grafana build-grafana
do
    test -x "scripts/monitoring/$SCRIPT.sh"
    bash -n "scripts/monitoring/$SCRIPT.sh"
    pass "$SCRIPT executable and valid syntax"
done

grep -Fq 'scan-image.sh' \
    scripts/monitoring/build-grafana.sh
pass "Mandatory vulnerability scanner"

test "$PASS" -eq 13

printf '\033[1;32mGRAFANA BUILD TESTS: %s/13 PASSED\033[0m\n' "$PASS"
