import test from "node:test";
import assert from "node:assert/strict";
import { assertEmulatorEnvironment } from "./safety.mjs";

const valid = {
  GOOGLE_CLOUD_PROJECT: "demo-smartstore",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-smartstore",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  SMARTSTORE_BASE_URL: "http://127.0.0.1:18082",
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-api-key"
};

test("accepts isolated emulator configuration", () => {
  assert.doesNotThrow(() => assertEmulatorEnvironment(valid));
});

const unsafeCases = [
  ["GOOGLE_CLOUD_PROJECT", "smartstore-capstone-672091"],
  ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", "production"],
  ["FIRESTORE_EMULATOR_HOST", undefined],
  ["FIREBASE_AUTH_EMULATOR_HOST", undefined],
  ["FIRESTORE_EMULATOR_HOST", "external.example.com:8080"],
  ["FIREBASE_AUTH_EMULATOR_HOST", "external.example.com:9099"],
  ["SMARTSTORE_BASE_URL", "https://example.com"],
  ["GOOGLE_APPLICATION_CREDENTIALS", "/tmp/key.json"],
  ["NEXT_PUBLIC_FIREBASE_API_KEY", "production-key"]
];

for (const [key, value] of unsafeCases) {
  test(`rejects unsafe ${key}: ${value}`, () => {
    assert.throws(() =>
      assertEmulatorEnvironment({
        ...valid,
        [key]: value
      })
    );
  });
}
