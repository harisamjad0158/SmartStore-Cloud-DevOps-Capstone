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

assert.equal(
  process.env.GOOGLE_CLOUD_PROJECT,
  projectId,
  "Unexpected Google Cloud project",
);

assert.equal(
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  projectId,
  "Unexpected Firebase project",
);

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
assert.ok(apiKey, "Firebase API key missing");

const app = initializeApp({

  projectId,
});

const auth = getAuth(app);
const db = getFirestore(app);

const runId = randomUUID().replaceAll("-", "");
const prefix = `it-${runId}`;

const users = [];
const products = [];

let passed = 0;
let failed = 0;
let cleanupFailed = false;

async function check(name, operation) {
  try {
    await operation();
    passed++;
    console.log(`\x1b[32mPASS: ${name}\x1b[0m`);
  } catch (error) {
    failed++;
    console.error(`\x1b[31mFAIL: ${name}\x1b[0m`);
    throw error;
  }
}

async function request(path, token, body) {
  const headers = { Accept: "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function createCustomer(label, verified = true) {
  const uid = `${prefix}-${label}`;
  const email = `${uid}@example.com`;
  const password = randomBytes(24).toString("hex");

  await auth.createUser({
    uid,
    email,
    password,
    emailVerified: verified,
    displayName: "Temporary Integration Test",
  });

  users.push(uid);

  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/" +
    "accounts:signInWithPassword?key=" +
    encodeURIComponent(apiKey),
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

  const data = await response.json();
  assert.ok(data.idToken);
  assert.equal(data.localId, uid);

  return { uid, token: data.idToken };
}

async function createProduct(label, stock) {
  const id = `${prefix}-${label}`;
  const ref = db.collection("products").doc(id);

  await ref.create({
    id,
    slug: id,
    name: `Temporary Test Product ${label}`,
    brand: "SmartStore Test",
    category: "audio",
    description: "Temporary integration test product",
    priceCents: 10000,
    currency: "EUR",
    stock,
    image: "/images/products/sony-wh-1000xm5.webp",
    featured: false,
  });

  products.push(id);
  return id;
}

async function stock(id) {
  const doc = await db.collection("products").doc(id).get();
  assert.ok(doc.exists);
  return doc.data().stock;
}

function checkout(productId, quantity, key = randomUUID()) {
  return {
    items: [{ productId, quantity }],
    idempotencyKey: key,
  };
}

function orderCount(uid) {
  return db.collection("customers")
    .doc(uid)
    .collection("orders")
    .get()
    .then(snapshot => snapshot.size);
}

async function baseline() {
  const result = await request("/api/products");

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);

  return result.body.data.products
    .map(p => ({ id: p.id, stock: p.stock }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

let originalInventory;

console.log(`TEST RUN: ${prefix}`);

try {
  originalInventory = await baseline();

  await check("Original inventory baseline", async () => {
    assert.equal(originalInventory.length, 10);
    assert.equal(
      originalInventory.reduce((n, p) => n + p.stock, 0),
      201,
    );
  });

  const a = await createCustomer("customer-a");
  const b = await createCustomer("customer-b");
  const unverified = await createCustomer(
    "unverified",
    false,
  );

  const product = await createProduct("standard", 5);
  const limited = await createProduct("limited", 1);

  const input = checkout(product, 2);
  let confirmedOrder;

  await check("New customer has no orders", async () => {
    const result = await request("/api/orders", a.token);
    assert.equal(result.status, 200);
    assert.equal(result.body.data.count, 0);
  });

  await check("Authenticated checkout creates order", async () => {
    const result = await request(
      "/api/orders", a.token, input,
    );

    assert.equal(result.status, 201);
    assert.equal(result.body.data.replayed, false);

    confirmedOrder = result.body.data.order;

    assert.equal(confirmedOrder.customerId, a.uid);
    assert.equal(confirmedOrder.status, "confirmed");
  });

  await check("Server calculates correct price", async () => {
    assert.equal(confirmedOrder.subtotalCents, 20000);
    assert.equal(confirmedOrder.items[0].unitPriceCents, 10000);
    assert.equal(confirmedOrder.items[0].totalCents, 20000);
    assert.equal(confirmedOrder.currency, "EUR");
  });

  await check("Payment remains simulated", async () => {
    assert.equal(confirmedOrder.paymentMethod, "simulation");
    assert.equal(confirmedOrder.paymentStatus, "simulated");
  });

  await check("Inventory reduced exactly once", async () => {
    assert.equal(await stock(product), 3);
    assert.equal(await orderCount(a.uid), 1);
  });

  await check("Idempotent checkout replay", async () => {
    const result = await request(
      "/api/orders", a.token, input,
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.data.replayed, true);
    assert.deepEqual(result.body.data.order, confirmedOrder);
    assert.equal(await stock(product), 3);
    assert.equal(await orderCount(a.uid), 1);
  });

  await check("Changed payload with same key rejected", async () => {
    const result = await request(
      "/api/orders",
      a.token,
      checkout(product, 1, input.idempotencyKey),
    );

    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, "IDEMPOTENCY_CONFLICT");
    assert.equal(await stock(product), 3);
  });

  await check("Insufficient stock rejected", async () => {
    const result = await request(
      "/api/orders", a.token, checkout(product, 4),
    );

    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, "INSUFFICIENT_STOCK");
    assert.equal(await stock(product), 3);
  });

  await check("Unknown product rejected", async () => {
    const result = await request(
      "/api/orders",
      a.token,
      checkout(`${prefix}-missing`, 1),
    );

    assert.equal(result.status, 404);
    assert.equal(result.body.error.code, "PRODUCT_NOT_FOUND");
  });

  await check("Invalid quantity rejected", async () => {
    const result = await request(
      "/api/orders", a.token, checkout(product, 0),
    );

    assert.equal(result.status, 400);
    assert.equal(await stock(product), 3);
  });

  await check("Client price manipulation rejected", async () => {
    const result = await request(
      "/api/orders",
      a.token,
      {
        ...checkout(product, 1),
        subtotalCents: 1,
      },
    );

    assert.equal(result.status, 400);
    assert.equal(await stock(product), 3);
  });

  await check("Unverified customer denied checkout", async () => {
    const result = await request(
      "/api/orders",
      unverified.token,
      checkout(product, 1),
    );

    assert.equal(result.status, 403);
    assert.equal(await stock(product), 3);
  });

  await check("Customer can retrieve own order", async () => {
    const result = await request("/api/orders", a.token);

    assert.equal(result.status, 200);
    assert.equal(result.body.data.count, 1);
    assert.deepEqual(
      result.body.data.orders[0],
      confirmedOrder,
    );
  });

  await check("Other customer cannot see order", async () => {
    const result = await request("/api/orders", b.token);

    assert.equal(result.status, 200);
    assert.equal(result.body.data.count, 0);
  });

  await check("Concurrent checkout prevents overselling", async () => {
    const results = await Promise.all([
      request("/api/orders", a.token, checkout(limited, 1)),
      request("/api/orders", b.token, checkout(limited, 1)),
    ]);

    assert.deepEqual(
      results.map(r => r.status).sort(),
      [201, 409],
    );

    assert.equal(await stock(limited), 0);
    assert.equal(
      await orderCount(a.uid) + await orderCount(b.uid),
      2,
    );
  });

  await check("Concurrent duplicate requests create one order", async () => {
    const duplicate = checkout(product, 1);

    const results = await Promise.all([
      request("/api/orders", a.token, duplicate),
      request("/api/orders", a.token, duplicate),
    ]);

    assert.deepEqual(
      results.map(r => r.status).sort(),
      [200, 201],
    );

    assert.equal(
      results[0].body.data.order.id,
      results[1].body.data.order.id,
    );

    assert.equal(await stock(product), 2);
  });

  await check("Failed multi-product transaction is atomic", async () => {
    const result = await request(
      "/api/orders",
      a.token,
      {
        items: [
          { productId: product, quantity: 1 },
          { productId: limited, quantity: 1 },
        ],
        idempotencyKey: randomUUID(),
      },
    );

    assert.equal(result.status, 409);
    assert.equal(await stock(product), 2);
    assert.equal(await stock(limited), 0);
  });

} catch (error) {
  process.exitCode = 1;
  console.error(
    "Transaction suite stopped:",
    error.code ?? error.name,
  );

} finally {
  console.log("===== TEMPORARY RESOURCE CLEANUP =====");

  async function cleanup(label, operation) {
    try {
      await operation();
      console.log(`PASS: ${label}`);
    } catch {
      cleanupFailed = true;
      console.error(`FAIL: ${label}`);
    }
  }

  for (const uid of users) {
    await cleanup(`Remove test orders: ${uid}`, async () => {
      const ref = db.collection("customers").doc(uid);
      const orders = await ref.collection("orders").get();

      for (const doc of orders.docs) {
        await doc.ref.delete();
      }

      assert.equal(
        (await ref.collection("orders").get()).size,
        0,
      );

      await ref.delete();
    });

    await cleanup(`Remove test customer: ${uid}`, async () => {
      await auth.deleteUser(uid);
    });
  }

  for (const id of products) {
    await cleanup(`Remove test product: ${id}`, async () => {
      const ref = db.collection("products").doc(id);
      await ref.delete();
      assert.equal((await ref.get()).exists, false);
    });
  }

  if (originalInventory) {
    await cleanup("Original inventory unchanged", async () => {
      assert.deepEqual(await baseline(), originalInventory);
    });
  }

  await db.terminate();
  await deleteApp(app);
}

console.log("===== TRANSACTION TEST SUMMARY =====");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Cleanup: ${cleanupFailed ? "FAIL" : "PASS"}`);

if (cleanupFailed || failed || passed !== 18) {
  process.exitCode = 1;
}

if (!process.exitCode) {
  console.log("\x1b[32mALL LIVE TRANSACTION TESTS PASSED\x1b[0m");
}
