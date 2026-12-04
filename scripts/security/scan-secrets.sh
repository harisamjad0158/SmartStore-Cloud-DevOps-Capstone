#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

REPORT="${1:-reports/security/gitleaks.json}"

GITLEAKS="${GITLEAKS_BIN:-gitleaks}"

command -v "$GITLEAKS" >/dev/null

mkdir -p "$(dirname "$REPORT")"

"$GITLEAKS" git \
    --log-opts="--all" \
    --redact=100 \
    --report-format=json \
    --report-path="$REPORT" \
    --exit-code=1 \
    .

test -s "$REPORT"

jq -e 'type == "array" and length == 0' "$REPORT"

printf '\033[1;32mSECRET SECURITY GATE PASSED\033[0m\n'
