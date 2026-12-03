"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCart } from "../../context/cart-context";
import { AuthNavigation } from "../auth/auth-navigation";

const categories = [
  ["Smartphones", "smartphones"],
  ["Laptops", "laptops"],
  ["Audio", "audio"],
  ["Wearables", "wearables"],
  ["Gaming", "gaming"],
  ["Tablets", "tablets"],
];

export function Header() {
  const router = useRouter();
  const { itemCount } = useCart();
  const [query, setQuery] = useState("");

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    router.push(
      `/shop?q=${encodeURIComponent(query.trim())}`,
    );
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="bg-[#08182d] py-2 text-center text-xs text-white">
        SmartStore — Electronics demonstration store
      </div>

      <div className="store-container store-header-grid">
        <Link
          href="/"
          className="store-header-logo text-2xl font-bold text-[#007bff]"
        >
          Smart<span className="text-[#08182d]">Store</span>
        </Link>

        <form
          onSubmit={search}
          role="search"
          className="store-header-search flex min-w-0"
        >
          <input
            aria-label="Search products"
            placeholder="Search electronics..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 rounded-l-md border border-slate-300 px-4 py-3"
          />

          <button
            type="submit"
            className="rounded-r-md bg-blue-600 px-5 text-white"
          >
            Search
          </button>
        </form>

        <div className="store-header-actions flex min-w-0 flex-wrap items-center justify-end gap-3">
          <AuthNavigation />

          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center whitespace-nowrap font-semibold text-slate-900"
          >
            Cart ({itemCount})
          </Link>
        </div>
      </div>

      <nav
        aria-label="Main navigation"
        className="border-t border-slate-100 bg-slate-50"
      >
        <div className="store-container flex flex-wrap gap-x-6 gap-y-2 py-3 text-sm font-medium">
          <Link href="/">Home</Link>
          <Link href="/shop">All products</Link>

          {categories.map(([name, slug]) => (
            <Link
              key={slug}
              href={`/shop?category=${slug}`}
              className="hover:text-blue-600"
            >
              {name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
