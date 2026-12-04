import { logger } from "@/lib/observability/logger";
import { metrics } from "@/lib/observability/metrics";
import { observeHttp } from "@/lib/observability/http";
import { NextResponse } from "next/server";

import {
  requireCustomer,
  AuthenticationError,
} from "../../../lib/security/customer-auth";

import { checkoutSchema } from "../../../lib/validation/order";

import {
  createOrder,
  listCustomerOrders,
} from "../../../repositories/order-repository";

import { OrderError } from "../../../services/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16384;

function respond(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function failure(
  status: number,
  code: string,
  message: string,
) {
  return respond({
    success: false,
    error: { code, message },
  }, status);
}

function handleError(error: unknown) {
  if (error instanceof AuthenticationError) {
    return failure(
      error.status,
      "AUTHENTICATION_FAILED",
      error.message,
    );
  }

  if (error instanceof OrderError) {
    const status =
      error.code === "PRODUCT_NOT_FOUND" ? 404 :
      [
        "INSUFFICIENT_STOCK",
        "IDEMPOTENCY_CONFLICT",
      ].includes(error.code) ? 409 :
      [
        "INVALID_ORDER",
        "INVALID_QUANTITY",
        "DUPLICATE_PRODUCT",
      ].includes(error.code) ? 400 : 500;

    return failure(
      status,
      status === 500 ? "INTERNAL_ERROR" : error.code,
      status === 500
        ? "Unable to process order"
        : error.message,
    );
  }

  logger.error({ event: "order_request_failed" });

  return failure(
    500,
    "INTERNAL_ERROR",
    "Unable to process order",
  );
}

async function handleGET(request: Request) {
  try {
    const customer = await requireCustomer(request);

    const orders = await listCustomerOrders(
      customer.uid,
    );

    return respond({
      success: true,
      data: {
        count: orders.length,
        orders,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

async function handlePOST(request: Request) {
  try {
    const customer = await requireCustomer(request);

    const contentType = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (contentType !== "application/json") {
      return failure(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "JSON request required",
      );
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return failure(
        400,
        "INVALID_REQUEST",
        "Request body required",
      );
    }

    const decoder = new TextDecoder();
    let raw = "";
    let bytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        bytes += value.byteLength;

        if (bytes > MAX_BODY_BYTES) {
          await reader.cancel();

          return failure(
            413,
            "PAYLOAD_TOO_LARGE",
            "Request body too large",
          );
        }

        raw += decoder.decode(value, {
          stream: true,
        });
      }

      raw += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    let body: unknown;

    try {
      body = JSON.parse(raw);
    } catch {
      return failure(
        400,
        "INVALID_JSON",
        "Invalid JSON request",
      );
    }

    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return failure(
        400,
        "INVALID_CHECKOUT",
        "Invalid checkout request",
      );
    }

    const result = await createOrder(
      customer.uid,
      parsed.data,
    );

    metrics.orders.inc({
      outcome: result.replayed ? "replayed" : "created",
    });

    return respond({
      success: true,
      data: result,
    }, result.replayed ? 200 : 201);
  } catch (error) {
    return handleError(error);
  }
}

export const GET = observeHttp(
  "GET", "/api/orders", handleGET,
);

export const POST = observeHttp(
  "POST", "/api/orders", handlePOST,
);
