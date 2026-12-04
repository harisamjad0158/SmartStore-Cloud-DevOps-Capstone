#!/usr/bin/env bash
set -Eeuo pipefail

IMAGE="${1:?Immutable image required}"

: "${GCP_PROJECT_ID:?}"
: "${GCP_REGION:?}"
: "${CLOUD_RUN_SERVICE:?}"
: "${SMARTSTORE_URL:?}"
: "${GITHUB_RUN_ID:?}"
: "${GITHUB_RUN_ATTEMPT:?}"

[[ "$IMAGE" =~ @sha256:[a-f0-9]{64}$ ]]

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

E="reports/deployment"
mkdir -p "$E"

FLAGS=(
    --project="$GCP_PROJECT_ID"
    --region="$GCP_REGION"
)

describe_service() {
    gcloud run services describe \
        "$CLOUD_RUN_SERVICE" \
        "${FLAGS[@]}" --format=json
}

describe_service > "$E/before.json"

PREVIOUS=$(jq -er '
    [.status.traffic[] |
    select(.percent == 100)] |
    if length == 1 then
        .[0].revisionName
    else
        error("Expected one production revision")
    end
' "$E/before.json")

TAG="ci-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
CANDIDATE="$CLOUD_RUN_SERVICE-$TAG"

PROMOTION_STARTED=0
CANDIDATE_STARTED=0

rollback() {
    local rc=$?

    trap - EXIT
    trap '' INT TERM

    if (( rc != 0 && PROMOTION_STARTED == 1 )); then
        echo "Deployment failed. Restoring $PREVIOUS"

        if gcloud run services update-traffic \
            "$CLOUD_RUN_SERVICE" \
            "${FLAGS[@]}" \
            --to-revisions="$PREVIOUS=100" \
            --quiet
        then
            if describe_service > "$E/rollback.json" &&
                jq -e --arg rev "$PREVIOUS" '
                any(.status.traffic[];
                    .revisionName == $rev and
                    .percent == 100)
            ' "$E/rollback.json" &&
                bash "$ROOT/scripts/cd/smoke-test.sh" \
                    "$SMARTSTORE_URL"
            then
                echo "ROLLBACK VERIFIED"
            else
                echo "CRITICAL: Rollback verification failed"
            fi
        else
            echo "CRITICAL: Rollback command failed"
        fi
    fi

    if (( CANDIDATE_STARTED == 1 )); then
        if gcloud run services update-traffic \
            "$CLOUD_RUN_SERVICE" \
            "${FLAGS[@]}" \
            --remove-tags="$TAG" \
            --quiet
        then
            echo "PASS: Candidate tag removed"
        else
            echo "WARNING: Candidate tag cleanup failed"
            if (( rc == 0 )); then
                rc=1
            fi
        fi
    fi

    exit "$rc"
}

trap rollback EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "Previous revision: $PREVIOUS"

CANDIDATE_STARTED=1

gcloud run deploy "$CLOUD_RUN_SERVICE" \
    "${FLAGS[@]}" \
    --image="$IMAGE" \
    --revision-suffix="$TAG" \
    --no-traffic \
    --tag="$TAG" \
    --quiet

describe_service > "$E/candidate.json"

jq -e --arg previous "$PREVIOUS" '
    any(.status.traffic[];
        .revisionName == $previous and
        .percent == 100)
' "$E/candidate.json"

gcloud run revisions describe "$CANDIDATE" \
    "${FLAGS[@]}" \
    --format=json > "$E/candidate-revision.json"

jq -e --arg image "$IMAGE" '
    .spec.containers[0].image == $image and
    any(.status.conditions[];
        .type == "Ready" and .status == "True")
' "$E/candidate-revision.json"

CANDIDATE_URL=$(jq -er --arg tag "$TAG" '
    .status.traffic[] |
    select(.tag == $tag) | .url
' "$E/candidate.json")

bash "$ROOT/scripts/cd/smoke-test.sh" \
    "$CANDIDATE_URL"

PROMOTION_STARTED=1

gcloud run services update-traffic \
    "$CLOUD_RUN_SERVICE" \
    "${FLAGS[@]}" \
    --to-revisions="$CANDIDATE=100" \
    --quiet

describe_service > "$E/after.json"

jq -e --arg rev "$CANDIDATE" '
    any(.status.traffic[];
        .revisionName == $rev and
        .percent == 100)
' "$E/after.json"

bash "$ROOT/scripts/cd/smoke-test.sh" \
    "$SMARTSTORE_URL"

PROMOTION_STARTED=0

printf '%s\n' "$PREVIOUS" > "$E/previous-revision.txt"
printf '%s\n' "$CANDIDATE" > "$E/deployed-revision.txt"

printf '\033[1;32mPRODUCTION DEPLOYMENT PASSED\033[0m\n'
