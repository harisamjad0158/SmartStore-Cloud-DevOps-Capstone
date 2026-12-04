import assert from "node:assert/strict";

export function assertEmulatorEnvironment(
  env = process.env
) {
  assert.equal(
    env.GOOGLE_CLOUD_PROJECT,
    "demo-smartstore",
    "Unsafe Google Cloud project"
  );

  assert.equal(
    env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    "demo-smartstore",
    "Unsafe Firebase project"
  );

  assert.equal(
    env.FIRESTORE_EMULATOR_HOST,
    "127.0.0.1:8080",
    "Firestore emulator required"
  );

  assert.equal(
    env.FIREBASE_AUTH_EMULATOR_HOST,
    "127.0.0.1:9099",
    "Authentication emulator required"
  );

  assert.equal(
    env.SMARTSTORE_BASE_URL,
    "http://127.0.0.1:18082",
    "Unsafe application endpoint"
  );

  assert.ok(
    !env.GOOGLE_APPLICATION_CREDENTIALS,
    "External credentials are prohibited"
  );

  assert.equal(
    env.NEXT_PUBLIC_FIREBASE_API_KEY,
    "demo-api-key",
    "Production API key prohibited"
  );
}
