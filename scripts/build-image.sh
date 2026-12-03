#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
IMAGE="${1:-smartstore:$VERSION}"

KEYS=(
    NEXT_PUBLIC_FIREBASE_API_KEY
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
    NEXT_PUBLIC_FIREBASE_PROJECT_ID
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
    NEXT_PUBLIC_FIREBASE_APP_ID
)

ARGS=()

for KEY in "${KEYS[@]}"; do
    VALUE=$(node --env-file=.env.local \
        -e 'process.stdout.write(process.env[process.argv[1]] || "")' \
        "$KEY")

    if [[ -z "$VALUE" ]]; then
        echo "FAIL: Missing $KEY"
        exit 1
    fi

    export "$KEY=$VALUE"
    ARGS+=(--build-arg "$KEY")

    echo "PASS: $KEY configured"
done

docker build \
    "${ARGS[@]}" \
    --tag "$IMAGE" \
    .

printf '\033[1;32mDOCKER IMAGE BUILD PASSED\033[0m\n'
