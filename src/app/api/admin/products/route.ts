import { requireAdmin } from "@/lib/security/admin-auth";
import { apiSuccess } from "@/lib/api/response";

import {
  handleAdminError,
  readAdminJson,
} from "@/lib/api/admin-response";

import {
  createProductSchema,
} from "@/lib/validation/admin-product";

import {
  listProducts,
} from "@/repositories/product-repository";

import {
  createProduct,
} from "@/repositories/admin-product-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);

    const products = await listProducts();

    return apiSuccess({
      count: products.length,
      products,
    });
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);

    const input = createProductSchema.parse(
      await readAdminJson(request),
    );

    const product = await createProduct(input);

    return apiSuccess({ product }, 201);
  } catch (error) {
    return handleAdminError(error);
  }
}
