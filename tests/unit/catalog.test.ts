import { describe, expect, it } from "vitest";
import { products } from "../../src/data/products";
import {
  searchProducts,
  getProductBySlug,
  getFeaturedProducts,
  formatPrice,
} from "../../src/services/catalog";

describe("Product catalog integrity", () => {
  it("contains ten products", () => {
    expect(products).toHaveLength(10);
  });

  it("contains unique product IDs", () => {
    expect(new Set(products.map(p => p.id)).size)
      .toBe(products.length);
  });

  it("contains unique product slugs", () => {
    expect(new Set(products.map(p => p.slug)).size)
      .toBe(products.length);
  });

  it("contains valid integer prices", () => {
    expect(products.every(p =>
      Number.isSafeInteger(p.priceCents) &&
      p.priceCents > 0
    )).toBe(true);
  });

  it("contains valid stock quantities", () => {
    expect(products.every(p =>
      Number.isSafeInteger(p.stock) && p.stock >= 0
    )).toBe(true);
  });

  it("uses EUR consistently", () => {
    expect(products.every(p => p.currency === "EUR"))
      .toBe(true);
  });
});

describe("Catalog search", () => {
  it("returns all products without filters", () => {
    expect(searchProducts()).toHaveLength(10);
  });

  it("searches case-insensitively", () => {
    expect(searchProducts({ query: "SAMSUNG" }))
      .toHaveLength(3);
  });

  it("trims search whitespace", () => {
    expect(searchProducts({ query: " Samsung " }))
      .toHaveLength(3);
  });

  it("returns no unknown products", () => {
    expect(searchProducts({ query: "unknown-123" }))
      .toEqual([]);
  });

  it("filters by category", () => {
    expect(searchProducts({ category: "smartphones" }))
      .toHaveLength(4);
  });

  it("filters by brand", () => {
    expect(searchProducts({ brand: "apple" }))
      .toHaveLength(5);
  });

  it("combines category and brand filters", () => {
    expect(searchProducts({
      category: "audio",
      brand: "Sony",
    })).toHaveLength(1);
  });

  it("filters available products", () => {
    expect(searchProducts({ inStock: true })
      .every(p => p.stock > 0)).toBe(true);
  });

  it("sorts prices ascending", () => {
    const prices = searchProducts({
      sort: "price-asc",
    }).map(p => p.priceCents);

    expect(prices).toEqual(
      [...prices].sort((a, b) => a - b),
    );
  });

  it("sorts prices descending", () => {
    const prices = searchProducts({
      sort: "price-desc",
    }).map(p => p.priceCents);

    expect(prices).toEqual(
      [...prices].sort((a, b) => b - a),
    );
  });

  it("sorts product names", () => {
    const names = searchProducts({
      sort: "name",
    }).map(p => p.name);

    expect(names).toEqual(
      [...names].sort((a, b) => a.localeCompare(b)),
    );
  });

  it("does not mutate the catalog order", () => {
    const before = products.map(p => p.id);
    searchProducts({ sort: "price-desc" });
    expect(products.map(p => p.id)).toEqual(before);
  });
});

describe("Product lookup", () => {
  it("finds Samsung Galaxy S26 Ultra", () => {
    expect(getProductBySlug(
      "samsung-galaxy-s26-ultra",
    )?.brand).toBe("Samsung");
  });

  it("handles unknown slugs", () => {
    expect(getProductBySlug("missing")).toBeUndefined();
  });

  it("returns featured products only", () => {
    const featured = getFeaturedProducts();

    expect(featured).not.toHaveLength(0);
    expect(featured.every(p => p.featured)).toBe(true);
  });

  it("formats euro prices", () => {
    expect(formatPrice(129900)).toContain("1.299,00");
    expect(formatPrice(129900)).toContain("€");
  });
});
