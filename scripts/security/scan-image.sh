#!/usr/bin/env bash
set -Eeuo pipefail

IMAGE="${1:?Usage: scan-image.sh IMAGE REPORT}"
REPORT="${2:?Report path required}"

SCANNER="aquasec/trivy@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36"

umask 077

mkdir -p "$(dirname "$REPORT")"

TEMP=$(mktemp -d)
trap 'rm -rf "$TEMP"' EXIT

docker image inspect "$IMAGE" >/dev/null

docker save "$IMAGE" -o "$TEMP/image.tar"

docker run --rm \
    -v smartstore-trivy-cache:/root/.cache/trivy \
    -v "$TEMP:/scan:ro" \
    "$SCANNER" image \
    --input /scan/image.tar \
    --scanners vuln \
    --severity HIGH,CRITICAL \
    --ignore-unfixed=false \
    --format json \
    --exit-code 0 \
    > "$TEMP/report.json"

jq -e '
  (.SchemaVersion | type == "number") and
  (.Results | type == "array") and
  (.Results | length > 0)
' "$TEMP/report.json" >/dev/null

cp "$TEMP/report.json" "$REPORT"

HIGH=$(jq '
  [.Results[]?.Vulnerabilities[]? |
   select(.Severity == "HIGH")] | length
' "$REPORT")

CRITICAL=$(jq '
  [.Results[]?.Vulnerabilities[]? |
   select(.Severity == "CRITICAL")] | length
' "$REPORT")

echo "Image: $IMAGE"
echo "HIGH: $HIGH"
echo "CRITICAL: $CRITICAL"

jq -r '
  .Results[]?.Vulnerabilities[]? |
  [.VulnerabilityID, .PkgName,
   .InstalledVersion, .Severity] | @tsv
' "$REPORT"

if (( HIGH > 0 || CRITICAL > 0 )); then
    printf '\033[1;31mSECURITY GATE FAILED\033[0m\n'
    exit 1
fi

printf '\033[1;32mSECURITY GATE PASSED\033[0m\n'
