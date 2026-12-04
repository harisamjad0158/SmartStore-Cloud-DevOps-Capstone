#!/usr/bin/env bash
set -Eeuo pipefail

RELEASE="${1:?Release directory required}"
EXPECTED_SHA="${2:?Source commit required}"

[[ "$EXPECTED_SHA" =~ ^[a-f0-9]{40}$ ]]

cd "$RELEASE"

for FILE in smartstore-image.tar.gz \
    image-inspect.json source-commit.txt SHA256SUMS
do
    test -s "$FILE"
done

test "$(cat source-commit.txt)" = "$EXPECTED_SHA"

sha256sum -c SHA256SUMS

gzip -t smartstore-image.tar.gz

jq -e --arg tag "smartstore:ci-$EXPECTED_SHA" '
    length == 1 and
    .[0].Architecture == "amd64" and
    .[0].Os == "linux" and
    .[0].Config.User == "65532:65532" and
    (.[0].RepoTags | index($tag) != null)
' image-inspect.json

echo "PASS: Source commit"
echo "PASS: Archive checksums"
echo "PASS: Archive integrity"
echo "PASS: Container metadata"

printf '\033[1;32mRELEASE VERIFICATION PASSED\033[0m\n'
