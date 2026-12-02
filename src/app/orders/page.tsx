"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "../../context/auth-context";
import { fetchCustomerOrders } from "../../services/order-client";
import { formatPrice } from "../../services/catalog";

import type { Order } from "../../types/order";

interface HistoryState {
  uid: string;
  orders: Order[];
  error: string | null;
}

export default function OrdersPage() {
  const { user, loading } = useAuth();

  const [history, setHistory] =
    useState<HistoryState | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;

    const controller = new AbortController();
    const currentUser = user;

    async function loadOrders() {
      try {
        await currentUser.reload();

        const token = await currentUser.getIdToken(true);

        const result = await fetchCustomerOrders(
          token,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setHistory({
            uid: currentUser.uid,
            orders: result.orders,
            error: null,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setHistory({
            uid: currentUser.uid,
            orders: [],
            error: error instanceof Error
              ? error.message
              : "Unable to load orders",
          });
        }
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, [user, attempt]);

  const current =
    history?.uid === user?.uid ? history : null;

  return (
    <main className="store-container store-section">
      <h1 className="store-heading">My Orders</h1>

      {loading ? (
        <p>Checking your account...</p>
      ) : !user ? (
        <Link href="/account" className="btn-primary">
          Sign in to view your orders
        </Link>
      ) : !current ? (
        <p>Loading your orders...</p>
      ) : current.error ? (
        <section className="space-y-4">
          <p role="alert" className="text-red-700">
            {current.error}
          </p>

          <button
            className="btn-secondary"
            onClick={() => {
              setHistory(null);
              setAttempt(value => value + 1);
            }}
          >
            Try again
          </button>
        </section>
      ) : current.orders.length === 0 ? (
        <section className="rounded-xl bg-slate-50 p-10 text-center">
          <h2 className="mb-4 text-xl font-bold">
            No orders yet
          </h2>

          <Link href="/shop" className="btn-primary">
            Explore products
          </Link>
        </section>
      ) : (
        <section className="space-y-5">
          {current.orders.map(order => (
            <article
              key={order.id}
              className="rounded-xl border border-slate-200 p-6"
            >
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <h2 className="font-bold">
                    Order #{order.id.slice(0, 12)}
                  </h2>

                  <p className="text-sm text-slate-500">
                    {new Date(order.createdAt).toLocaleString("de-DE")}
                  </p>
                </div>

                <span className="font-semibold text-green-700">
                  Confirmed
                </span>
              </div>

              <div className="my-4 space-y-3 border-y py-4">
                {order.items.map(item => (
                  <div
                    key={item.productId}
                    className="flex justify-between gap-4"
                  >
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-medium"
                      >
                        {item.name}
                      </Link>

                      <p className="text-sm text-slate-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <span>
                      {formatPrice(item.totalCents)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between font-bold">
                <span>Order total</span>
                <span>
                  {formatPrice(order.subtotalCents)}
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Simulated payment — no money charged.
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
