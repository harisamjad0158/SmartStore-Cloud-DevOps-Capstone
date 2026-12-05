import { observeDatabase } from "../lib/observability/database";
import { getAdminFirestore } from "../lib/firebase/admin";
import { productSchema } from "../lib/validation/product";
import type { Product } from "../types/product";

const COLLECTION = "products";

function parseProduct(
  id: string,
  data: unknown,
): Product {
  const product = productSchema.parse(data);

  if (product.id !== id) {
    throw new Error("Product document ID mismatch");
  }

  return product;
}

async function listProductsInternal(): Promise<Product[]> {
  const snapshot = await getAdminFirestore()
    .collection(COLLECTION)
    .orderBy("name")
    .limit(101)
    .get();

  if (snapshot.size > 100) {
    throw new Error("Catalog capacity exceeded");
  }

  return snapshot.docs.map((document) =>
    parseProduct(document.id, document.data()),
  );
}

async function findProductBySlugInternal(
  slug: string,
): Promise<Product | null> {
  const snapshot = await getAdminFirestore()
    .collection(COLLECTION)
    .where("slug", "==", slug)
    .limit(2)
    .get();

  if (snapshot.empty) {
    return null;
  }

  if (snapshot.size > 1) {
    throw new Error("Duplicate product slug");
  }

  const document = snapshot.docs[0];

  return parseProduct(document.id, document.data());
}

export async function listFeaturedProducts(): Promise<Product[]> {
  const products = await listProducts();

  return products.filter((product) => product.featured);
}

export function listProducts(
  ...args: Parameters<typeof listProductsInternal>
) {
  return observeDatabase("list_products",
    () => listProductsInternal(...args));
}

export function findProductBySlug(
  ...args: Parameters<typeof findProductBySlugInternal>
) {
  return observeDatabase("find_product",
    () => findProductBySlugInternal(...args));
}
