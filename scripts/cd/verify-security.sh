#!/usr/bin/env bash
set -Eeuo pipefail

REPORT="${1:?Trivy report required}"

test -s "$REPORT"

jq -e '
    (.SchemaVersion | type == "number") and
    (.Results | type == "array") and
    (.Results | length > 0) and
    any(.Results[]; .Type == "wolfi") and
    any(.Results[]; .Type == "node-pkg")
' "$REPORT" > /dev/null

HIGH=$(jq '
    [.Results[].Vulnerabilities[]? |
    select(.Severity == "HIGH")] | length
' "$REPORT")

CRITICAL=$(jq '
    [.Results[].Vulnerabilities[]? |
    select(.Severity == "CRITICAL")] | length
' "$REPORT")

echo "HIGH: $HIGH"
echo "CRITICAL: $CRITICAL"

if (( HIGH != 0 || CRITICAL != 0 )); then
    echo "FAIL: Release security policy"
    exit 1
fi

printf '\033[1;32mRELEASE SECURITY GATE PASSED\033[0m\n'
