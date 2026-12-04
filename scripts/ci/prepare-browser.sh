#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/../.."

export PLAYWRIGHT_BROWSERS_PATH=/tmp/smartstore-playwright

test -x node_modules/.bin/playwright

echo "===== PLAYWRIGHT VERSION ====="

./node_modules/.bin/playwright --version

echo "===== INSTALLING CHROMIUM ====="

if [[ "${GITHUB_ACTIONS:-false}" == "true" ]]; then
    ./node_modules/.bin/playwright install --with-deps chromium
else
    ./node_modules/.bin/playwright install chromium
fi

echo "===== BROWSER LAUNCH VERIFICATION ====="

node --input-type=module <<'JS'
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
    headless: true
});

try {
    const page = await browser.newPage();

    await page.setContent(
        "<html><title>SmartStore CI</title></html>"
    );

    assert.equal(await page.title(), "SmartStore CI");

    console.log("Chromium version:", browser.version());
    console.log("PASS: Browser launched successfully");
    console.log("PASS: Browser page rendering");
} finally {
    await browser.close();
}
JS

printf '\033[1;32mBROWSER PREFLIGHT PASSED\033[0m\n'
