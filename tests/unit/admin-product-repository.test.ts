import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => {
  const transaction = {
    get: vi.fn(),
    create: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  };

  const reference = { id: "test-product" };

  const query = {
    limit: vi.fn(),
  };

  const collection = {
    doc: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
  };

  return {
    transaction,
    reference,
    query,
    collection,
    getAdminFirestore: vi.fn(),
    runTransaction: vi.fn(),
  };
});

vi.mock("../../src/lib/firebase/admin", () => ({
  getAdminFirestore: mocks.getAdminFirestore,
}));

import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../src/repositories/admin-product-repository";

import type { Product } from "../../src/types/product";

const product: Product = {
  id: "test-product",
  slug: "test-product",
  name: "Test Headphones",
  brand: "SmartStore",
  category: "audio",
  description: "Test product",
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

function existing(data = product) {
  return {
    exists: true,
    data: () => data,
  };
}

describe("Administrator product repository", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.collection.doc.mockReturnValue(mocks.reference);
    mocks.collection.where.mockReturnValue(mocks.query);
    mocks.collection.limit.mockReturnValue(mocks.query);
    mocks.query.limit.mockReturnValue(mocks.query);

    mocks.getAdminFirestore.mockReturnValue({
      collection: () => mocks.collection,
      runTransaction: mocks.runTransaction,
    });

    mocks.runTransaction.mockImplementation(
      callback => callback(mocks.transaction),
    );
  });

  it("creates a product transactionally", async () => {
    mocks.transaction.get
      .mockResolvedValueOnce({ exists: false })
      .mockResolvedValueOnce({ empty: true })
      .mockResolvedValueOnce({ size: 10 });

    await expect(createProduct(product))
      .resolves.toEqual(product);

    expect(mocks.transaction.create)
      .toHaveBeenCalledWith(mocks.reference, product);
  });

  it("rejects duplicate product IDs", async () => {
    mocks.transaction.get.mockResolvedValue(existing());

    await expect(createProduct(product))
      .rejects.toMatchObject({
        code: "PRODUCT_EXISTS",
        status: 409,
      });

    expect(mocks.transaction.create)
      .not.toHaveBeenCalled();
  });

  it("rejects duplicate slugs", async () => {
    mocks.transaction.get
      .mockResolvedValueOnce({ exists: false })
      .mockResolvedValueOnce({ empty: false });

    await expect(createProduct(product))
      .rejects.toMatchObject({ code: "SLUG_EXISTS" });

    expect(mocks.transaction.create)
      .not.toHaveBeenCalled();
  });

  it("enforces catalog capacity", async () => {
    mocks.transaction.get
      .mockResolvedValueOnce({ exists: false })
      .mockResolvedValueOnce({ empty: true })
      .mockResolvedValueOnce({ size: 100 });

    await expect(createProduct(product))
      .rejects.toMatchObject({ code: "CATALOG_CAPACITY" });

    expect(mocks.transaction.create)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid creation before database access", async () => {
    await expect(createProduct({
      ...product,
      stock: -1,
    })).rejects.toThrow();

    expect(mocks.getAdminFirestore)
      .not.toHaveBeenCalled();
  });

  it("updates product inventory transactionally", async () => {
    mocks.transaction.get
      .mockResolvedValueOnce(existing())
      .mockResolvedValueOnce({ docs: [{ id }] });

    const result = await updateProduct(id, update);

    expect(result.stock).toBe(5);
    expect(result.id).toBe(id);
    expect(result).not.toHaveProperty("expectedStock");

    expect(mocks.transaction.set)
      .toHaveBeenCalledWith(mocks.reference, result);
  });

  it("rejects missing products during updates", async () => {
    mocks.transaction.get.mockResolvedValue({
      exists: false,
    });

    await expect(updateProduct(id, update))
      .rejects.toMatchObject({ code: "PRODUCT_NOT_FOUND" });

    expect(mocks.transaction.set).not.toHaveBeenCalled();
  });

  it("rejects stale inventory updates", async () => {
    mocks.transaction.get.mockResolvedValue(
      existing({ ...product, stock: 8 }),
    );

    await expect(updateProduct(id, update))
      .rejects.toMatchObject({ code: "INVENTORY_CONFLICT" });

    expect(mocks.transaction.set).not.toHaveBeenCalled();
  });

  it("rejects another product's slug", async () => {
    mocks.transaction.get
      .mockResolvedValueOnce(existing())
      .mockResolvedValueOnce({
        docs: [{ id: "another-product" }],
      });

    await expect(updateProduct(id, update))
      .rejects.toMatchObject({ code: "SLUG_EXISTS" });

    expect(mocks.transaction.set).not.toHaveBeenCalled();
  });

  it("rejects invalid update identifiers", async () => {
    await expect(updateProduct("../invalid", update))
      .rejects.toThrow();

    expect(mocks.getAdminFirestore)
      .not.toHaveBeenCalled();
  });

  it("deletes products with zero inventory", async () => {
    mocks.transaction.get.mockResolvedValue(
      existing({ ...product, stock: 0 }),
    );

    await deleteProduct(id);

    expect(mocks.transaction.delete)
      .toHaveBeenCalledWith(mocks.reference);
  });

  it("rejects deletion of stocked products", async () => {
    mocks.transaction.get.mockResolvedValue(existing());

    await expect(deleteProduct(id))
      .rejects.toMatchObject({ code: "PRODUCT_HAS_STOCK" });

    expect(mocks.transaction.delete)
      .not.toHaveBeenCalled();
  });

  it("rejects deletion of missing products", async () => {
    mocks.transaction.get.mockResolvedValue({
      exists: false,
    });

    await expect(deleteProduct(id))
      .rejects.toMatchObject({ code: "PRODUCT_NOT_FOUND" });

    expect(mocks.transaction.delete)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid deletion identifiers", async () => {
    await expect(deleteProduct("../invalid"))
      .rejects.toThrow();

    expect(mocks.getAdminFirestore)
      .not.toHaveBeenCalled();
  });

  it("propagates database transaction failures", async () => {
    mocks.runTransaction.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(createProduct(product))
      .rejects.toThrow("Database unavailable");
  });
});
