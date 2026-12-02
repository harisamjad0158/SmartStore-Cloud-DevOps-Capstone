import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock("../../src/lib/security/admin-auth", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("../../src/repositories/product-repository", () => ({
  listProducts: mocks.listProducts,
}));

vi.mock(
  "../../src/repositories/admin-product-repository",
  async importOriginal => ({
    ...await importOriginal<object>(),
    createProduct: mocks.createProduct,
    updateProduct: mocks.updateProduct,
    deleteProduct: mocks.deleteProduct,
  }),
);

import {
  GET,
  POST,
} from "../../src/app/api/admin/products/route";

import {
  PUT,
  DELETE,
} from "../../src/app/api/admin/products/[id]/route";

import {
  AuthenticationError,
} from "../../src/lib/security/customer-auth";

import {
  AdminProductError,
} from "../../src/repositories/admin-product-repository";

const product = {
  id: "test-product",
  slug: "test-product",
  name: "Test Headphones",
  brand: "SmartStore",
  category: "audio",
  description: "Integration test product",
  priceCents: 10000,
  currency: "EUR",
  stock: 10,
  image: "/images/products/test-product.webp",
  featured: false,
};

const { id, ...fields } = product;

const update = {
  ...fields,
  stock: 5,
  expectedStock: 10,
};

function context(productId = id) {
  return {
    params: Promise.resolve({ id: productId }),
  };
}

function request(
  method: string,
  body?: unknown,
) {
  return new Request(
    "http://localhost/api/admin/products",
    {
      method,
      headers: {
        Authorization: "Bearer test-token",
        "Content-Type": "application/json",
      },
      body: body === undefined
        ? undefined
        : JSON.stringify(body),
    },
  );
}

describe("Administrator REST API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.requireAdmin.mockResolvedValue({
      uid: "admin-test",
    });

    mocks.listProducts.mockResolvedValue([product]);
    mocks.createProduct.mockResolvedValue(product);

    mocks.updateProduct.mockResolvedValue({
      ...product,
      stock: 5,
    });

    mocks.deleteProduct.mockResolvedValue(undefined);
  });

  it.each([401, 403])(
    "rejects unauthorized GET with %s",
    async status => {
      mocks.requireAdmin.mockRejectedValue(
        new AuthenticationError(status, "Denied"),
      );

      const response = await GET(request("GET"));

      expect(response.status).toBe(status);
      expect(mocks.listProducts).not.toHaveBeenCalled();
    },
  );

  it("lists products for administrators", async () => {
    const response = await GET(request("GET"));

    expect(response.status).toBe(200);
    expect((await response.json()).data.count).toBe(1);
  });

  it("creates a valid product", async () => {
    const response = await POST(request("POST", product));

    expect(response.status).toBe(201);
    expect(mocks.createProduct)
      .toHaveBeenCalledWith(product);
  });

  it("rejects unauthorized creation", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new AuthenticationError(403, "Denied"),
    );

    const response = await POST(request("POST", product));

    expect(response.status).toBe(403);
    expect(mocks.createProduct).not.toHaveBeenCalled();
  });

  it("rejects invalid creation data", async () => {
    const response = await POST(request("POST", {
      ...product,
      stock: -1,
    }));

    expect(response.status).toBe(400);
    expect(mocks.createProduct).not.toHaveBeenCalled();
  });

  it("rejects duplicate products", async () => {
    mocks.createProduct.mockRejectedValue(
      new AdminProductError(
        "PRODUCT_EXISTS",
        "Product already exists",
        409,
      ),
    );

    expect(
      (await POST(request("POST", product))).status,
    ).toBe(409);
  });

  it("updates a valid product", async () => {
    const response = await PUT(
      request("PUT", update),
      context(),
    );

    expect(response.status).toBe(200);
    expect(mocks.updateProduct)
      .toHaveBeenCalledWith(id, update);
  });

  it("rejects unauthorized updates", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new AuthenticationError(403, "Denied"),
    );

    const response = await PUT(
      request("PUT", update),
      context(),
    );

    expect(response.status).toBe(403);
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it("rejects invalid product identifiers", async () => {
    const response = await PUT(
      request("PUT", update),
      context("../invalid"),
    );

    expect(response.status).toBe(400);
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it("requires expected inventory", async () => {
    const response = await PUT(
      request("PUT", fields),
      context(),
    );

    expect(response.status).toBe(400);
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it("reports inventory conflicts", async () => {
    mocks.updateProduct.mockRejectedValue(
      new AdminProductError(
        "INVENTORY_CONFLICT",
        "Inventory changed",
        409,
      ),
    );

    const response = await PUT(
      request("PUT", update),
      context(),
    );

    expect(response.status).toBe(409);
  });

  it("deletes an authorized product", async () => {
    const response = await DELETE(
      request("DELETE"),
      context(),
    );

    expect(response.status).toBe(200);
    expect(mocks.deleteProduct)
      .toHaveBeenCalledWith(id);

    expect((await response.json()).data.deleted)
      .toBe(true);
  });

  it("rejects unauthorized deletion", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new AuthenticationError(403, "Denied"),
    );

    const response = await DELETE(
      request("DELETE"),
      context(),
    );

    expect(response.status).toBe(403);
    expect(mocks.deleteProduct).not.toHaveBeenCalled();
  });

  it("rejects deletion of stocked products", async () => {
    mocks.deleteProduct.mockRejectedValue(
      new AdminProductError(
        "PRODUCT_HAS_STOCK",
        "Product has stock",
        409,
      ),
    );

    const response = await DELETE(
      request("DELETE"),
      context(),
    );

    expect(response.status).toBe(409);
  });

  it("reports missing products", async () => {
    mocks.deleteProduct.mockRejectedValue(
      new AdminProductError(
        "PRODUCT_NOT_FOUND",
        "Product not found",
        404,
      ),
    );

    const response = await DELETE(
      request("DELETE"),
      context(),
    );

    expect(response.status).toBe(404);
  });

  it("hides internal database errors", async () => {
    mocks.listProducts.mockRejectedValue(
      new Error("Private database information"),
    );

    const response = await GET(request("GET"));

    expect(response.status).toBe(500);
    expect(await response.text())
      .not.toContain("Private database information");
  });

  it("prevents caching administrator responses", async () => {
    const response = await GET(request("GET"));

    expect(response.headers.get("cache-control"))
      .toBe("no-store");
  });
});
