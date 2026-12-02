import { describe, expect, it } from "vitest";

import { calculateOrder } from "../../src/services/orders";
import { products } from "../../src/data/products";

const product = products[0];

describe("Server-side order calculation", () => {
  it("calculates a single product total", () => {
    const order = calculateOrder(
      [{ productId: product.id, quantity: 2 }],
      products,
    );

    expect(order.subtotalCents)
      .toBe(product.priceCents * 2);
  });

  it("calculates multiple product totals", () => {
    const order = calculateOrder([
      { productId: products[0].id, quantity: 2 },
      { productId: products[1].id, quantity: 3 },
    ], products);

    expect(order.subtotalCents).toBe(
      products[0].priceCents * 2 +
      products[1].priceCents * 3,
    );
  });

  it("preserves product information", () => {
    const order = calculateOrder(
      [{ productId: product.id, quantity: 1 }],
      products,
    );

    expect(order.items[0]).toEqual({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      quantity: 1,
      unitPriceCents: product.priceCents,
      totalCents: product.priceCents,
    });
  });

  it("rejects empty orders", () => {
    expect(() => calculateOrder([], products))
      .toThrow("Invalid order size");
  });

  it("rejects missing products", () => {
    expect(() => calculateOrder([
      { productId: "missing", quantity: 1 },
    ], products)).toThrow("Product is unavailable");
  });

  it("rejects insufficient stock", () => {
    expect(() => calculateOrder([
      {
        productId: product.id,
        quantity: product.stock + 1,
      },
    ], products)).toThrow("Insufficient stock");
  });

  it("accepts exact available stock", () => {
    const order = calculateOrder([
      {
        productId: product.id,
        quantity: product.stock,
      },
    ], products);

    expect(order.items[0].quantity)
      .toBe(product.stock);
  });

  it("rejects out-of-stock products", () => {
    expect(() => calculateOrder([
      { productId: product.id, quantity: 1 },
    ], [{ ...product, stock: 0 }]))
      .toThrow("Insufficient stock");
  });

  it.each([0, -1, 1.5, 101, NaN, Infinity])(
    "rejects invalid quantity %s",
    quantity => {
      expect(() => calculateOrder([
        { productId: product.id, quantity },
      ], products)).toThrow("Invalid product quantity");
    },
  );

  it("rejects duplicate product lines", () => {
    expect(() => calculateOrder([
      { productId: product.id, quantity: 1 },
      { productId: product.id, quantity: 2 },
    ], products)).toThrow("Duplicate product");
  });

  it.each([-1, 1.5, NaN, Infinity])(
    "rejects invalid price %s",
    priceCents => {
      expect(() => calculateOrder([
        { productId: product.id, quantity: 1 },
      ], [{ ...product, priceCents }]))
        .toThrow("Invalid product price");
    },
  );

  it("uses updated server-side prices", () => {
    const order = calculateOrder([
      { productId: product.id, quantity: 2 },
    ], [{ ...product, priceCents: 50000 }]);

    expect(order.subtotalCents).toBe(100000);
  });

  it("does not mutate the product inventory", () => {
    const original = JSON.stringify(products);

    calculateOrder([
      { productId: product.id, quantity: 1 },
    ], products);

    expect(JSON.stringify(products)).toBe(original);
  });

  it("rejects unsafe monetary totals", () => {
    expect(() => calculateOrder([
      { productId: product.id, quantity: 2 },
    ], [{
      ...product,
      priceCents: Number.MAX_SAFE_INTEGER,
    }])).toThrow("Invalid order total");
  });
});
