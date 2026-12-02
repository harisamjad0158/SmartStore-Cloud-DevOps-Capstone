import { requireAdmin } from "@/lib/security/admin-auth";
import { apiSuccess } from "@/lib/api/response";

import {
  handleAdminError,
  readAdminJson,
} from "@/lib/api/admin-response";

import {
  productIdSchema,
  updateProductSchema,
} from "@/lib/validation/admin-product";

import {
  updateProduct,
  deleteProduct,
} from "@/repositories/admin-product-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(
  request: Request,
  context: RouteContext,
) {
  try {
    await requireAdmin(request);

    const { id } = await context.params;
    const productId = productIdSchema.parse(id);

    const input = updateProductSchema.parse(
      await readAdminJson(request),
    );

    const product = await updateProduct(
      productId,
      input,
    );

    return apiSuccess({ product });
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext,
) {
  try {
    await requireAdmin(request);

    const { id } = await context.params;
    const productId = productIdSchema.parse(id);

    await deleteProduct(productId);

    return apiSuccess({
      id: productId,
      deleted: true,
    });
  } catch (error) {
    return handleAdminError(error);
  }
}
