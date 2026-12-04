#!/usr/bin/env bash

set -Eeuo pipefail

export GOOGLE_CLOUD_PROJECT="demo-smartstore"
export GCLOUD_PROJECT="demo-smartstore"

export FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
export FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"

export NEXT_PUBLIC_FIREBASE_PROJECT_ID="demo-smartstore"
export NEXT_PUBLIC_FIREBASE_API_KEY="demo-api-key"

export SMARTSTORE_BASE_URL="http://127.0.0.1:18082"

unset GOOGLE_APPLICATION_CREDENTIALS
unset GOOGLE_CLOUD_QUOTA_PROJECT
unset FIREBASE_CONFIG

echo "PASS: Isolated emulator environment configured"

export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="demo-smartstore.firebaseapp.com"
export NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="demo-smartstore.appspot.com"
export NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789"
export NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789:web:1234567890abcdef"

export NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL="http://127.0.0.1:9099"
export APP_ENV="test"
