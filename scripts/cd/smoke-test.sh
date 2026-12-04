#!/usr/bin/env bash
set -Eeuo pipefail

URL="${1:?Application URL required}"
URL="${URL%/}"

[[ "$URL" == https://*.run.app ]]

TEMP=$(mktemp -d)
trap 'rm -rf "$TEMP"' EXIT

for ENDPOINT in health ready; do

    curl -fsS \
        --retry 5 \
        --retry-delay 3 \
        --connect-timeout 10 \
        --max-time 60 \
        "$URL/api/$ENDPOINT" \
        > "$TEMP/$ENDPOINT.json"

    jq -e '.success == true' \
        "$TEMP/$ENDPOINT.json"

    echo "PASS: $ENDPOINT"
done

curl -fsS --max-time 60 "$URL/" \
    > "$TEMP/home.html"

grep -q 'store-header-grid' "$TEMP/home.html"

echo "PASS: Storefront"

curl -fsS --max-time 60 "$URL/api/products" \
    > "$TEMP/products.json"

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

bash "$ROOT/scripts/cd/verify-catalog.sh" \
    "$TEMP/products.json"

echo "PASS: Catalog API response"

for ENDPOINT in orders admin/products; do

    STATUS=$(curl -sS \
        --max-time 30 \
        -o /dev/null \
        -w '%{http_code}' \
        "$URL/api/$ENDPOINT")

    test "$STATUS" = "401"

    echo "PASS: Protected endpoint $ENDPOINT"
done

printf '\033[1;32mDEPLOYMENT SMOKE TESTS PASSED\033[0m\n'
