import Link from "next/link";

import { Hero } from "../components/storefront/hero";
import { Categories } from "../components/storefront/categories";
import { Promotions } from "../components/storefront/promotions";
import { ProductCard } from "../components/catalog/product-card";
import { listFeaturedProducts } from "../repositories/product-repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featured = await listFeaturedProducts();

  return (
    <div className="store-container pt-6">
      <Hero />

      <Categories />

      <section className="store-section border-t border-slate-200">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Featured Products
          </h2>

          <Link
            href="/shop"
            className="text-sm font-semibold text-blue-700"
          >
            View all products
          </Link>
        </div>

        <div className="product-grid">
          {featured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      </section>

      <Promotions />

      <section className="my-8 rounded-xl bg-slate-50 p-8">
        <h2 className="mb-5 text-center text-xl font-bold">
          Explore SmartStore
        </h2>

        <div className="grid gap-6 text-center sm:grid-cols-3">
          <div>
            <h3 className="font-semibold">Product discovery</h3>
            <p className="text-sm text-slate-600">
              Browse and compare electronics.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Shopping cart</h3>
            <p className="text-sm text-slate-600">
              Save and manage selected products.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Demo storefront</h3>
            <p className="text-sm text-slate-600">
              Explore a cloud-native shopping experience.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
