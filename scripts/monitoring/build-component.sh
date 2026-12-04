#!/usr/bin/env bash
set -Eeuo pipefail

SERVICE="${1:?Component required}"
WORK="${2:?Build directory required}"

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

case "$SERVICE" in
    prometheus)
        BINARIES=(prometheus promtool)
        CONFIG="documentation/examples/prometheus.yml"
        ;;
    alertmanager)
        BINARIES=(alertmanager amtool)
        CONFIG="examples/ha/alertmanager.yml"
        ;;
    *)
        echo "Unsupported component: $SERVICE" >&2
        exit 1
        ;;
esac

mkdir -p "$WORK"

WORK=$(realpath "$WORK")
SOURCE="$WORK/source"
CONTEXT="$WORK/context"
REPORT="$WORK/reports"

mkdir -p "$CONTEXT/storage" "$REPORT"

bash "$ROOT/scripts/monitoring/prepare-source.sh" \
    "$SERVICE" "$SOURCE"

cd "$SOURCE"

export GOWORK=off
export CGO_ENABLED=0
export GOOS=linux
export GOARCH=amd64

GO_VERSION=$(jq -er '.goVersion' \
    "$ROOT/monitoring/security/build-config.json")

test "$(go env GOVERSION)" = "go$GO_VERSION"

PROMU_BIN=$(command -v promu)

test -x "$PROMU_BIN"

if [[ "$SERVICE" == "alertmanager" ]]; then
    make assets \
        2>&1 | tee "$REPORT/assets-build.log"
fi

make build \
    PROMU="$PROMU_BIN" \
    PROMU_VERSION=0.20.0 \
    2>&1 | tee "$REPORT/build.log"

for BINARY in "${BINARIES[@]}"
do
    test -x "$SOURCE/$BINARY"

    go version -m "$SOURCE/$BINARY" |
        tee "$REPORT/$BINARY-dependencies.txt"

    awk '
        $1 == "dep" &&
        $2 == "golang.org/x/net" &&
        $3 == "v0.62.0" { found=1 }
        END { exit !found }
    ' "$REPORT/$BINARY-dependencies.txt"

    install -m 755 "$SOURCE/$BINARY" \
        "$CONTEXT/$BINARY"

    "$CONTEXT/$BINARY" --version \
        2>&1 | tee "$REPORT/$BINARY-version.txt"
done

cp "$SOURCE/$CONFIG" "$CONTEXT/$SERVICE.yml"
cp "$SOURCE/LICENSE" "$SOURCE/NOTICE" "$CONTEXT/"

git diff -- go.mod go.sum \
    > "$REPORT/dependency-patch.diff"

BASE=$(jq -er '.runtimeBase' \
    "$ROOT/monitoring/security/runtime-lock.json")

[[ "$BASE" =~ @sha256:[a-f0-9]{64}$ ]]

IMAGE="smartstore/$SERVICE:hardened"

docker build \
    --platform linux/amd64 \
    --build-arg "RUNTIME_BASE=$BASE" \
    -f "$ROOT/monitoring/security/dockerfiles/$SERVICE.Dockerfile" \
    -t "$IMAGE" "$CONTEXT"

docker image inspect "$IMAGE" \
    > "$REPORT/image-inspect.json"

bash "$ROOT/scripts/security/scan-image.sh" \
    "$IMAGE" "$REPORT/security-scan.json"

printf '\033[1;32mSECURE COMPONENT BUILD PASSED\033[0m\n'
