import { logger } from "@/lib/observability/logger";
import { observeHttp } from "@/lib/observability/http";
import { apiSuccess, apiError } from "@/lib/api/response";
import { catalogFiltersSchema } from "@/lib/validation/product";
import { listProducts } from "@/repositories/product-repository";
import { filterProducts } from "@/services/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleGET(request: Request) {
  const params = new URL(request.url).searchParams;

  const allowed = new Set([
    "query", "category", "brand", "inStock", "sort",
  ]);

  for (const key of params.keys()) {
    if (!allowed.has(key) || params.getAll(key).length > 1) {
      return apiError(
        "INVALID_FILTERS",
        "Unknown or repeated query parameter",
        400,
      );
    }
  }

  const stock = params.get("inStock");

  if (stock !== null && stock !== "true" && stock !== "false") {
    return apiError(
      "INVALID_FILTERS",
      "inStock must be true or false",
      400,
    );
  }

  const parsed = catalogFiltersSchema.safeParse({
    query: params.get("query") ?? undefined,
    category: params.get("category") ?? undefined,
    brand: params.get("brand") ?? undefined,
    sort: params.get("sort") ?? undefined,
    inStock: stock === null ? undefined : stock === "true",
  });

  if (!parsed.success) {
    return apiError(
      "INVALID_FILTERS",
      "Invalid product filters",
      400,
    );
  }

  try {
    const products = await listProducts();

    const results = filterProducts(
      products,
      parsed.data,
    );

    return apiSuccess({
      products: results,
      count: results.length,
    });
  } catch {
    logger.error({ event: "product_catalog_failed" });

    return apiError(
      "CATALOG_UNAVAILABLE",
      "Product catalog temporarily unavailable",
      503,
    );
  }
}

export const GET = observeHttp(
  "GET", "/api/products", handleGET,
);
