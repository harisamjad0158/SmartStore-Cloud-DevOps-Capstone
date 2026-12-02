import Link from "next/link";
import type { Metadata } from "next";

import { ProductCard } from "../../components/catalog/product-card";
import { filterProducts } from "../../services/catalog";
import { listProducts } from "../../repositories/product-repository";
import type { ProductCategory } from "../../types/product";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop",
};

const categories: ProductCategory[] = [
  "smartphones",
  "laptops",
  "audio",
  "wearables",
  "gaming",
  "tablets",
];

const sortOptions = [
  "price-asc",
  "price-desc",
  "name",
] as const;

type SortOption = (typeof sortOptions)[number];

interface ShopPageProps {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}

function readValue(
  value: string | string[] | undefined,
): string {
  return typeof value === "string" ? value : "";
}

export default async function ShopPage({
  searchParams,
}: ShopPageProps) {
  const params = await searchParams;

  const query = readValue(params.q).slice(0, 200);
  const rawCategory = readValue(params.category);
  const rawSort = readValue(params.sort);
  const brand = readValue(params.brand).slice(0, 100);
  const inStock = params.inStock === "true";

  const category = categories.find(
    (entry) => entry === rawCategory,
  );

  const sort: SortOption | undefined =
    sortOptions.find((entry) => entry === rawSort);

  const products = await listProducts();
  const results = filterProducts(products, {
    query,
    category,
    brand,
    inStock,
    sort,
  });

  return (
    <div className="store-container store-section">
      <h1 className="store-heading">Shop Electronics</h1>

      <form
        action="/shop"
        method="get"
        className="mb-8 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-3"
      >
        <label className="flex flex-col gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={query}
            placeholder="Search products"
            className="rounded-md border bg-white p-3"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Category
          <select
            name="category"
            defaultValue={category ?? ""}
            className="rounded-md border bg-white p-3"
          >
            <option value="">All categories</option>

            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Brand
          <select
            name="brand"
            defaultValue={brand}
            className="rounded-md border bg-white p-3"
          >
            <option value="">All brands</option>
            <option value="Samsung">Samsung</option>
            <option value="Apple">Apple</option>
            <option value="Sony">Sony</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Sort by
          <select
            name="sort"
            defaultValue={sort ?? ""}
            className="rounded-md border bg-white p-3"
          >
            <option value="">Default</option>
            <option value="price-asc">Lowest price</option>
            <option value="price-desc">Highest price</option>
            <option value="name">Product name</option>
          </select>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="inStock"
            value="true"
            defaultChecked={inStock}
          />
          In stock only
        </label>

        <div className="flex items-end gap-3">
          <button type="submit" className="btn-primary">
            Apply filters
          </button>

          <Link href="/shop" className="btn-secondary">
            Reset
          </Link>
        </div>
      </form>

      <p className="mb-5 text-sm text-slate-600">
        {results.length} products found
      </p>

      {results.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-10 text-center">
          <h2 className="mb-3 text-xl font-semibold">
            No matching products
          </h2>

          <Link href="/shop" className="btn-primary">
            Browse all products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {results.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      )}
    </div>
  );
}
