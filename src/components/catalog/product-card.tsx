"use client";

import Link from "next/link";
import { useState } from "react";

import type { Product } from "../../types/product";
import { formatPrice } from "../../services/catalog";
import { useCart } from "../../context/cart-context";
import { ProductImage } from "../ui/product-image";

export function ProductCard({
  product,
}: {
  product: Product;
}) {
  const { addItem, ready } = useCart();
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  function handleAdd() {
    try {
      addItem(product);
      setFailed(false);
      setMessage("Added to cart");
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to add product",
      );
    }
  }

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`}>
        <ProductImage
          src={product.image}
          alt={product.name}
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-2">
        <p className="text-xs uppercase tracking-wide text-slate-500">
          {product.brand}
        </p>

        <Link
          href={`/products/${product.slug}`}
          className="font-semibold text-slate-900 hover:text-blue-600"
        >
          {product.name}
        </Link>

        <p className="text-sm text-slate-500">
          {product.description}
        </p>

        <p className="mt-auto text-xl font-bold text-slate-900">
          {formatPrice(product.priceCents)}
        </p>

        <p className={
          product.stock > 0
            ? "text-xs text-green-700"
            : "text-xs text-red-700"
        }>
          {product.stock > 0 ? "In stock" : "Out of stock"}
        </p>

        <button
          type="button"
          className="btn-primary w-full"
          disabled={!ready || product.stock === 0}
          onClick={handleAdd}
        >
          Add to cart
        </button>

        <p
          aria-live="polite"
          className={`min-h-5 text-xs ${
            failed ? "text-red-700" : "text-green-700"
          }`}
        >
          {message}
        </p>
      </div>
    </article>
  );
}
