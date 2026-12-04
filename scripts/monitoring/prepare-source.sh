#!/usr/bin/env bash
set -Eeuo pipefail

SERVICE="${1:?Component required}"
DEST="${2:?Destination required}"

case "$SERVICE" in
    prometheus|alertmanager) ;;
    *)
        echo "Unsupported component: $SERVICE" >&2
        exit 1
        ;;
esac

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
LOCK="$ROOT/monitoring/security/upstream-lock.json"

REPO=$(jq -er --arg s "$SERVICE" \
    '.[$s].repository' "$LOCK")

SHA=$(jq -er --arg s "$SERVICE" \
    '.[$s].commit' "$LOCK")

[[ "$SHA" =~ ^[a-f0-9]{40}$ ]]

if [[ -e "$DEST" ]]; then
    echo "Destination already exists" >&2
    exit 1
fi

git init "$DEST"

git -C "$DEST" remote add origin \
    "https://github.com/$REPO.git"

git -C "$DEST" fetch --depth=1 origin "$SHA"
git -C "$DEST" checkout --detach FETCH_HEAD

cd "$DEST"

test "$(git rev-parse HEAD)" = "$SHA"

export GOWORK=off

go get golang.org/x/net@v0.62.0
go mod download
go mod verify

VERSION=$(go list -m -f '{{.Version}}' \
    golang.org/x/net)

test "$VERSION" = "v0.62.0"

echo "===== DEPENDENCY CHANGES ====="
git diff -- go.mod go.sum

printf '\033[1;32mPATCHED SOURCE PREPARED\033[0m\n'
