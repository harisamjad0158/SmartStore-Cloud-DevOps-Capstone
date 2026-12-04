#!/usr/bin/env bash
set -Eeuo pipefail

SERVICE="${1:?Component required}"
IMAGE="${2:?Image required}"

case "$SERVICE" in
    prometheus)
        PORT=9090
        TOOL=/bin/promtool
        CONFIG=/etc/prometheus/prometheus.yml
        ;;
    alertmanager)
        PORT=9093
        TOOL=/bin/amtool
        CONFIG=/etc/alertmanager/alertmanager.yml
        ;;
    *)
        echo "Unsupported component" >&2
        exit 1
        ;;
esac

NAME="smartstore-test-$SERVICE-$$"
PASS=0

cleanup() {
    docker rm -f -v "$NAME" >/dev/null 2>&1 || true
}

trap cleanup EXIT

pass() {
    PASS=$((PASS + 1))
    printf '\033[1;32mPASS %s: %s\033[0m\n' \
        "$PASS" "$1"
}

docker image inspect "$IMAGE" |
    jq -e '.[0].Os == "linux"' >/dev/null
pass "Linux operating system"

docker image inspect "$IMAGE" |
    jq -e '.[0].Architecture == "amd64"' >/dev/null
pass "AMD64 architecture"

docker image inspect "$IMAGE" |
    jq -e '.[0].Config.User == "65532:65532"' >/dev/null
pass "Non-root runtime"

docker run --rm "$IMAGE" --version
pass "Service binary execution"

docker run --rm \
    --entrypoint "$TOOL" "$IMAGE" --version
pass "Management binary execution"

case "$SERVICE" in
    prometheus)
        docker run --rm \
            --entrypoint "$TOOL" "$IMAGE" \
            check config "$CONFIG"
        ;;
    alertmanager)
        docker run --rm \
            --entrypoint "$TOOL" "$IMAGE" \
            check-config "$CONFIG"
        ;;
esac
pass "Configuration validation"

docker run -d \
    --name "$NAME" \
    --cap-drop ALL \
    --security-opt no-new-privileges:true \
    --memory 1g \
    --cpus 1 \
    -p "127.0.0.1::$PORT" \
    "$IMAGE" >/dev/null

pass "Hardened container startup"

ADDRESS=$(docker port "$NAME" "$PORT/tcp")

BASE="http://$ADDRESS"

READY=0

for ATTEMPT in $(seq 1 60)
do
    if curl -fsS "$BASE/-/ready" >/dev/null 2>&1
    then
        READY=1
        break
    fi

    sleep 2
done

if [[ "$READY" != "1" ]]; then
    docker logs "$NAME"
    exit 1
fi

pass "Service readiness"

curl -fsS "$BASE/-/healthy" >/dev/null
pass "Service health"

curl -fsS "$BASE/metrics" >/dev/null
pass "Metrics exposition"

docker inspect "$NAME" |
    jq -e '.[0].State.Running == true' >/dev/null
pass "Container remains operational"

test "$PASS" -eq 11

printf '\033[1;32m%s RUNTIME TESTS: %s/11 PASSED\033[0m\n' \
    "$SERVICE" "$PASS"
