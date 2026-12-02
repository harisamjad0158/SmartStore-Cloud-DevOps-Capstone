import { describe, expect, it } from "vitest";

import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
} from "../../src/lib/validation/admin-product";

const product = {
  id: "test-product",
  slug: "test-product",
  name: "Test Headphones",
  brand: "SmartStore",
  category: "audio",
  description: "Test product description",
  priceCents: 10000,
  currency: "EUR",
  stock: 10,
  image: "/images/products/test-product.webp",
  featured: false,
};

const { id, ...fields } = product;

const update = {
  ...fields,
  expectedStock: 10,
};

describe("Administrator product validation", () => {
  it("accepts valid product creation", () => {
    expect(createProductSchema.parse(product))
      .toEqual(product);
  });

  it("accepts valid product updates", () => {
    expect(updateProductSchema.parse(update))
      .toEqual(update);
  });

  it("accepts zero inventory", () => {
    expect(createProductSchema.safeParse({
      ...product,
      stock: 0,
    }).success).toBe(true);
  });

  it.each([
    { stock: -1 },
    { stock: 1.5 },
    { stock: 1000001 },
    { priceCents: -1 },
    { priceCents: 12.5 },
    { priceCents: 100000001 },
    { currency: "USD" },
    { category: "invalid" },
    { slug: "Invalid Slug" },
    { id: "../products" },
    { name: "" },
    { brand: "" },
    { description: "" },
    { featured: "true" },
    { image: "https://example.com/image.webp" },
    { image: "/images/products/../secret.webp" },
    { admin: true },
  ])("rejects invalid creation data %j", patch => {
    expect(createProductSchema.safeParse({
      ...product,
      ...patch,
    }).success).toBe(false);
  });

  it.each([
    undefined,
    null,
    -1,
    1.5,
    1000001,
    "10",
  ])("rejects invalid expected stock %j", expectedStock => {
    expect(updateProductSchema.safeParse({
      ...update,
      expectedStock,
    }).success).toBe(false);
  });

  it("rejects product ID changes", () => {
    expect(updateProductSchema.safeParse({
      ...update,
      id,
    }).success).toBe(false);
  });

  it.each([
    "",
    "../product",
    "a/b",
    "invalid id",
    "a".repeat(101),
  ])("rejects invalid product ID %j", value => {
    expect(productIdSchema.safeParse(value).success)
      .toBe(false);
  });

  it.each([
    "p001",
    "test-product",
    "product_123",
  ])("accepts valid product ID %s", value => {
    expect(productIdSchema.parse(value)).toBe(value);
  });
});
