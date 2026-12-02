import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireCustomer: vi.fn(),
  createOrder: vi.fn(),
  listCustomerOrders: vi.fn(),
}));

vi.mock("../../src/lib/security/customer-auth", () => ({
  requireCustomer: mocks.requireCustomer,
  AuthenticationError: class extends Error {
    constructor(
      public readonly status: number,
      message: string,
    ) {
      super(message);
    }
  },
}));

vi.mock("../../src/repositories/order-repository", () => ({
  createOrder: mocks.createOrder,
  listCustomerOrders: mocks.listCustomerOrders,
}));

import { GET, POST } from "../../src/app/api/orders/route";

import {
  AuthenticationError,
} from "../../src/lib/security/customer-auth";

import { OrderError } from "../../src/services/orders";

const checkout = {
  items: [{ productId: "p001", quantity: 1 }],
  idempotencyKey:
    "550e8400-e29b-41d4-a716-446655440000",
};

const order = {
  id: "order-a",
  customerId: "customer-a",
  subtotalCents: 129900,
  currency: "EUR",
  status: "confirmed",
  paymentMethod: "simulation",
  paymentStatus: "simulated",
  items: [],
  createdAt: "2026-12-01T00:00:00Z",
};

function request(
  body: unknown = checkout,
  contentType = "application/json",
) {
  return new Request("http://localhost/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      Authorization: "Bearer test-token",
    },
    body: JSON.stringify(body),
  });
}

function getRequest() {
  return new Request("http://localhost/api/orders");
}

describe("Orders REST API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.requireCustomer.mockResolvedValue({
      uid: "customer-a",
    });

    mocks.createOrder.mockResolvedValue({
      order,
      replayed: false,
    });

    mocks.listCustomerOrders.mockResolvedValue([order]);
  });

  it("creates an order with HTTP 201", async () => {
    const response = await POST(request());

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { order, replayed: false },
    });
  });

  it("uses authenticated customer identity", async () => {
    await POST(request());

    expect(mocks.createOrder).toHaveBeenCalledWith(
      "customer-a",
      checkout,
    );
  });

  it("returns HTTP 200 for an identical retry", async () => {
    mocks.createOrder.mockResolvedValue({
      order,
      replayed: true,
    });

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: { replayed: true },
    });
  });

  it("returns customer order history", async () => {
    const response = await GET(getRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { count: 1, orders: [order] },
    });
  });

  it("isolates order history by authenticated UID", async () => {
    mocks.requireCustomer.mockResolvedValue({
      uid: "customer-b",
    });

    await GET(getRequest());

    expect(mocks.listCustomerOrders)
      .toHaveBeenCalledWith("customer-b");
  });

  it("returns empty order history", async () => {
    mocks.listCustomerOrders.mockResolvedValue([]);

    const response = await GET(getRequest());

    expect(await response.json()).toMatchObject({
      data: { count: 0, orders: [] },
    });
  });

  it("rejects unauthenticated checkout", async () => {
    mocks.requireCustomer.mockRejectedValue(
      new AuthenticationError(401, "Authentication required"),
    );

    expect((await POST(request())).status).toBe(401);
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated order history", async () => {
    mocks.requireCustomer.mockRejectedValue(
      new AuthenticationError(401, "Authentication required"),
    );

    expect((await GET(getRequest())).status).toBe(401);
    expect(mocks.listCustomerOrders).not.toHaveBeenCalled();
  });

  it("rejects unverified customers", async () => {
    mocks.requireCustomer.mockRejectedValue(
      new AuthenticationError(403, "Email verification required"),
    );

    expect((await POST(request())).status).toBe(403);
  });

  it("rejects unsupported content types", async () => {
    const response = await POST(
      request(checkout, "text/plain"),
    );

    expect(response.status).toBe(415);
  });

  it("accepts JSON with a charset", async () => {
    const response = await POST(
      request(checkout, "application/json; charset=utf-8"),
    );

    expect(response.status).toBe(201);
  });

  it("rejects malformed JSON", async () => {
    const response = await POST(new Request(
      "http://localhost/api/orders",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalid-json",
      },
    ));

    expect(response.status).toBe(400);
  });

  it("rejects a missing request body", async () => {
    const response = await POST(new Request(
      "http://localhost/api/orders",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      },
    ));

    expect(response.status).toBe(400);
  });

  it("rejects oversized payloads", async () => {
    const response = await POST(
      request({ data: "a".repeat(17000) }),
    );

    expect(response.status).toBe(413);
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it("rejects empty carts", async () => {
    const response = await POST(
      request({ ...checkout, items: [] }),
    );

    expect(response.status).toBe(400);
  });

  it("rejects client-controlled prices", async () => {
    const response = await POST(request({
      ...checkout,
      subtotalCents: 1,
    }));

    expect(response.status).toBe(400);
  });

  it("rejects client-controlled customer identity", async () => {
    const response = await POST(request({
      ...checkout,
      customerId: "customer-b",
    }));

    expect(response.status).toBe(400);
  });

  it.each([
    ["PRODUCT_NOT_FOUND", 404],
    ["INSUFFICIENT_STOCK", 409],
    ["IDEMPOTENCY_CONFLICT", 409],
    ["INVALID_ORDER", 400],
    ["INVALID_QUANTITY", 400],
    ["DUPLICATE_PRODUCT", 400],
  ])("maps %s to HTTP %s", async (code, status) => {
    mocks.createOrder.mockRejectedValue(
      new OrderError(code, "Order rejected"),
    );

    expect((await POST(request())).status).toBe(status);
  });

  it("does not expose internal database errors", async () => {
    mocks.createOrder.mockRejectedValue(
      new Error("Sensitive database information"),
    );

    const response = await POST(request());

    expect(response.status).toBe(500);
    expect(await response.text())
      .not.toContain("Sensitive database information");
  });

  it("handles order history database failures", async () => {
    mocks.listCustomerOrders.mockRejectedValue(
      new Error("Database unavailable"),
    );

    expect((await GET(getRequest())).status).toBe(500);
  });

  it("prevents caching private order responses", async () => {
    const response = await GET(getRequest());

    expect(response.headers.get("cache-control"))
      .toBe("private, no-store");
  });

  it("sets content-type security protection", async () => {
    const response = await POST(request());

    expect(response.headers.get("x-content-type-options"))
      .toBe("nosniff");
  });
});
