import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  readAdminJson,
  handleAdminError,
  RequestBodyError,
} from "../../src/lib/api/admin-response";

import {
  AuthenticationError,
} from "../../src/lib/security/customer-auth";

import {
  AdminProductError,
} from "../../src/repositories/admin-product-repository";

function request(
  body: string,
  contentType = "application/json",
) {
  return new Request(
    "http://localhost/api/admin/products",
    {
      method: "POST",
      headers: { "Content-Type": contentType },
      body,
    },
  );
}

describe("Administrator request parsing", () => {
  it("accepts valid JSON", async () => {
    await expect(
      readAdminJson(request('{"stock":10}')),
    ).resolves.toEqual({ stock: 10 });
  });

  it("accepts JSON charset parameters", async () => {
    await expect(readAdminJson(
      request(
        '{"stock":10}',
        "application/json; charset=utf-8",
      ),
    )).resolves.toEqual({ stock: 10 });
  });

  it("rejects unsupported content types", async () => {
    await expect(readAdminJson(
      request("hello", "text/plain"),
    )).rejects.toMatchObject({ status: 415 });
  });

  it("rejects malformed JSON", async () => {
    await expect(
      readAdminJson(request("{invalid")),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects empty JSON bodies", async () => {
    await expect(
      readAdminJson(request("")),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects missing request bodies", async () => {
    const input = new Request("http://localhost", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    await expect(readAdminJson(input))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects oversized declared bodies", async () => {
    const input = request("{}");

    input.headers.set("content-length", "32769");

    await expect(readAdminJson(input))
      .rejects.toMatchObject({ status: 413 });
  });

  it("rejects oversized actual bodies", async () => {
    const body = JSON.stringify({
      value: "x".repeat(32768),
    });

    await expect(readAdminJson(request(body)))
      .rejects.toMatchObject({ status: 413 });
  });

  it("measures UTF-8 bytes rather than characters", async () => {
    const body = JSON.stringify({
      value: "€".repeat(12000),
    });

    await expect(readAdminJson(request(body)))
      .rejects.toMatchObject({ status: 413 });
  });
});

describe("Administrator error responses", () => {
  it.each([
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
  ])("maps authentication error %s", async (status, code) => {
    const response = handleAdminError(
      new AuthenticationError(status, "Denied"),
    );

    expect(response.status).toBe(status);
    expect((await response.json()).error.code)
      .toBe(code);
  });

  it("maps repository conflicts", async () => {
    const response = handleAdminError(
      new AdminProductError(
        "INVENTORY_CONFLICT",
        "Inventory changed",
        409,
      ),
    );

    expect(response.status).toBe(409);
    expect((await response.json()).error.code)
      .toBe("INVENTORY_CONFLICT");
  });

  it("maps invalid request bodies", async () => {
    const response = handleAdminError(
      new RequestBodyError(413, "Too large"),
    );

    expect(response.status).toBe(413);
  });

  it("maps schema validation failures", async () => {
    const result = z.string().safeParse(123);

    if (result.success) {
      throw new Error("Expected validation failure");
    }

    const response = handleAdminError(result.error);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code)
      .toBe("VALIDATION_ERROR");
  });

  it("does not expose internal database errors", async () => {
    const response = handleAdminError(
      new Error("Sensitive database information"),
    );

    expect(response.status).toBe(500);
    expect(await response.text())
      .not.toContain("Sensitive database information");
  });

  it("prevents caching of error responses", () => {
    const response = handleAdminError(
      new AuthenticationError(403, "Denied"),
    );

    expect(response.headers.get("cache-control"))
      .toBe("no-store");
  });

  it("sets the nosniff security header", () => {
    const response = handleAdminError(
      new AuthenticationError(403, "Denied"),
    );

    expect(response.headers.get("x-content-type-options"))
      .toBe("nosniff");
  });
});
