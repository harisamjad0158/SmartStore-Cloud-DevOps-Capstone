import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { cache } from "react";
import { findProductBySlug, listProducts } from "../../../repositories/product-repository";

import { ProductCard } from "../../../components/catalog/product-card";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

const getProduct = cache(findProductBySlug);

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  return {
    title: product?.name ?? "Product not found",
  };
}

export default async function ProductPage({
  params,
}: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  const products = await listProducts();
  const related = products
    .filter(
      (entry) =>
        entry.category === product.category &&
        entry.id !== product.id,
    )
    .slice(0, 4);

  return (
    <div className="store-container store-section">
      <Link
        href="/shop"
        className="mb-6 inline-block text-blue-700"
      >
        Back to shop
      </Link>

      <div className="grid gap-8 md:grid-cols-2">
        <ProductCard product={product} />

        <section>
          <p className="text-sm uppercase text-blue-700">
            {product.brand}
          </p>

          <h1 className="mb-4 text-4xl font-bold">
            {product.name}
          </h1>

          <p className="mb-6 text-slate-600">
            {product.description}
          </p>

          <dl className="space-y-4 rounded-xl bg-slate-50 p-6">
            <div>
              <dt className="font-semibold">Category</dt>
              <dd>{product.category}</dd>
            </div>

            <div>
              <dt className="font-semibold">Availability</dt>
              <dd>
                {product.stock > 0
                  ? `${product.stock} units in demo inventory`
                  : "Out of stock"}
              </dd>
            </div>

            <div>
              <dt className="font-semibold">Store information</dt>
              <dd>Demonstration product listing.</dd>
            </div>
          </dl>
        </section>
      </div>

      {related.length > 0 && (
        <section className="store-section">
          <h2 className="store-heading">Related Products</h2>

          <div className="product-grid">
            {related.map((entry) => (
              <ProductCard key={entry.id} product={entry} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
