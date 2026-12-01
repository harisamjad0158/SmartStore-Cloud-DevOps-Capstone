import { describe, expect, it } from "vitest";
import { products } from "../../src/data/products";
import {
  addToCart,
  removeFromCart,
  updateCartQuantity,
  calculateSubtotal,
  getCartItemCount,
} from "../../src/services/cart";

const product = products[0]!;
const secondProduct = products[1]!;

describe("Shopping cart", () => {
  it("adds a product to an empty cart", () => {
    expect(addToCart([], product)).toEqual([
      { productId: product.id, quantity: 1 },
    ]);
  });

  it("merges duplicate products", () => {
    const cart = addToCart([], product);
    expect(addToCart(cart, product)[0]?.quantity)
      .toBe(2);
  });

  it("supports multiple products", () => {
    const cart = addToCart([], product);
    expect(addToCart(cart, secondProduct))
      .toHaveLength(2);
  });

  it("does not mutate the original cart", () => {
    const cart = addToCart([], product);
    addToCart(cart, product);
    expect(cart[0]?.quantity).toBe(1);
  });

  it.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid quantity %s",
    (quantity) => {
      expect(() => addToCart([], product, quantity))
        .toThrow("Invalid quantity");
    },
  );

  it("rejects quantities exceeding stock", () => {
    expect(() => addToCart(
      [], product, product.stock + 1,
    )).toThrow("Insufficient stock");
  });

  it("rejects cumulative quantities exceeding stock", () => {
    const cart = addToCart([], product, product.stock);
    expect(() => addToCart(cart, product))
      .toThrow("Insufficient stock");
  });

  it("rejects out-of-stock products", () => {
    expect(() => addToCart(
      [], { ...product, stock: 0 },
    )).toThrow("Insufficient stock");
  });

  it("removes a product", () => {
    const cart = addToCart([], product);
    expect(removeFromCart(cart, product.id))
      .toEqual([]);
  });

  it("handles removal of an unknown product", () => {
    const cart = addToCart([], product);
    expect(removeFromCart(cart, "missing"))
      .toEqual(cart);
  });

  it("updates product quantity", () => {
    const cart = addToCart([], product);
    expect(updateCartQuantity(cart, product, 3)[0]
      ?.quantity).toBe(3);
  });

  it("rejects invalid quantity updates", () => {
    const cart = addToCart([], product);
    expect(() => updateCartQuantity(cart, product, 0))
      .toThrow("Invalid quantity");
  });

  it("rejects updates exceeding stock", () => {
    const cart = addToCart([], product);
    expect(() => updateCartQuantity(
      cart, product, product.stock + 1,
    )).toThrow("Insufficient stock");
  });

  it("calculates an empty cart subtotal", () => {
    expect(calculateSubtotal([], products)).toBe(0);
  });

  it("calculates accurate integer-cent totals", () => {
    let cart = addToCart([], product, 2);
    cart = addToCart(cart, secondProduct);

    expect(calculateSubtotal(cart, products)).toBe(
      product.priceCents * 2 + secondProduct.priceCents,
    );
  });

  it("rejects unknown products during calculation", () => {
    expect(() => calculateSubtotal([
      { productId: "missing", quantity: 1 },
    ], products)).toThrow("Unknown product");
  });

  it("rejects invalid quantities during calculation", () => {
    expect(() => calculateSubtotal([
      { productId: product.id, quantity: -1 },
    ], products)).toThrow("Invalid quantity");
  });

  it("counts all item quantities", () => {
    let cart = addToCart([], product, 2);
    cart = addToCart(cart, secondProduct, 3);

    expect(getCartItemCount(cart)).toBe(5);
  });

  it("counts an empty cart", () => {
    expect(getCartItemCount([])).toBe(0);
  });
});
