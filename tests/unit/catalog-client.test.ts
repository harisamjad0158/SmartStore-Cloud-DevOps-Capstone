import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { fetchLiveCatalog } from "../../src/services/catalog-client";
import { products } from "../../src/data/products";

const fetchMock = vi.fn();

function mockResponse(body: unknown, status = 200) {
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function validResponse() {
  return {
    success: true,
    data: {
      count: products.length,
      products,
    },
  };
}

describe("Live catalog client", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a valid catalog", async () => {
    mockResponse(validResponse());

    await expect(fetchLiveCatalog())
      .resolves.toEqual(products);
  });

  it("uses the correct API endpoint", async () => {
    mockResponse(validResponse());

    await fetchLiveCatalog();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
      }),
    );
  });

  it("requests JSON", async () => {
    mockResponse(validResponse());

    await fetchLiveCatalog();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products",
      expect.objectContaining({
        headers: { Accept: "application/json" },
      }),
    );
  });

  it("passes the abort signal", async () => {
    mockResponse(validResponse());

    const controller = new AbortController();

    await fetchLiveCatalog(controller.signal);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  it("accepts an empty catalog", async () => {
    mockResponse({
      success: true,
      data: { count: 0, products: [] },
    });

    await expect(fetchLiveCatalog()).resolves.toEqual([]);
  });

  it.each([400, 401, 403, 404, 429, 500, 503])(
    "rejects HTTP %i",
    async (status) => {
      mockResponse({}, status);

      await expect(fetchLiveCatalog())
        .rejects.toThrow("Unable to load");
    },
  );

  it("handles network failure", async () => {
    fetchMock.mockRejectedValue(new Error("Network error"));

    await expect(fetchLiveCatalog())
      .rejects.toThrow("Network error");
  });

  it("rejects malformed responses", async () => {
    mockResponse({ invalid: true });

    await expect(fetchLiveCatalog()).rejects.toThrow();
  });

  it("rejects unsuccessful responses", async () => {
    mockResponse({
      ...validResponse(),
      success: false,
    });

    await expect(fetchLiveCatalog()).rejects.toThrow();
  });

  it("rejects incorrect product counts", async () => {
    mockResponse({
      success: true,
      data: { count: 999, products },
    });

    await expect(fetchLiveCatalog())
      .rejects.toThrow("Invalid product catalog");
  });

  it("rejects duplicate product IDs", async () => {
    mockResponse({
      success: true,
      data: {
        count: 2,
        products: [
          products[0],
          { ...products[1], id: products[0].id },
        ],
      },
    });

    await expect(fetchLiveCatalog())
      .rejects.toThrow("Invalid product catalog");
  });

  it("rejects duplicate product slugs", async () => {
    mockResponse({
      success: true,
      data: {
        count: 2,
        products: [
          products[0],
          { ...products[1], slug: products[0].slug },
        ],
      },
    });

    await expect(fetchLiveCatalog())
      .rejects.toThrow("Invalid product catalog");
  });

  it("rejects negative prices", async () => {
    mockResponse({
      success: true,
      data: {
        count: 1,
        products: [{ ...products[0], priceCents: -1 }],
      },
    });

    await expect(fetchLiveCatalog()).rejects.toThrow();
  });

  it("rejects negative stock", async () => {
    mockResponse({
      success: true,
      data: {
        count: 1,
        products: [{ ...products[0], stock: -1 }],
      },
    });

    await expect(fetchLiveCatalog()).rejects.toThrow();
  });

  it("rejects invalid JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError("Invalid JSON");
      },
    });

    await expect(fetchLiveCatalog())
      .rejects.toThrow("Invalid JSON");
  });
});
