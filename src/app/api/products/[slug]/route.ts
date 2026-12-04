import { logger } from "@/lib/observability/logger";
import { observeHttp } from "@/lib/observability/http";
import { apiSuccess, apiError } from "@/lib/api/response";
import { findProductBySlug } from "@/repositories/product-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

async function handleGET(
  _request: Request,
  context: RouteContext,
) {
  const { slug } = await context.params;

  if (
    slug.length > 150 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    return apiError(
      "INVALID_SLUG",
      "Invalid product identifier",
      400,
    );
  }

  try {
    const product = await findProductBySlug(slug);

    if (!product) {
      return apiError(
        "PRODUCT_NOT_FOUND",
        "Product not found",
        404,
      );
    }

    return apiSuccess(product);
  } catch {
    logger.error({ event: "product_lookup_failed" });

    return apiError(
      "CATALOG_UNAVAILABLE",
      "Product temporarily unavailable",
      503,
    );
  }
}

export const GET = observeHttp(
  "GET", "/api/products/[slug]", handleGET,
);
