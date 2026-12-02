import type {
  CheckoutRequest,
  Order,
} from "../types/order";

import { checkoutSchema } from "../lib/validation/order";

export class OrderClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "OrderClientError";
  }
}

async function orderRequest<T>(
  token: string,
  method: "GET" | "POST",
  body?: CheckoutRequest,
  signal?: AbortSignal,
): Promise<T> {
  if (!token.trim()) {
    throw new OrderClientError(
      401,
      "Authentication required",
    );
  }

  const response = await fetch("/api/orders", {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(body
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal,
  });

  const result = await response.json();

  if (!response.ok || result.success !== true) {
    throw new OrderClientError(
      response.status,
      result.error?.message ?? "Unable to process order",
    );
  }

  if (!result.data) {
    throw new Error("Invalid order response");
  }

  return result.data as T;
}

export async function submitCheckout(
  token: string,
  request: CheckoutRequest,
): Promise<{ order: Order; replayed: boolean }> {
  const validated = checkoutSchema.parse(request);

  return orderRequest(
    token,
    "POST",
    validated,
  );
}

export async function fetchCustomerOrders(
  token: string,
  signal?: AbortSignal,
): Promise<{ count: number; orders: Order[] }> {
  return orderRequest(
    token,
    "GET",
    undefined,
    signal,
  );
}
