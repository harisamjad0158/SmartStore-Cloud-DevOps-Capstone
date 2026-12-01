import { describe, expect, it } from "vitest";
import { products } from "../../src/data/products";
import {
  productSchema,
  catalogFiltersSchema,
} from "../../src/lib/validation/product";

const product = products[0];

describe("Product validation", () => {
  it("accepts every seed product", () => {
    for (const item of products) {
      expect(productSchema.parse(item)).toEqual(item);
    }
  });

  it.each([
    { priceCents: -1 },
    { priceCents: 10.5 },
    { priceCents: NaN },
    { priceCents: Infinity },
    { priceCents: 100000001 },
    { stock: -1 },
    { stock: 1.5 },
    { stock: 1000001 },
    { currency: "USD" },
    { category: "unknown" },
    { name: "" },
    { brand: " " },
    { description: "" },
    { slug: "../invalid" },
    { id: "invalid/id" },
    { image: "https://example.com/image.webp" },
    { image: "/images/products/../secret.webp" },
    { featured: "true" },
  ])("rejects invalid fields: %j", (patch) => {
    expect(
      productSchema.safeParse({
        ...product,
        ...patch,
      }).success,
    ).toBe(false);
  });

  it("accepts zero inventory", () => {
    expect(
      productSchema.safeParse({
        ...product,
        stock: 0,
      }).success,
    ).toBe(true);
  });

  it("accepts maximum inventory", () => {
    expect(
      productSchema.safeParse({
        ...product,
        stock: 1000000,
      }).success,
    ).toBe(true);
  });
});

describe("Catalog filter validation", () => {
  it("accepts empty filters", () => {
    expect(catalogFiltersSchema.parse({})).toEqual({});
  });

  it("accepts valid combined filters", () => {
    expect(catalogFiltersSchema.safeParse({
      query: "Samsung",
      category: "smartphones",
      brand: "Samsung",
      inStock: true,
      sort: "price-asc",
    }).success).toBe(true);
  });

  it.each([
    { category: "invalid" },
    { sort: "invalid" },
    { query: "x".repeat(201) },
    { brand: "x".repeat(101) },
    { inStock: "true" },
  ])("rejects invalid filters: %j", (filters) => {
    expect(
      catalogFiltersSchema.safeParse(filters).success,
    ).toBe(false);
  });
});
