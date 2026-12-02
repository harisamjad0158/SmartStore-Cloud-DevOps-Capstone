import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  submitCheckout,
  fetchCustomerOrders,
} from "../../src/services/order-client";

const mockFetch = vi.fn();

const checkout = {
  items: [{ productId: "p001", quantity: 1 }],
  idempotencyKey:
    "550e8400-e29b-41d4-a716-446655440000",
};

const order = {
  id: "order-a",
  customerId: "customer-a",
  items: [],
  subtotalCents: 129900,
  currency: "EUR",
  status: "confirmed",
  paymentMethod: "simulation",
  paymentStatus: "simulated",
  createdAt: "2026-12-01T00:00:00Z",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

describe("Authenticated order client", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("submits a valid checkout", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { order, replayed: false },
    }, 201));

    expect(await submitCheckout("token", checkout))
      .toEqual({ order, replayed: false });
  });

  it("sends Firebase authentication headers", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { order, replayed: false },
    }, 201));

    await submitCheckout("test-token", checkout);

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/orders",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
          "Content-Type": "application/json",
        }),
        cache: "no-store",
      }),
    );
  });

  it("preserves the idempotency key", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { order, replayed: true },
    }));

    await submitCheckout("token", checkout);

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/orders",
      expect.objectContaining({
        body: JSON.stringify(checkout),
      }),
    );
  });

  it("accepts an idempotent replay", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { order, replayed: true },
    }));

    expect(await submitCheckout("token", checkout))
      .toMatchObject({ replayed: true });
  });

  it("rejects empty tokens before sending requests", async () => {
    await expect(submitCheckout("", checkout))
      .rejects.toMatchObject({ status: 401 });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects invalid carts before sending requests", async () => {
    await expect(submitCheckout("token", {
      ...checkout,
      items: [],
    })).rejects.toThrow();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([400, 401, 403, 404, 409, 413, 415, 500])(
    "handles HTTP %s failures",
    async status => {
      mockFetch.mockResolvedValue(response({
        success: false,
        error: { message: "Order rejected" },
      }, status));

      await expect(submitCheckout("token", checkout))
        .rejects.toMatchObject({
          status,
          message: "Order rejected",
        });
    },
  );

  it("handles network failures", async () => {
    mockFetch.mockRejectedValue(
      new Error("Network unavailable"),
    );

    await expect(submitCheckout("token", checkout))
      .rejects.toThrow("Network unavailable");
  });

  it("rejects missing response data", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
    }));

    await expect(submitCheckout("token", checkout))
      .rejects.toThrow("Invalid order response");
  });

  it("retrieves customer orders", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { count: 1, orders: [order] },
    }));

    expect(await fetchCustomerOrders("token"))
      .toEqual({ count: 1, orders: [order] });
  });

  it("supports empty order history", async () => {
    mockFetch.mockResolvedValue(response({
      success: true,
      data: { count: 0, orders: [] },
    }));

    expect(await fetchCustomerOrders("token"))
      .toEqual({ count: 0, orders: [] });
  });

  it("supports request cancellation", async () => {
    const controller = new AbortController();

    mockFetch.mockResolvedValue(response({
      success: true,
      data: { count: 0, orders: [] },
    }));

    await fetchCustomerOrders(
      "token",
      controller.signal,
    );

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/orders",
      expect.objectContaining({
        method: "GET",
        signal: controller.signal,
        cache: "no-store",
      }),
    );
  });

  it("rejects malformed JSON responses", async () => {
    mockFetch.mockResolvedValue(
      new Response("invalid JSON"),
    );

    await expect(fetchCustomerOrders("token"))
      .rejects.toThrow();
  });
});
