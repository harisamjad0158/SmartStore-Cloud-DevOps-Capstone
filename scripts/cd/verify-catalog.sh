#!/usr/bin/env bash
set -Eeuo pipefail

REPORT="${1:?Catalog JSON required}"

test -s "$REPORT"

jq -e '
    .success == true and
    (.data.products | type == "array") and
    (.data.count | type == "number") and
    (.data.count == (.data.products | length)) and
    (.data.count >= 0) and
    (.data.count <= 100) and
    all(.data.products[];
        (.id | type == "string" and length > 0) and
        (.name | type == "string" and length > 0) and
        (.priceCents | type == "number") and
        (.priceCents >= 0) and
        (.priceCents <= 100000000) and
        (.priceCents == (.priceCents | floor)) and
        (.stock | type == "number") and
        (.stock >= 0) and
        (.stock <= 1000000) and
        (.stock == (.stock | floor)) and
        .currency == "EUR"
    )
' "$REPORT" > /dev/null

echo "PASS: Catalog response validated"
