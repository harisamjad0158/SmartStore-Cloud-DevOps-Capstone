import { z } from "zod";

import {
  productSchema,
} from "../lib/validation/product";

import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  type ProductUpdate,
} from "../lib/validation/admin-product";

import type { Product } from "../types/product";

const catalogResponse = z.object({
  count: z.number().int().nonnegative(),
  products: z.array(productSchema).max(100),
}).refine(value => value.count === value.products.length);

const productResponse = z.object({
  product: productSchema,
});

const deleteResponse = z.object({
  id: productIdSchema,
  deleted: z.literal(true),
});

export class AdminClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdminClientError";
  }
}

async function adminRequest<T>(
  path: string,
  token: string,
  method: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(body === undefined
        ? {}
        : { "Content-Type": "application/json" }),
    },
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success !== true) {
    throw new AdminClientError(
      response.status,
      typeof result?.error?.message === "string"
        ? result.error.message
        : "Administrator request failed",
    );
  }

  return schema.parse(result.data);
}

export async function fetchAdminProducts(token: string) {
  return adminRequest(
    "/api/admin/products",
    token,
    "GET",
    catalogResponse,
  );
}

export async function createAdminProduct(
  token: string,
  product: Product,
) {
  return adminRequest(
    "/api/admin/products",
    token,
    "POST",
    productResponse,
    createProductSchema.parse(product),
  );
}

export async function updateAdminProduct(
  token: string,
  id: string,
  product: ProductUpdate,
) {
  const safeId = productIdSchema.parse(id);

  return adminRequest(
    `/api/admin/products/${encodeURIComponent(safeId)}`,
    token,
    "PUT",
    productResponse,
    updateProductSchema.parse(product),
  );
}

export async function deleteAdminProduct(
  token: string,
  id: string,
) {
  const safeId = productIdSchema.parse(id);

  return adminRequest(
    `/api/admin/products/${encodeURIComponent(safeId)}`,
    token,
    "DELETE",
    deleteResponse,
  );
}
