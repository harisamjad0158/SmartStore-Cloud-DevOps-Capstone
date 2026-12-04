import { logger } from "@/lib/observability/logger";
import { ZodError } from "zod";
import { apiError } from "./response";
import { AuthenticationError } from "../security/customer-auth";
import { AdminProductError } from "../../repositories/admin-product-repository";

export class RequestBodyError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "RequestBodyError";
  }
}

export async function readAdminJson(
  request: Request,
): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new RequestBodyError(
      415,
      "JSON content required",
    );
  }

  const maxBytes = 32768;

  if (
    Number(request.headers.get("content-length")) > maxBytes
  ) {
    throw new RequestBodyError(
      413,
      "Request body too large",
    );
  }

  if (!request.body) {
    throw new RequestBodyError(400, "Request body required");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });

  let bytes = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      bytes += value.byteLength;

      if (bytes > maxBytes) {
        await reader.cancel().catch(() => undefined);

        throw new RequestBodyError(
          413,
          "Request body too large",
        );
      }

      body += decoder.decode(value, { stream: true });
    }

    body += decoder.decode();

    return JSON.parse(body);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      throw error;
    }

    throw new RequestBodyError(400, "Invalid JSON body");
  } finally {
    reader.releaseLock();
  }
}

export function handleAdminError(error: unknown) {
  if (error instanceof AuthenticationError) {
    return apiError(
      error.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN",
      error.message,
      error.status,
    );
  }

  if (error instanceof AdminProductError) {
    return apiError(
      error.code,
      error.message,
      error.status,
    );
  }

  if (error instanceof RequestBodyError) {
    return apiError(
      "INVALID_REQUEST_BODY",
      error.message,
      error.status,
    );
  }

  if (error instanceof ZodError) {
    return apiError(
      "VALIDATION_ERROR",
      "Invalid product data",
      400,
    );
  }

  logger.error({ event: "admin_product_request_failed" });

  return apiError(
    "INTERNAL_ERROR",
    "Unable to process administrator request",
    500,
  );
}
