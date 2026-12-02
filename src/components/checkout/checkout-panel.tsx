"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useAuth } from "../../context/auth-context";
import { useCart } from "../../context/cart-context";

import { submitCheckout } from "../../services/order-client";
import { formatPrice } from "../../services/catalog";
import { checkoutSchema } from "../../lib/validation/order";

import type { Order } from "../../types/order";

export function CheckoutPanel() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const {
    items,
    products,
    ready,
    catalogLoading,
    catalogError,
    completeCheckout,
  } = useCart();

  const submitting = useRef(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  const validCart =
    items.length > 0 &&
    items.length <= 50 &&
    items.every(item => {
      const product = products.find(
        p => p.id === item.productId,
      );

      return Boolean(
        product &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 100 &&
        item.quantity <= product.stock,
      );
    });

  async function checkout() {
    if (
      !user ||
      submitting.current ||
      !validCart ||
      catalogLoading ||
      catalogError
    ) return;

    submitting.current = true;
    setBusy(true);
    setMessage("");

    try {
      await user.reload();

      if (!user.emailVerified) {
        throw new Error(
          "Verify your email before placing an order.",
        );
      }

      const normalized = [...items]
        .map(item => ({
          productId: item.productId,
          quantity: item.quantity,
        }))
        .sort((a, b) =>
          a.productId.localeCompare(b.productId),
        );

      const storageKey = `smartstore-checkout-${user.uid}`;
      const fingerprint = JSON.stringify(normalized);

      let key = crypto.randomUUID();

      const previous = sessionStorage.getItem(storageKey);

      if (previous) {
        const stored = JSON.parse(previous);

        if (
          stored.fingerprint === fingerprint &&
          checkoutSchema.safeParse({
            items: normalized,
            idempotencyKey: stored.key,
          }).success
        ) {
          key = stored.key;
        }
      }

      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ fingerprint, key }),
      );

      const token = await user.getIdToken(true);

      const result = await submitCheckout(token, {
        items: normalized,
        idempotencyKey: key,
      });

      setOrder(result.order);
      completeCheckout(normalized);

      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // The confirmed order remains valid.
      }

      router.push("/orders");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Checkout failed. Please try again.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (order) {
    return (
      <section className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4">
        <h3 className="font-bold text-green-800">
          Order confirmed
        </h3>

        <p className="text-sm break-all">
          Order ID: {order.id}
        </p>

        <p className="font-semibold">
          Total: {formatPrice(order.subtotalCents)}
        </p>

        <p className="text-sm">
          Simulated payment. No money was charged.
        </p>

        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => {
            router.push("/orders");
          }}
        >
          View order history
        </button>
      </section>
    );
  }

  if (loading) {
    return <p>Checking your account...</p>;
  }

  if (!user) {
    return (
      <Link href="/account" className="btn-primary w-full">
        Sign in to checkout
      </Link>
    );
  }

  return (
    <section className="space-y-3">
      {!user.emailVerified && (
        <p className="text-sm text-amber-700">
          Verify your email before checkout.
          If already verified, continue below.
        </p>
      )}

      <button
        type="button"
        disabled={
          busy ||
          !ready ||
          !validCart ||
          catalogLoading ||
          Boolean(catalogError)
        }
        onClick={checkout}
        className="btn-primary w-full disabled:opacity-50"
      >
        {busy ? "Processing order..." : "Place demo order"}
      </button>

      {!validCart && (
        <p className="text-sm text-red-700">
          Review product availability and quantities.
        </p>
      )}

      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}

      <p className="text-xs text-slate-500">
        Demo checkout only. No real payment is collected.
        Final prices and inventory are verified by the server.
      </p>
    </section>
  );
}
