import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { assertEmulatorEnvironment } from "./safety.mjs";

import {
  initializeApp,

  deleteApp,
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

assertEmulatorEnvironment();

const projectId = "demo-smartstore";
const base = (process.env.SMARTSTORE_BASE_URL || "http://127.0.0.1:18082");

assert.equal(process.env.GOOGLE_CLOUD_PROJECT, projectId);
assert.equal(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, projectId);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
assert.ok(apiKey);

const app = initializeApp({

  projectId,
});

const auth = getAuth(app);
const db = getFirestore(app);

const runId = `admin-it-${randomUUID()}`;
const users = [];
const products = [];

let passed = 0;
let failed = 0;
let cleanupFailed = false;

async function test(name, callback) {
  try {
    await callback();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}`);

    if (error?.code === "ERR_ASSERTION") {
      if (
        typeof error.actual === "number" &&
        typeof error.expected === "number"
      ) {
        console.error(
          `Expected: ${error.expected}; actual: ${error.actual}`,
        );
      } else {
        console.error("Assertion failed");
      }
    } else {
      console.error(`Error type: ${error?.name ?? "Unknown"}`);
    }
  }
}

async function createUser(role) {
  const uid = `${runId}-${role}`;
  const email = `${uid}@example.com`;
  const password = randomBytes(24).toString("hex");

  await auth.createUser({
    uid,
    email,
    password,
    emailVerified: true,
  });

  users.push(uid);

  if (role === "admin") {
    await auth.setCustomUserClaims(uid, { admin: true });
  }

  const response = await fetch(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
      signal: AbortSignal.timeout(30000),
    },
  );

  assert.equal(response.status, 200, "Test sign-in failed");

  const result = await response.json();

  assert.ok(result.idToken);

  return result.idToken;
}

async function request(method, path, token, body) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined
        ? {}
        : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

const product = {
  id: runId,
  slug: runId,
  name: "Temporary Administrator Test Product",
  brand: "SmartStore Test",
  category: "audio",
  description: "Temporary integration test record",
  priceCents: 10000,
  currency: "EUR",
  stock: 5,
  image: "/images/products/sony-wh-1000xm5.webp",
  featured: false,
};

const { id, ...fields } = product;

const endpoint = "/api/admin/products";
const detail = `${endpoint}/${id}`;

let baseline;

try {
  const initial = await request("GET", "/api/products");

  assert.equal(initial.status, 200);
  assert.equal(initial.body.data.count, 10);

  baseline = initial.body.data.products
    .map(p => [p.id, p.stock])
    .sort();

  assert.equal(
    baseline.reduce((sum, p) => sum + p[1], 0),
    201,
  );

  const admin = await createUser("admin");
  const customer = await createUser("customer");

  // Register only this unique test product for cleanup.
  assert.equal(
    (await db.collection("products").doc(id).get()).exists,
    false,
  );

  products.push(id);

  await test("Administrator can list products", async () => {
    const r = await request("GET", endpoint, admin);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.count, 10);
  });

  await test("Customer cannot list administrator products", async () => {
    assert.equal(
      (await request("GET", endpoint, customer)).status,
      403,
    );
  });

  await test("Customer cannot create products", async () => {
    assert.equal(
      (await request("POST", endpoint, customer, product)).status,
      403,
    );
  });

  await test("Administrator creates product", async () => {
    const r = await request("POST", endpoint, admin, product);
    assert.equal(r.status, 201);
    assert.equal(r.body.data.product.id, id);
  });

  await test("Product persisted in Firestore", async () => {
    const snapshot = await db.collection("products").doc(id).get();
    assert.equal(snapshot.exists, true);
    assert.equal(snapshot.data().stock, 5);
  });

  await test("Duplicate product rejected", async () => {
    assert.equal(
      (await request("POST", endpoint, admin, product)).status,
      409,
    );
  });

  await test("Invalid inventory rejected", async () => {
    const r = await request("PUT", detail, admin, {
      ...fields,
      stock: -1,
      expectedStock: 5,
    });

    assert.equal(r.status, 400);
  });

  await test("Customer cannot update products", async () => {
    const r = await request("PUT", detail, customer, {
      ...fields,
      expectedStock: 5,
    });

    assert.equal(r.status, 403);
  });

  await test("Administrator updates product", async () => {
    const r = await request("PUT", detail, admin, {
      ...fields,
      stock: 3,
      expectedStock: 5,
    });

    assert.equal(r.status, 200);
    assert.equal(r.body.data.product.stock, 3);
  });

  await test("Stale inventory update rejected", async () => {
    const r = await request("PUT", detail, admin, {
      ...fields,
      stock: 2,
      expectedStock: 5,
    });

    assert.equal(r.status, 409);
  });

  await test("Concurrent inventory updates prevent lost stock changes", async () => {
    const responses = await Promise.all([
      request("PUT", detail, admin, {
        ...fields,
        stock: 1,
        expectedStock: 3,
      }),
      request("PUT", detail, admin, {
        ...fields,
        stock: 2,
        expectedStock: 3,
      }),
    ]);

    assert.deepEqual(
      responses.map(r => r.status).sort(),
      [200, 409],
    );
  });

  await test("Stocked product cannot be deleted", async () => {
    assert.equal(
      (await request("DELETE", detail, admin)).status,
      409,
    );
  });

  await test("Customer cannot delete products", async () => {
    assert.equal(
      (await request("DELETE", detail, customer)).status,
      403,
    );
  });

  await test("Administrator sets inventory to zero", async () => {
    const snapshot = await db.collection("products").doc(id).get();

    const r = await request("PUT", detail, admin, {
      ...fields,
      stock: 0,
      expectedStock: snapshot.data().stock,
    });

    assert.equal(r.status, 200);
  });

  await test("Administrator deletes zero-stock product", async () => {
    const r = await request("DELETE", detail, admin);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.deleted, true);
  });

  await test("Deleted product no longer exists", async () => {
    const snapshot = await db.collection("products").doc(id).get();
    assert.equal(snapshot.exists, false);
  });

  await test("Missing product returns 404", async () => {
    assert.equal(
      (await request("DELETE", detail, admin)).status,
      404,
    );
  });

  await test("Administrator response prevents caching", async () => {
    const r = await request("GET", endpoint, admin);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), "no-store");
  });

} catch {
  failed++;
  console.error("FAIL: Administrator integration setup or execution");
} finally {
  console.log("===== TEMPORARY RESOURCE CLEANUP =====");

  for (const productId of products) {
    try {
      const ref = db.collection("products").doc(productId);
      await ref.delete();
      assert.equal((await ref.get()).exists, false);
      console.log(`PASS: Removed test product ${productId}`);
    } catch {
      cleanupFailed = true;
      console.error(`FAIL: Product cleanup ${productId}`);
    }
  }

  for (const uid of users) {
    try {
      await auth.deleteUser(uid);
      console.log(`PASS: Removed test account ${uid}`);
    } catch {
      cleanupFailed = true;
      console.error(`FAIL: Account cleanup ${uid}`);
    }
  }

  try {
    const final = await request("GET", "/api/products");

    assert.equal(final.status, 200);
    assert.equal(final.body.data.count, 10);

    assert.deepEqual(
      final.body.data.products
        .map(p => [p.id, p.stock])
        .sort(),
      baseline,
    );

    console.log("PASS: Original inventory unchanged");
  } catch {
    cleanupFailed = true;
    console.error("FAIL: Original inventory verification");
  }

  await deleteApp(app);
}

console.log("===== ADMINISTRATOR TEST SUMMARY =====");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Cleanup: ${cleanupFailed ? "FAIL" : "PASS"}`);

if (failed || cleanupFailed || passed !== 18) {
  process.exitCode = 1;
} else {
  console.log("\x1b[32mALL LIVE ADMINISTRATOR TESTS PASSED\x1b[0m");
}
