#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "$0")/../.."

IMAGE="${1:?Usage: test-container.sh IMAGE}"
NAME="smartstore-ci-${RANDOM}-$$"
PORT="${CI_APP_PORT:-18080}"
BASE="http://127.0.0.1:$PORT"

cleanup() {
    docker rm -f "$NAME" >/dev/null 2>&1 || true
}

trap cleanup EXIT

docker run -d \
    --name "$NAME" \
    -p "127.0.0.1:$PORT:8080" \
    -e APP_ENV=testing \
    -e GOOGLE_CLOUD_PROJECT=smartstore-ci-smoke \
    --memory=1g \
    --cpus=1 \
    --cap-drop=ALL \
    --security-opt=no-new-privileges:true \
    "$IMAGE"

READY=0

for ATTEMPT in $(seq 1 60); do
    if curl -fsS "$BASE/api/health" 2>/dev/null |
        jq -e '.success == true' >/dev/null
    then
        READY=1
        break
    fi
    sleep 2
done

if [[ "$READY" -ne 1 ]]; then
    docker logs "$NAME"
    exit 1
fi

echo "PASS: Application health"

test "$(docker inspect \
    --format '{{.Config.User}}' "$NAME")" \
    = "65532:65532"

echo "PASS: Non-root runtime"

docker inspect "$NAME" | jq -e '
    .[0].HostConfig.Privileged == false and
    (.[0].HostConfig.CapDrop | index("ALL") != null) and
    (.[0].HostConfig.SecurityOpt |
      any(startswith("no-new-privileges")))
' >/dev/null

echo "PASS: Container security"

IMAGE_FILE=$(find public/images/products \
    -type f -name '*.webp' -print -quit)

test -n "$IMAGE_FILE"

curl -fsS "$BASE/${IMAGE_FILE#public/}" \
    -o /dev/null

echo "PASS: Static product image"

for ENDPOINT in /api/orders /api/admin/products; do
    STATUS=$(curl -sS -o /dev/null \
        -w '%{http_code}' "$BASE$ENDPOINT")

    test "$STATUS" = "401"
    echo "PASS: Unauthorized $ENDPOINT rejected"
done

printf '\033[1;32mCONTAINER RUNTIME TESTS PASSED\033[0m\n'
