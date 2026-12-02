import { describe, expect, it } from "vitest";

import {
  createOrderId,
  createOrderFingerprint,
} from "../../src/lib/security/order-idempotency";

const key = "550e8400-e29b-41d4-a716-446655440000";

const items = [
  { productId: "p001", quantity: 1 },
  { productId: "p002", quantity: 2 },
];

describe("Order idempotency", () => {
  it("generates deterministic order IDs", () => {
    expect(createOrderId("customer-a", key))
      .toBe(createOrderId("customer-a", key));
  });

  it("isolates customer order IDs", () => {
    expect(createOrderId("customer-a", key))
      .not.toBe(createOrderId("customer-b", key));
  });

  it("generates different IDs for different keys", () => {
    expect(createOrderId("customer-a", key))
      .not.toBe(createOrderId(
        "customer-a",
        "550e8400-e29b-41d4-a716-446655440001",
      ));
  });

  it("produces a valid Firestore document ID", () => {
    expect(createOrderId("customer-a", key))
      .toMatch(/^[a-f0-9]{64}$/);
  });

  it("normalizes UUID letter case", () => {
    expect(createOrderId("customer-a", key))
      .toBe(createOrderId(
        "customer-a",
        key.toUpperCase(),
      ));
  });

  it("produces deterministic fingerprints", () => {
    expect(createOrderFingerprint(items))
      .toBe(createOrderFingerprint(items));
  });

  it("ignores product ordering", () => {
    expect(createOrderFingerprint(items))
      .toBe(createOrderFingerprint(
        [...items].reverse(),
      ));
  });

  it("detects changed quantities", () => {
    expect(createOrderFingerprint(items))
      .not.toBe(createOrderFingerprint([
        { productId: "p001", quantity: 3 },
        items[1],
      ]));
  });

  it("detects removed products", () => {
    expect(createOrderFingerprint(items))
      .not.toBe(createOrderFingerprint([items[0]]));
  });

  it("detects added products", () => {
    expect(createOrderFingerprint(items))
      .not.toBe(createOrderFingerprint([
        ...items,
        { productId: "p003", quantity: 1 },
      ]));
  });

  it("does not mutate the request", () => {
    const before = JSON.stringify(items);

    createOrderFingerprint(items);

    expect(JSON.stringify(items)).toBe(before);
  });

  it("detects changed product IDs", () => {
    expect(createOrderFingerprint(items))
      .not.toBe(createOrderFingerprint([
        { productId: "p004", quantity: 1 },
        items[1],
      ]));
  });
});
