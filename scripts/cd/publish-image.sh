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

mkdir -p reports/deployment

PARENT_REFERENCE="$REPOSITORY@$DIGEST"

docker manifest inspect "$PARENT_REFERENCE" \
    > reports/deployment/published-manifest.json

PLATFORM_DIGEST=$(bash \
    "$ROOT/scripts/cd/resolve-platform-digest.sh" \
    reports/deployment/published-manifest.json "$DIGEST")

REFERENCE="$REPOSITORY@$PLATFORM_DIGEST"

docker manifest inspect "$REFERENCE" \
    > reports/deployment/platform-manifest.json

python3 "$ROOT/scripts/cd/verify-image-identity.py" \
    --archive "$RELEASE/smartstore-image.tar.gz" \
    --tag "$LOCAL" \
    --manifest reports/deployment/platform-manifest.json \
    --output reports/deployment/archive-identity.json

docker pull --platform linux/amd64 "$REFERENCE"

docker image inspect "$REFERENCE" \
    > reports/deployment/platform-image-inspect.json

jq -e \
    --slurpfile identity reports/deployment/archive-identity.json \
    --slurpfile original "$RELEASE/image-inspect.json" '
    length == 1 and
    .[0].Architecture == $identity[0].architecture and
    .[0].Os == $identity[0].os and
    .[0].Config.User == $identity[0].runtimeUser and
    .[0].RootFS.Layers == $identity[0].diffIds and
    .[0].Config == $original[0][0].Config
' reports/deployment/platform-image-inspect.json

echo "PASS: Published runtime configuration"
echo "PASS: Published filesystem identity"

printf '%s\n' "$PARENT_REFERENCE" \
    > reports/deployment/published-index.txt

printf '%s\n' "$REFERENCE" \
    > reports/deployment/published-image.txt

echo "PASS: Verified Linux AMD64 platform digest"
echo "Parent reference: $PARENT_REFERENCE"

echo "PASS: Published image matches CI image"
echo "Published reference: $REFERENCE"

printf '\033[1;32mIMMUTABLE IMAGE PUBLICATION PASSED\033[0m\n'
