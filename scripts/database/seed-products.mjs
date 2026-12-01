import {
  initializeApp,
  applicationDefault,
  deleteApp,
} from "firebase-admin/app";

import { getFirestore } from "firebase-admin/firestore";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const { products } = require(
  "../../.seed-build/data/products.js"
);

const { productSchema } = require(
  "../../.seed-build/lib/validation/product.js"
);

const PROJECT_ID = "smartstore-capstone-672091";

if (process.env.GOOGLE_CLOUD_PROJECT !== PROJECT_ID) {
  throw new Error("Incorrect GCP project");
}

const validated = products.map(
  (product) => productSchema.parse(product)
);

if (
  validated.length !== 10 ||
  new Set(validated.map(p => p.id)).size !== 10 ||
  new Set(validated.map(p => p.slug)).size !== 10
) {
  throw new Error("Invalid seed catalog");
}

const app = initializeApp({
  credential: applicationDefault(),
  projectId: PROJECT_ID,
});

try {
  const db = getFirestore(app);

  let created = 0;
  let skipped = 0;

  for (const product of validated) {
    const ref = db.collection("products").doc(product.id);

    const result = await db.runTransaction(async tx => {
      const existing = await tx.get(ref);

      if (existing.exists) {
        return "skipped";
      }

      tx.create(ref, product);
      return "created";
    });

    if (result === "created") {
      created++;
    } else {
      skipped++;
    }

    console.log(`${result.toUpperCase()}: ${product.name}`);
  }

  const snapshot = await db.collection("products").get();

  if (snapshot.size !== validated.length) {
    throw new Error("Unexpected product document count");
  }

  for (const document of snapshot.docs) {
    const product = productSchema.parse(document.data());

    if (product.id !== document.id) {
      throw new Error("Document ID mismatch");
    }

    if (!validated.some(p => p.id === document.id)) {
      throw new Error("Unexpected product document");
    }
  }

  console.log("Created:", created);
  console.log("Skipped:", skipped);
  console.log("Total documents:", snapshot.size);

  console.log("\x1b[32mFIRESTORE PRODUCT SEED VERIFIED\x1b[0m");
} finally {
  await deleteApp(app);
}
