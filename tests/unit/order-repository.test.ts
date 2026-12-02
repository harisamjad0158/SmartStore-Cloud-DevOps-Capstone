import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  getAll: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  runTransaction: vi.fn(),
  list: vi.fn(),
}));

vi.mock("../../src/lib/firebase/admin", () => {
  function reference(path: string) {
    return {
      path,
      doc: (id: string) => reference(`${path}/${id}`),
      collection: (name: string) =>
        reference(`${path}/${name}`),
      orderBy: () => ({
        limit: () => ({ get: mocks.list }),
      }),
    };
  }

  return {
    getAdminFirestore: () => ({
      collection: (name: string) => reference(name),
      runTransaction: mocks.runTransaction,
    }),
  };
});

import {
  createOrder,
  listCustomerOrders,
} from "../../src/repositories/order-repository";

import {
  createOrderFingerprint,
} from "../../src/lib/security/order-idempotency";

import { products } from "../../src/data/products";

const product = products[0];

const checkout = {
  items: [{ productId: product.id, quantity: 2 }],
  idempotencyKey:
    "550e8400-e29b-41d4-a716-446655440000",
};

function snapshot(data = product) {
  return {
    exists: true,
    id: data.id,
    data: () => data,
  };
}

describe("Firestore order repository", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.runTransaction.mockImplementation(
      async callback => callback({
        get: mocks.get,
        getAll: mocks.getAll,
        update: mocks.update,
        create: mocks.create,
      }),
    );

    mocks.get.mockResolvedValue({ exists: false });
    mocks.getAll.mockResolvedValue([snapshot()]);
    mocks.list.mockResolvedValue({ docs: [] });
  });

  it("creates a confirmed simulated order", async () => {
    const result = await createOrder("customer-a", checkout);

    expect(result.replayed).toBe(false);
    expect(result.order).toMatchObject({
      customerId: "customer-a",
      subtotalCents: product.priceCents * 2,
      currency: "EUR",
      status: "confirmed",
      paymentStatus: "simulated",
    });
  });

  it("deducts the correct inventory quantity", async () => {
    await createOrder("customer-a", checkout);

    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        path: `products/${product.id}`,
      }),
      { stock: product.stock - 2 },
    );
  });

  it("uses one transaction for order and stock writes", async () => {
    await createOrder("customer-a", checkout);

    expect(mocks.runTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("stores orders under the authenticated customer", async () => {
    const result = await createOrder("customer-a", checkout);

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        path: `customers/customer-a/orders/${result.order.id}`,
      }),
      expect.objectContaining({
        order: result.order,
        requestFingerprint:
          createOrderFingerprint(checkout.items),
      }),
    );
  });

  it("uses current database prices", async () => {
    mocks.getAll.mockResolvedValue([
      snapshot({ ...product, priceCents: 10000 }),
    ]);

    const result = await createOrder("customer-a", checkout);

    expect(result.order.subtotalCents).toBe(20000);
  });

  it("rejects insufficient stock without requesting writes", async () => {
    mocks.getAll.mockResolvedValue([
      snapshot({ ...product, stock: 1 }),
    ]);

    await expect(createOrder("customer-a", checkout))
      .rejects.toThrow();

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects missing products without requesting writes", async () => {
    mocks.getAll.mockResolvedValue([{ exists: false }]);

    await expect(createOrder("customer-a", checkout))
      .rejects.toMatchObject({
        code: "PRODUCT_NOT_FOUND",
      });

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects inconsistent product document IDs", async () => {
    mocks.getAll.mockResolvedValue([{
      ...snapshot(),
      id: "incorrect-id",
    }]);

    await expect(createOrder("customer-a", checkout))
      .rejects.toThrow("Product ID mismatch");

    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects corrupted product data", async () => {
    mocks.getAll.mockResolvedValue([
      snapshot({ ...product, priceCents: -1 }),
    ]);

    await expect(createOrder("customer-a", checkout))
      .rejects.toThrow();

    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("returns an existing order without deducting stock", async () => {
    const existing = { id: "existing-order" };

    mocks.get.mockResolvedValue({
      exists: true,
      data: () => ({
        order: existing,
        requestFingerprint:
          createOrderFingerprint(checkout.items),
      }),
    });

    const result = await createOrder("customer-a", checkout);

    expect(result).toEqual({
      order: existing,
      replayed: true,
    });

    expect(mocks.getAll).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects reuse of a key with changed checkout contents", async () => {
    mocks.get.mockResolvedValue({
      exists: true,
      data: () => ({
        requestFingerprint: "different-fingerprint",
      }),
    });

    await expect(createOrder("customer-a", checkout))
      .rejects.toMatchObject({
        code: "IDEMPOTENCY_CONFLICT",
      });

    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects invalid requests before opening a transaction", async () => {
    await expect(createOrder("customer-a", {
      ...checkout,
      items: [],
    })).rejects.toThrow();

    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it("propagates transaction failures", async () => {
    mocks.runTransaction.mockRejectedValue(
      new Error("Transaction failed"),
    );

    await expect(createOrder("customer-a", checkout))
      .rejects.toThrow("Transaction failed");
  });

  it("returns empty customer order history", async () => {
    expect(await listCustomerOrders("customer-a"))
      .toEqual([]);
  });

  it("returns stored order records", async () => {
    const order = { id: "order-a" };

    mocks.list.mockResolvedValue({
      docs: [{ data: () => ({ order }) }],
    });

    expect(await listCustomerOrders("customer-a"))
      .toEqual([order]);
  });
});
