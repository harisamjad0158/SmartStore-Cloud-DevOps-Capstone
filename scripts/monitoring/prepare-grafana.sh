#!/usr/bin/env bash
set -Eeuo pipefail

DEST="${1:?Source destination required}"

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
LOCK="$ROOT/monitoring/security/grafana-lock.json"

REPO=$(jq -er '.repository' "$LOCK")
SHA=$(jq -er '.commit' "$LOCK")
GO_VERSION=$(jq -er '.goVersion' "$LOCK")
FGA_VERSION=$(jq -er \
    '.dependencies["github.com/openfga/openfga"]' "$LOCK")

[[ "$SHA" =~ ^[a-f0-9]{40}$ ]]
test ! -e "$DEST"

export GOTOOLCHAIN=local
unset GOWORK

test "$(go env GOVERSION)" = "go$GO_VERSION"

git init "$DEST"

git -C "$DEST" remote add origin \
    "https://github.com/$REPO.git"

git -C "$DEST" fetch --depth=1 origin "$SHA"
git -C "$DEST" checkout --detach FETCH_HEAD

cd "$DEST"

test "$(git rev-parse HEAD)" = "$SHA"
test -f go.work

export GOWORK="$PWD/go.work"

go work edit \
    -replace="github.com/openfga/openfga=github.com/openfga/openfga@$FGA_VERSION"

go mod download \
    "github.com/openfga/openfga@$FGA_VERSION"

go list -m -json github.com/openfga/openfga |
    jq -e --arg version "$FGA_VERSION" \
    '.Replace.Version == $version'

PATCH="$ROOT/monitoring/security/patches/grafana/0001-openfga-logger-compatibility.patch"

test -s "$PATCH"

git apply --check "$PATCH"
git apply "$PATCH"

printf '\033[1;32mGRAFANA COMPATIBILITY PATCH APPLIED\033[0m\n'

git diff -- go.work go.work.sum go.mod go.sum

printf '\033[1;32mPATCHED GRAFANA SOURCE PREPARED\033[0m\n'
