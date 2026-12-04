#!/usr/bin/env bash
set -Eeuo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

WORK=$(mktemp -d)
cleanup() {
    local rc=$?

    trap - EXIT

    if (( rc == 0 )); then
        rm -rf "$WORK"
    else
        echo "FAILED: Regression workspace retained"
        echo "Workspace: $WORK"

        for logfile in "$WORK"/*/output.log; do
            if [[ -f "$logfile" ]]; then
                echo "===== $logfile ====="
                cat "$logfile"
            fi
        done
    fi

    exit "$rc"
}

trap cleanup EXIT

mkdir -p "$WORK/scripts/cd" "$WORK/bin"

cp "$ROOT/scripts/cd/deploy-release.sh" \
    "$WORK/scripts/cd/"

cp "$ROOT/tests/deployment/fixtures/gcloud" \
    "$WORK/bin/gcloud"

cp "$ROOT/tests/deployment/fixtures/smoke-test.sh" \
    "$WORK/scripts/cd/smoke-test.sh"

export PATH="$WORK/bin:$PATH"

test "$(command -v gcloud)" = "$WORK/bin/gcloud"

export GCP_PROJECT_ID="demo-smartstore"
export GCP_REGION="us-central1"
export CLOUD_RUN_SERVICE="smartstore"
export SMARTSTORE_URL="https://production.run.app"
export GITHUB_RUN_ID="100"
export GITHUB_RUN_ATTEMPT="1"

export MOCK_IMAGE="example.invalid/smartstore@sha256:$(printf 'a%.0s' {1..64})"

cd "$WORK"

PASSED=0

run_case() {
    local scenario="$1"
    local expected="$2"
    local expected_traffic="$3"
    local image="${4:-$MOCK_IMAGE}"
    local rc=0

    export MOCK_SCENARIO="$scenario"
    export MOCK_STATE="$WORK/$scenario"

    mkdir -p "$MOCK_STATE"

    printf '%s' "smartstore-stable" \
        > "$MOCK_STATE/traffic"

    touch "$MOCK_STATE/commands.log"

    rm -rf "$WORK/reports"

    bash scripts/cd/deploy-release.sh "$image" \
        > "$MOCK_STATE/output.log" 2>&1 || rc=$?

    if [[ "$expected" == "success" ]]; then
        test "$rc" -eq 0
    else
        test "$rc" -ne 0
    fi

    test "$(cat "$MOCK_STATE/traffic")" \
        = "$expected_traffic"

    test ! -f "$MOCK_STATE/tag"

    case "$scenario" in
        promotion-failure|production-failure)
            grep -q "ROLLBACK VERIFIED" \
                "$MOCK_STATE/output.log"
            ;;
        rollback-failure)
            grep -q "CRITICAL: Rollback command failed" \
                "$MOCK_STATE/output.log"
            ;;
        candidate-failure|deploy-failure|interrupted)
            if grep -q \
                -- '--to-revisions=smartstore-ci-100-1=100' \
                "$MOCK_STATE/commands.log"
            then
                echo "FAIL: Unsafe promotion"
                exit 1
            fi
            ;;
        invalid-image)
            test ! -s "$MOCK_STATE/commands.log"
            ;;
    esac

    PASSED=$((PASSED + 1))

    printf '\033[1;32mPASS: %s\033[0m\n' "$scenario"
}

run_case success success smartstore-ci-100-1

run_case deploy-failure failure smartstore-stable

run_case candidate-failure failure smartstore-stable

run_case promotion-failure failure smartstore-stable

run_case production-failure failure smartstore-stable

run_case rollback-failure failure smartstore-ci-100-1

run_case interrupted failure smartstore-stable

run_case invalid-image failure smartstore-stable \
    "smartstore:latest"

echo "===== ROLLBACK TEST SUMMARY ====="
echo "Passed: $PASSED"
echo "Failed: 0"

test "$PASSED" -eq 8

printf '\033[1;32mALL ROLLBACK REGRESSION TESTS PASSED\033[0m\n'
