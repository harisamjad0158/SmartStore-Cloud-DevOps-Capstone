import { observeDatabase } from "../lib/observability/database";
import { getAdminFirestore } from "../lib/firebase/admin";

import {
  createProductSchema,
  productIdSchema,
  updateProductSchema,
  type ProductUpdate,
} from "../lib/validation/admin-product";

import { productSchema } from "../lib/validation/product";
import type { Product } from "../types/product";

export class AdminProductError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AdminProductError";
  }
}

async function createProductInternal(
  input: Product,
): Promise<Product> {
  const product = createProductSchema.parse(input);
  const db = getAdminFirestore();
  const collection = db.collection("products");
  const ref = collection.doc(product.id);

  return db.runTransaction(async transaction => {
    const existing = await transaction.get(ref);

    if (existing.exists) {
      throw new AdminProductError(
        "PRODUCT_EXISTS",
        "Product ID already exists",
        409,
      );
    }

    const duplicates = await transaction.get(
      collection.where("slug", "==", product.slug).limit(1),
    );

    if (!duplicates.empty) {
      throw new AdminProductError(
        "SLUG_EXISTS",
        "Product slug already exists",
        409,
      );
    }

    const catalog = await transaction.get(
      collection.limit(100),
    );

    if (catalog.size >= 100) {
      throw new AdminProductError(
        "CATALOG_CAPACITY",
        "Catalog capacity reached",
        409,
      );
    }

    transaction.create(ref, product);

    return product;
  });
}

async function updateProductInternal(
  productId: string,
  input: ProductUpdate,
): Promise<Product> {
  const id = productIdSchema.parse(productId);

  const {
    expectedStock,
    ...fields
  } = updateProductSchema.parse(input);

  const db = getAdminFirestore();
  const collection = db.collection("products");
  const ref = collection.doc(id);

  return db.runTransaction(async transaction => {
    const existing = await transaction.get(ref);

    if (!existing.exists) {
      throw new AdminProductError(
        "PRODUCT_NOT_FOUND",
        "Product not found",
        404,
      );
    }

    const current = productSchema.parse(existing.data());

    if (current.stock !== expectedStock) {
      throw new AdminProductError(
        "INVENTORY_CONFLICT",
        "Inventory changed. Reload the product and retry.",
        409,
      );
    }

    const duplicates = await transaction.get(
      collection.where("slug", "==", fields.slug),
    );

    if (duplicates.docs.some(doc => doc.id !== id)) {
      throw new AdminProductError(
        "SLUG_EXISTS",
        "Product slug already exists",
        409,
      );
    }

    const product = productSchema.parse({
      id,
      ...fields,
    });

    transaction.set(ref, product);

    return product;
  });
}

async function deleteProductInternal(
  productId: string,
): Promise<void> {
  const id = productIdSchema.parse(productId);
  const db = getAdminFirestore();
  const ref = db.collection("products").doc(id);

  await db.runTransaction(async transaction => {
    const existing = await transaction.get(ref);

    if (!existing.exists) {
      throw new AdminProductError(
        "PRODUCT_NOT_FOUND",
        "Product not found",
        404,
      );
    }

    const product = productSchema.parse(existing.data());

    if (product.stock !== 0) {
      throw new AdminProductError(
        "PRODUCT_HAS_STOCK",
        "Set inventory to zero before deleting a product",
        409,
      );
    }

    transaction.delete(ref);
  });
}

export function createProduct(
  ...args: Parameters<typeof createProductInternal>
) {
  return observeDatabase("create_product",
    () => createProductInternal(...args));
}

export function updateProduct(
  ...args: Parameters<typeof updateProductInternal>
) {
  return observeDatabase("update_product",
    () => updateProductInternal(...args));
}

export function deleteProduct(
  ...args: Parameters<typeof deleteProductInternal>
) {
  return observeDatabase("delete_product",
    () => deleteProductInternal(...args));
}
