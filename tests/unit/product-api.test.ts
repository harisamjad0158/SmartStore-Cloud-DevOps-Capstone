// @vitest-environment node

import {
  beforeEach, describe, expect, it, vi,
} from "vitest";

import { products } from "../../src/data/products";

vi.mock(
  "../../src/repositories/product-repository",
  () => ({
    listProducts: vi.fn(),
    findProductBySlug: vi.fn(),
  }),
);

import {
  listProducts,
  findProductBySlug,
} from "../../src/repositories/product-repository";

import { GET as getProducts } from
  "../../src/app/api/products/route";

import { GET as getProduct } from
  "../../src/app/api/products/[slug]/route";

import { GET as getHealth } from
  "../../src/app/api/health/route";

function request(query = "") {
  return new Request(
    "http://localhost/api/products" + query,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listProducts).mockResolvedValue(products);
});

describe("Product catalog API", () => {
  it("returns all ten products", async () => {
    const response = await getProducts(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.count).toBe(10);
    expect(body.data.products).toHaveLength(10);
  });

  it("filters products by category", async () => {
    const response = await getProducts(
      request("?category=audio"),
    );

    const body = await response.json();

    expect(body.data.count).toBe(2);
    expect(body.data.products).toEqual(
      products.filter(p => p.category === "audio"),
    );
  });

  it("searches case-insensitively", async () => {
    const response = await getProducts(
      request("?query=SAMSUNG"),
    );

    expect((await response.json()).data.count).toBe(3);
  });

  it("filters products by brand", async () => {
    const response = await getProducts(
      request("?brand=Apple"),
    );

    expect((await response.json()).data.count).toBe(5);
  });

  it("sorts prices ascending", async () => {
    const response = await getProducts(
      request("?sort=price-asc"),
    );

    const body = await response.json();

    const prices = body.data.products.map(
      (p: { priceCents: number }) => p.priceCents,
    );

    expect(prices).toEqual(
      [...prices].sort((a, b) => a - b),
    );
  });

  it("returns an empty result for unmatched searches", async () => {
    const response = await getProducts(
      request("?query=nonexistent-product"),
    );

    expect((await response.json()).data.count).toBe(0);
  });

  it.each([
    "?category=invalid",
    "?sort=invalid",
    "?inStock=yes",
    "?unknown=value",
    "?query=a&query=b",
  ])("rejects invalid query %s", async (query) => {
    const response = await getProducts(request(query));

    expect(response.status).toBe(400);
    expect(listProducts).not.toHaveBeenCalled();
  });

  it("handles database failure safely", async () => {
    vi.mocked(listProducts).mockRejectedValue(
      new Error("private database error"),
    );

    const response = await getProducts(request());
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.success).toBe(false);
    expect(JSON.stringify(body)).not.toContain(
      "private database error",
    );
  });

  it("disables response caching", async () => {
    const response = await getProducts(request());

    expect(response.headers.get("Cache-Control"))
      .toBe("no-store");
  });
});

describe("Product details API", () => {
  it("returns an existing product", async () => {
    vi.mocked(findProductBySlug)
      .mockResolvedValue(products[0]);

    const response = await getProduct(request(), {
      params: Promise.resolve({
        slug: products[0].slug,
      }),
    });

    expect(response.status).toBe(200);
    expect((await response.json()).data)
      .toEqual(products[0]);
  });

  it("returns 404 for a missing product", async () => {
    vi.mocked(findProductBySlug).mockResolvedValue(null);

    const response = await getProduct(request(), {
      params: Promise.resolve({ slug: "missing-product" }),
    });

    expect(response.status).toBe(404);
  });

  it("rejects an invalid slug", async () => {
    const response = await getProduct(request(), {
      params: Promise.resolve({ slug: "../invalid" }),
    });

    expect(response.status).toBe(400);
    expect(findProductBySlug).not.toHaveBeenCalled();
  });

  it("handles database errors", async () => {
    vi.mocked(findProductBySlug)
      .mockRejectedValue(new Error("database failure"));

    const response = await getProduct(request(), {
      params: Promise.resolve({ slug: products[0].slug }),
    });

    expect(response.status).toBe(503);
  });
});

describe("Application health API", () => {
  it("reports healthy without accessing Firestore", async () => {
    const response = await getHealth();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.status).toBe("healthy");
    expect(listProducts).not.toHaveBeenCalled();
  });
});
