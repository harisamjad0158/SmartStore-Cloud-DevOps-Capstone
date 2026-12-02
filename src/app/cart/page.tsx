"use client";

import Link from "next/link";
import { useState } from "react";

import { useCart } from "../../context/cart-context";

import { formatPrice } from "../../services/catalog";
import { ProductImage } from "../../components/ui/product-image";

export default function CartPage() {
  const {
    items,
    products,
    catalogLoading,
    catalogError,
    ready,
    subtotal,
    itemCount,
    removeItem,
    updateItem,
    clearCart,
  } = useCart();

  const [message, setMessage] = useState("");

  if (!ready || catalogLoading) {
    return (
      <div className="store-container store-section">
        Loading your cart...
      </div>
    );
  }

  return (
    <div className="store-container store-section">
      <h1 className="store-heading">Shopping Cart</h1>

      {catalogError && (
        <p role="alert" className="mb-5 text-red-700">
          {catalogError} Your cart has been preserved.
          Refresh the page to try again.
        </p>
      )}

      {items.length === 0 ? (
        <section className="rounded-xl bg-slate-50 p-12 text-center">
          <h2 className="mb-3 text-2xl font-bold">
            Your cart is empty
          </h2>

          <Link href="/shop" className="btn-primary">
            Continue shopping
          </Link>
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <section className="space-y-4">
            {items.map((item) => {
              const product = products.find(
                (entry) => entry.id === item.productId,
              );

              if (!product) {
                return (
                  <article
                    key={item.productId}
                    className="rounded-xl border p-4"
                  >
                    <p>Product information unavailable.</p>
                    <button
                      type="button"
                      className="text-red-700"
                      onClick={() => removeItem(item.productId)}
                    >
                      Remove
                    </button>
                  </article>
                );
              }

              return (
                <article
                  key={item.productId}
                  className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-200 p-4"
                >
                  <div className="w-24">
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                    />
                  </div>

                  <div className="min-w-32 flex-1">
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-semibold"
                    >
                      {product.name}
                    </Link>

                    <p className="text-sm text-slate-600">
                      {formatPrice(product.priceCents)}
                    </p>
                  </div>

                  <label className="flex flex-col text-sm">
                    Quantity
                    <select
                      value={item.quantity}
                      disabled={Boolean(catalogError) || product.stock === 0}
                      className="rounded border p-2"
                      onChange={(event) => {
                        try {
                          updateItem(
                            product,
                            Number(event.target.value),
                          );
                          setMessage("");
                        } catch (error) {
                          setMessage(
                            error instanceof Error
                              ? error.message
                              : "Unable to update cart",
                          );
                        }
                      }}
                    >
                      {(item.quantity > Math.min(product.stock, 100)) && (
                        <option value={item.quantity} disabled>
                          {item.quantity} — adjust quantity
                        </option>
                      )}
                      {Array.from(
                        { length: Math.min(product.stock, 100) },
                        (_, index) => index + 1,
                      ).map((quantity) => (
                        <option
                          key={quantity}
                          value={quantity}
                        >
                          {quantity}
                        </option>
                      ))}
                    </select>
                  </label>

                  <p className="font-bold">
                    {formatPrice(
                      product.priceCents * item.quantity,
                    )}
                  </p>

                  <button
                    type="button"
                    className="text-sm text-red-700"
                    onClick={() => removeItem(product.id)}
                  >
                    Remove
                  </button>
                </article>
              );
            })}

            <p role="status" className="text-red-700">
              {message}
            </p>

            <button
              type="button"
              className="btn-secondary"
              onClick={clearCart}
            >
              Clear cart
            </button>
          </section>

          <aside className="h-fit rounded-xl bg-slate-50 p-6">
            <h2 className="mb-5 text-xl font-bold">
              Order Summary
            </h2>

            <div className="mb-4 flex justify-between">
              <span>Items</span>
              <span>{itemCount}</span>
            </div>

            <div className="mb-6 flex justify-between border-t pt-4 text-xl font-bold">
              <span>Subtotal</span>
              <span>
                {catalogError ? "Unavailable" : formatPrice(subtotal)}
              </span>
            </div>

            <button
              type="button"
              disabled
              className="btn-primary w-full"
            >
              Checkout coming soon
            </button>

            <p className="mt-3 text-xs text-slate-500">
              Secure demo checkout will be enabled after
              authentication and database integration.
            </p>

            <Link
              href="/shop"
              className="mt-5 block text-center text-blue-700"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
