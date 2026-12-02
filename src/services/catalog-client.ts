import { productSchema } from "../lib/validation/product";
import type { Product } from "../types/product";
import { z } from "zod";

const catalogResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int().nonnegative(),
    products: z.array(productSchema).max(100),
  }),
});

export async function fetchLiveCatalog(
  signal?: AbortSignal,
): Promise<Product[]> {
  const response = await fetch("/api/products", {
    method: "GET",
    cache: "no-store",
    signal,
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Unable to load the product catalog");
  }

  const result = catalogResponseSchema.parse(
    await response.json(),
  );

  const { count, products } = result.data;

  if (
    count !== products.length ||
    new Set(products.map(p => p.id)).size !== count ||
    new Set(products.map(p => p.slug)).size !== count
  ) {
    throw new Error("Invalid product catalog response");
  }

  return products;
}
