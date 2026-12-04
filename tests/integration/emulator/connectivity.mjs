import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { assertEmulatorEnvironment } from "./safety.mjs";

assertEmulatorEnvironment();

const app = initializeApp({
  projectId: "demo-smartstore"
});

const auth = getAuth(app);
const db = getFirestore(app);

const uid = `emulator-${randomUUID()}`;
const email = `${uid}@example.com`;
const password = randomUUID();

const ref = db.collection("ci_tests").doc(uid);

try {
  await ref.set({ status: "testing" });

  assert.equal((await ref.get()).data().status, "testing");
  console.log("PASS: Firestore write and read");

  await ref.update({ status: "verified" });

  assert.equal((await ref.get()).data().status, "verified");
  console.log("PASS: Firestore update");

  await auth.createUser({
    uid,
    email,
    password,
    emailVerified: true
  });

  assert.equal((await auth.getUser(uid)).email, email);
  console.log("PASS: Firebase user creation");

  await auth.setCustomUserClaims(uid, { admin: true });

  assert.equal(
    (await auth.getUser(uid)).customClaims.admin,
    true
  );

  console.log("PASS: Administrator claims");

  const endpoint =
    "http://127.0.0.1:9099/" +
    "identitytoolkit.googleapis.com/v1/" +
    "accounts:signInWithPassword?key=demo-api-key";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: true
    }),
    signal: AbortSignal.timeout(15000)
  });

  assert.equal(response.status, 200);

  const result = await response.json();

  assert.ok(result.idToken);
  console.log("PASS: Authentication sign-in");

  const decoded = await auth.verifyIdToken(result.idToken);

  assert.equal(decoded.uid, uid);
  assert.equal(decoded.admin, true);
  assert.equal(decoded.email_verified, true);

  console.log("PASS: Token and claim verification");

} finally {
  try {
    await ref.delete();

    await auth.deleteUser(uid).catch(error => {
      if (error.code !== "auth/user-not-found") throw error;
    });
  } finally {
    await deleteApp(app);
  }
}

console.log("EMULATOR CONNECTIVITY TESTS PASSED");
