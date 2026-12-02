import { describe, expect, it } from "vitest";
import { checkoutSchema } from "../../src/lib/validation/order";

function validRequest() {
  return {
    items: [{ productId: "p001", quantity: 1 }],
    idempotencyKey:
      "550e8400-e29b-41d4-a716-446655440000",
  };
}

describe("Checkout validation", () => {
  it("accepts a valid checkout request", () => {
    expect(
      checkoutSchema.safeParse(validRequest()).success,
    ).toBe(true);
  });

  it("rejects empty carts", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      items: [],
    }).success).toBe(false);
  });

  it.each([0, -1, 1.5, 101, NaN, Infinity, "2"])(
    "rejects invalid quantity %s",
    quantity => {
      expect(checkoutSchema.safeParse({
        ...validRequest(),
        items: [{ productId: "p001", quantity }],
      }).success).toBe(false);
    },
  );

  it.each(["", "../p001", "a/b", "a b", "a".repeat(101)])(
    "rejects invalid product ID %s",
    productId => {
      expect(checkoutSchema.safeParse({
        ...validRequest(),
        items: [{ productId, quantity: 1 }],
      }).success).toBe(false);
    },
  );

  it("rejects duplicate products", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      items: [
        { productId: "p001", quantity: 1 },
        { productId: "p001", quantity: 2 },
      ],
    }).success).toBe(false);
  });

  it("rejects more than 50 product lines", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      items: Array.from({ length: 51 }, (_, index) => ({
        productId: `p${index}`,
        quantity: 1,
      })),
    }).success).toBe(false);
  });

  it("rejects invalid idempotency keys", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      idempotencyKey: "invalid",
    }).success).toBe(false);
  });

  it("rejects missing idempotency keys", () => {
    expect(checkoutSchema.safeParse({
      items: validRequest().items,
    }).success).toBe(false);
  });

  it("rejects client-controlled prices", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      items: [{
        productId: "p001",
        quantity: 1,
        priceCents: 1,
      }],
    }).success).toBe(false);
  });

  it("rejects client-controlled customer identity", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      customerId: "another-customer",
    }).success).toBe(false);
  });

  it("rejects client-controlled order status", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      status: "confirmed",
    }).success).toBe(false);
  });

  it("accepts the maximum valid quantity", () => {
    expect(checkoutSchema.safeParse({
      ...validRequest(),
      items: [{ productId: "p001", quantity: 100 }],
    }).success).toBe(true);
  });
});
