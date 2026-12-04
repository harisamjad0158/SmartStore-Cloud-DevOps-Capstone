#!/usr/bin/env bash
set -Eeuo pipefail

RELEASE="${1:?Release directory required}"
SHA="${2:?Commit required}"

: "${GCP_PROJECT_ID:?}"
: "${GCP_REGION:?}"
: "${GCP_ARTIFACT_REPOSITORY:?}"

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

bash "$ROOT/scripts/cd/verify-release.sh" \
    "$RELEASE" "$SHA"

HOST="$GCP_REGION-docker.pkg.dev"

REPOSITORY="$HOST/$GCP_PROJECT_ID"
REPOSITORY="$REPOSITORY/$GCP_ARTIFACT_REPOSITORY/smartstore"

LOCAL="smartstore:ci-$SHA"
REMOTE="$REPOSITORY:git-$SHA"

docker load -i "$RELEASE/smartstore-image.tar.gz"

EXPECTED=$(jq -er '.[0].Id' \
    "$RELEASE/image-inspect.json")

ACTUAL=$(docker image inspect "$LOCAL" \
    --format '{{.Id}}')

test "$EXPECTED" = "$ACTUAL"

gcloud auth configure-docker "$HOST" --quiet

if ! docker manifest inspect "$REMOTE" \
    >/dev/null 2>&1
then
    docker tag "$LOCAL" "$REMOTE"
    docker push "$REMOTE"
else
    echo "Existing immutable release found"
fi

DIGEST=$(gcloud artifacts docker images describe \
    "$REMOTE" \
    --project="$GCP_PROJECT_ID" \
    --format='value(image_summary.digest)')

[[ "$DIGEST" =~ ^sha256:[a-f0-9]{64}$ ]]

REFERENCE="$REPOSITORY@$DIGEST"

docker pull --platform linux/amd64 "$REFERENCE"

REMOTE_ID=$(docker image inspect "$REFERENCE" \
    --format '{{.Id}}')

test "$REMOTE_ID" = "$EXPECTED"

mkdir -p reports/deployment

printf '%s\n' "$REFERENCE" \
    > reports/deployment/published-image.txt

echo "PASS: Published image matches CI image"
echo "Published reference: $REFERENCE"

printf '\033[1;32mIMMUTABLE IMAGE PUBLICATION PASSED\033[0m\n'
