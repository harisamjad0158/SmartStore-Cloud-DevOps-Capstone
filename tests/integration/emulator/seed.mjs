import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { assertEmulatorEnvironment } from "./safety.mjs";

assertEmulatorEnvironment();

const require = createRequire(import.meta.url);

const { products } = require(
  "../../../.seed-build/data/products.js"
);

const { productSchema } = require(
  "../../../.seed-build/lib/validation/product.js"
);

const catalog = products.map(product =>
  productSchema.parse(product)
);

assert.equal(catalog.length, 10);

const app = initializeApp({
  projectId: "demo-smartstore"
});

try {
  const db = getFirestore(app);
  const batch = db.batch();

  for (const product of catalog) {
    batch.set(
      db.collection("products").doc(product.id),
      product
    );
  }

  await batch.commit();

  const snapshot = await db.collection("products").get();

  assert.equal(snapshot.size, 10);

  const stock = snapshot.docs.reduce(
    (total, doc) => total + doc.data().stock,
    0
  );

  assert.equal(stock, 201);

  console.log("Products:", snapshot.size);
  console.log("Inventory:", stock);
  console.log("EMULATOR DATABASE SEED PASSED");
} finally {
  await deleteApp(app);
}
