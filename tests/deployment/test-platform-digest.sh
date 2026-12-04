#!/usr/bin/env bash
set -Eeuo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
RESOLVER="$ROOT/scripts/cd/resolve-platform-digest.sh"

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

PARENT="sha256:$(printf 'a%.0s' {1..64})"
CHILD="sha256:$(printf 'b%.0s' {1..64})"
ATTEST="sha256:$(printf 'c%.0s' {1..64})"

PASSED=0

jq -n --arg child "$CHILD" --arg attest "$ATTEST" '
{
    schemaVersion: 2,
    mediaType: "application/vnd.oci.image.index.v1+json",
    manifests: [
        {
            mediaType: "application/vnd.oci.image.manifest.v1+json",
            digest: $child,
            platform: {
                os: "linux",
                architecture: "amd64"
            }
        },
        {
            mediaType: "application/vnd.oci.image.manifest.v1+json",
            digest: $attest,
            platform: {
                os: "unknown",
                architecture: "unknown"
            }
        }
    ]
}' > "$WORK/index.json"

accept() {
    local name="$1" file="$2" expected="$3"
    local actual

    actual=$(bash "$RESOLVER" "$file" "$PARENT")
    test "$actual" = "$expected"

    PASSED=$((PASSED + 1))
    printf '\033[1;32mPASS: %s\033[0m\n' "$name"
}

reject() {
    local name="$1" file="$2"
    local parent="${3:-$PARENT}"

    if bash "$RESOLVER" "$file" "$parent" \
        > "$WORK/rejected.log" 2>&1
    then
        echo "FAIL: $name was incorrectly accepted"
        exit 1
    fi

    PASSED=$((PASSED + 1))
    printf '\033[1;32mPASS: %s\033[0m\n' "$name"
}

accept "OCI index with attestation" \
    "$WORK/index.json" "$CHILD"

jq '.mediaType =
    "application/vnd.docker.distribution.manifest.list.v2+json"' \
    "$WORK/index.json" > "$WORK/docker-list.json"

accept "Docker manifest list" \
    "$WORK/docker-list.json" "$CHILD"

jq -n --arg digest "$CHILD" '{
    schemaVersion: 2,
    mediaType: "application/vnd.oci.image.manifest.v1+json",
    config: {digest: $digest},
    layers: []
}' > "$WORK/single.json"

accept "Single OCI manifest" \
    "$WORK/single.json" "$PARENT"

jq '.mediaType =
    "application/vnd.docker.distribution.manifest.v2+json"' \
    "$WORK/single.json" > "$WORK/docker-single.json"

accept "Single Docker manifest" \
    "$WORK/docker-single.json" "$PARENT"

jq '.manifests[0].platform.architecture = "arm64"' \
    "$WORK/index.json" > "$WORK/no-amd64.json"

reject "Missing AMD64 manifest" "$WORK/no-amd64.json"

jq '.manifests += [.manifests[0]]' \
    "$WORK/index.json" > "$WORK/ambiguous.json"

reject "Ambiguous AMD64 manifests" "$WORK/ambiguous.json"

jq '.manifests[0].digest = "invalid"' \
    "$WORK/index.json" > "$WORK/bad-digest.json"

reject "Malformed child digest" "$WORK/bad-digest.json"

jq '.schemaVersion = 1' \
    "$WORK/index.json" > "$WORK/bad-schema.json"

reject "Unsupported schema" "$WORK/bad-schema.json"

jq '.mediaType = "invalid"' \
    "$WORK/index.json" > "$WORK/bad-media.json"

reject "Unsupported media type" "$WORK/bad-media.json"

jq '.manifests[0].mediaType = "invalid"' \
    "$WORK/index.json" > "$WORK/bad-child.json"

reject "Unsupported child media type" "$WORK/bad-child.json"

printf '{invalid-json' > "$WORK/invalid.json"

reject "Malformed JSON" "$WORK/invalid.json"

reject "Invalid parent digest" "$WORK/index.json" "invalid"

jq 'del(.config)' "$WORK/single.json" \
    > "$WORK/missing-config.json"

reject "Missing image configuration" "$WORK/missing-config.json"

test "$PASSED" -eq 13

echo "===== PLATFORM RESOLVER TEST SUMMARY ====="
echo "Passed: $PASSED"
echo "Failed: 0"

printf '\033[1;32mALL PLATFORM DIGEST TESTS PASSED\033[0m\n'
