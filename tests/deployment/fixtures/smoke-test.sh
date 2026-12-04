#!/usr/bin/env bash
set -Eeuo pipefail

URL="${1:?URL required}"

echo "$URL" >> "$MOCK_STATE/smoke.log"

if [[ "$URL" == "https://candidate.run.app" ]]; then

    if [[ "$MOCK_SCENARIO" == "candidate-failure" ]]; then
        exit 1
    fi

    if [[ "$MOCK_SCENARIO" == "interrupted" ]]; then
        kill -TERM "$PPID"
        exit 143
    fi

elif [[ "$URL" == "https://production.run.app" ]]; then

    CURRENT=$(cat "$MOCK_STATE/traffic")

    if [[ "$CURRENT" == "smartstore-ci-100-1" ]]; then

        case "$MOCK_SCENARIO" in
            production-failure|rollback-failure)
                exit 1
                ;;
        esac

    fi

else
    echo "Unexpected URL: $URL"
    exit 1
fi

echo "PASS: Simulated smoke test"
