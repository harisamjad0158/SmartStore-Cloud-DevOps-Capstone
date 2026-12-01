import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 bg-[#08182d] text-white">
      <div className="store-container grid gap-8 py-12 md:grid-cols-3">
        <section>
          <h2 className="mb-3 text-2xl font-bold">
            SmartStore
          </h2>
          <p className="text-sm text-slate-300">
            A cloud-native electronics storefront built
            as a Cloud and DevOps capstone project.
          </p>
        </section>

        <section>
          <h2 className="mb-3 font-semibold">Explore</h2>
          <div className="flex flex-col gap-2 text-sm text-slate-300">
            <Link href="/shop">All products</Link>
            <Link href="/shop?category=smartphones">
              Smartphones
            </Link>
            <Link href="/shop?category=laptops">
              Laptops
            </Link>
            <Link href="/cart">Shopping cart</Link>
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-semibold">
            About this store
          </h2>
          <p className="text-sm text-slate-300">
            Educational demonstration only.
            Prices and inventory are simulated.
            No real payments are processed.
          </p>
        </section>
      </div>

      <div className="border-t border-slate-700 py-4 text-center text-xs text-slate-400">
        SmartStore · Cloud &amp; DevOps Capstone
      </div>
    </footer>
  );
}
