#!/usr/bin/env bash
set -Eeuo pipefail

WORK="${1:?Build directory required}"

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
LOCK="$ROOT/monitoring/security/grafana-lock.json"

mkdir -p "$WORK"
WORK=$(realpath "$WORK")

SOURCE="$WORK/source"
CONTEXT="$WORK/context"
REPORT="$WORK/reports"

mkdir -p \
    "$CONTEXT/storage/plugins" \
    "$CONTEXT/storage/log" \
    "$CONTEXT/provisioning" \
    "$CONTEXT/plugins-bundled" \
    "$REPORT"

bash "$ROOT/scripts/monitoring/prepare-grafana.sh" \
    "$SOURCE" 2>&1 | tee "$REPORT/source-preparation.log"

cd "$SOURCE"

export GOWORK="$SOURCE/go.work"
export GOTOOLCHAIN=local
export CGO_ENABLED=0
export GOOS=linux
export GOARCH=amd64

echo "===== GRAFANA COMPATIBILITY TESTS ====="

go test -count=1 -v \
    ./pkg/services/authz/zanzana/logger \
    2>&1 | tee "$REPORT/compatibility-tests.log"

printf '\033[1;32mGRAFANA COMPATIBILITY TESTS PASSED\033[0m\n'

make gen-go \
    2>&1 | tee "$REPORT/wire-generation.log"

make build-go \
    2>&1 | tee "$REPORT/backend-build.log"

BIN="$SOURCE/bin/linux/amd64/grafana"

test -x "$BIN"

go version -m "$BIN" |
    tee "$REPORT/grafana-dependencies.txt"

awk '
    $1 == "dep" &&
    $2 == "github.com/openfga/openfga" {
        getline
        if ($1 == "=>" &&
            $2 == "github.com/openfga/openfga" &&
            $3 == "v1.23.0") found=1
    }
    END { exit !found }
' "$REPORT/grafana-dependencies.txt"

install -m 755 "$BIN" "$CONTEXT/grafana"

UPSTREAM=$(jq -er '.upstreamImage' "$LOCK")
BASE=$(jq -er '.runtimeBase' "$LOCK")

docker pull --platform linux/amd64 "$UPSTREAM"

CID=$(docker create "$UPSTREAM")

trap 'docker rm -v "$CID" >/dev/null 2>&1 || true' EXIT

docker cp \
    "$CID:/usr/share/grafana/public" \
    "$CONTEXT/public"

docker cp \
    "$CID:/usr/share/grafana/conf" \
    "$CONTEXT/conf"

docker cp \
    "$CID:/usr/share/grafana/LICENSE" \
    "$CONTEXT/LICENSE"

docker cp \
    "$CID:/usr/share/grafana/data/plugins-bundled/prometheus" \
    "$CONTEXT/plugins-bundled/prometheus"

test -f \
    "$CONTEXT/plugins-bundled/prometheus/plugin.json"

test -f "$CONTEXT/conf/defaults.ini"

docker build \
    --platform linux/amd64 \
    --build-arg "RUNTIME_BASE=$BASE" \
    -f "$ROOT/monitoring/security/dockerfiles/grafana.Dockerfile" \
    -t smartstore/grafana:hardened \
    "$CONTEXT"

docker image inspect smartstore/grafana:hardened \
    > "$REPORT/image-inspect.json"

bash "$ROOT/scripts/security/scan-image.sh" \
    smartstore/grafana:hardened \
    "$REPORT/security-scan.json"

printf '\033[1;32mGRAFANA SECURE BUILD PASSED\033[0m\n'
