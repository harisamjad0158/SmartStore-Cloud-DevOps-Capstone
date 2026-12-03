#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "$0")/../.."

REPORT_DIR="${1:-reports/ci}"

mkdir -p "$REPORT_DIR"

echo "===== NODE VERSION VALIDATION ====="

EXPECTED=$(tr -d '[:space:]' < .nvmrc)
ACTUAL=$(node --version | sed 's/^v//')

test "$EXPECTED" = "$ACTUAL"

echo "PASS: Node.js $ACTUAL"

echo "===== UNIT TESTS ====="

npm test -- \
    --reporter=default \
    --reporter=junit \
    --outputFile.junit="$REPORT_DIR/unit-tests.xml"

echo "===== TYPESCRIPT ====="

npm run typecheck

echo "===== ESLINT ====="

npm run lint

echo "===== DEPENDENCY SECURITY ====="

npm audit --audit-level=high --json \
    > "$REPORT_DIR/npm-audit.json"

jq -e '
    .metadata.vulnerabilities.high == 0 and
    .metadata.vulnerabilities.critical == 0
' "$REPORT_DIR/npm-audit.json"

echo "===== SOURCE VALIDATION ====="

git diff --check

printf '\033[1;32mSOURCE VALIDATION PASSED\033[0m\n'
