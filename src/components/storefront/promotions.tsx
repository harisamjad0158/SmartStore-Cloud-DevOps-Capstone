import Link from "next/link";
import { ProductImage } from "../ui/product-image";

export function Promotions() {
  return (
    <section className="grid gap-5 py-8 lg:grid-cols-2">
      <article className="grid items-center gap-4 rounded-xl bg-[#08182d] p-6 text-white sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm text-blue-300">
            Gaming collection
          </p>

          <h2 className="mb-3 text-3xl font-bold">
            Next-level gaming
          </h2>

          <p className="mb-5 text-sm text-slate-300">
            Explore the PlayStation collection.
          </p>

          <Link
            href="/shop?category=gaming"
            className="btn-primary"
          >
            Explore gaming
          </Link>
        </div>

        <ProductImage
          src="/images/products/sony-playstation-5.webp"
          alt="Sony PlayStation 5"
        />
      </article>

      <article className="grid items-center gap-4 rounded-xl bg-blue-50 p-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-blue-700">
            Samsung collection
          </p>

          <h2 className="mb-3 text-3xl font-bold">
            Galaxy S26 Series
          </h2>

          <p className="mb-5 text-sm text-slate-600">
            Discover Galaxy S26, S26+ and S26 Ultra.
          </p>

          <Link
            href="/shop?q=Samsung"
            className="btn-primary"
          >
            Explore Galaxy
          </Link>
        </div>

        <ProductImage
          src="/images/products/samsung-galaxy-s26-ultra.webp"
          alt="Samsung Galaxy S26 Ultra"
        />
      </article>
    </section>
  );
}
