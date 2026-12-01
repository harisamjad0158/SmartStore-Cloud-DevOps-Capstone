import Link from "next/link";
import { ProductImage } from "../ui/product-image";

export function Hero() {
  return (
    <section className="overflow-hidden rounded-xl bg-gradient-to-br from-[#08182d] via-[#0759bd] to-[#007bff] text-white">
      <div className="grid items-center gap-8 p-8 md:grid-cols-2 md:p-14">
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-blue-200">
            Discover smarter technology
          </p>

          <h1 className="mb-5 text-4xl font-bold leading-tight md:text-6xl">
            Upgrade Your Digital World
          </h1>

          <p className="mb-7 max-w-lg text-blue-100">
            Explore smartphones, laptops, headphones,
            gaming consoles and everyday electronics.
          </p>

          <Link
            href="/shop"
            className="inline-flex rounded-md bg-white px-6 py-3 font-semibold text-blue-700"
          >
            Shop now
          </Link>
        </div>

        <ProductImage
          src="/images/products/sony-wh-1000xm5.webp"
          alt="Sony WH-1000XM5 headphones"
          priority
        />
      </div>
    </section>
  );
}
