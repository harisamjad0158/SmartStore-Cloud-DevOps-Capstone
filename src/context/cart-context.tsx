"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { CartItem, Product } from "../types/product";
import { products } from "../data/products";

import {
  addToCart,
  removeFromCart,
  updateCartQuantity,
  calculateSubtotal,
  getCartItemCount,
} from "../services/cart";

const STORAGE_KEY = "smartstore-cart-v1";

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  ready: boolean;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateItem: (product: Product, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    let validated: CartItem[] = [];

    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;

      const product = products.find(
        (p) => p.id === item.productId,
      );

      if (
        !product ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) continue;

      try {
        validated = addToCart(
          validated,
          product,
          item.quantity,
        );
      } catch {
        // Ignore invalid or unavailable stored quantities.
      }
    }

    return validated;
  } catch {
    return [];
  }
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setItems(readStoredCart());
      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items),
      );
    } catch {
      // The cart remains usable without browser storage.
    }
  }, [items, ready]);

  function addItem(product: Product, quantity = 1) {
    setItems(addToCart(items, product, quantity));
  }

  function removeItem(productId: string) {
    setItems((current) =>
      removeFromCart(current, productId),
    );
  }

  function updateItem(product: Product, quantity: number) {
    setItems(updateCartQuantity(items, product, quantity));
  }

  function clearCart() {
    setItems([]);
  }

  return (
    <CartContext.Provider
      value={{
        items,
        ready,
        itemCount: getCartItemCount(items),
        subtotal: calculateSubtotal(items, products),
        addItem,
        removeItem,
        updateItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used within CartProvider",
    );
  }

  return context;
}
