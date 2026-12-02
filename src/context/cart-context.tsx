"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { usePathname } from "next/navigation";

import type { CartItem, Product } from "../types/product";
import { fetchLiveCatalog } from "../services/catalog-client";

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
  products: Product[];
  itemCount: number;
  subtotal: number;
  ready: boolean;
  catalogLoading: boolean;
  catalogError: string | null;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateItem: (product: Product, quantity: number) => void;
  clearCart: () => void;
  completeCheckout: (purchased: CartItem[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );

    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();
    const validated: CartItem[] = [];

    for (const item of parsed.slice(0, 100)) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.productId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,100}$/.test(item.productId) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 1000000 ||
        seen.has(item.productId)
      ) continue;

      seen.add(item.productId);

      validated.push({
        productId: item.productId,
        quantity: item.quantity,
      });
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
  const pathname = usePathname();

  const [items, setItems] = useState<CartItem[]>([]);
  const itemsRef = useRef<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] =
    useState<string | null>(null);

  function saveItems(next: CartItem[]) {
    itemsRef.current = next;
    setItems(next);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readStoredCart();
      itemsRef.current = stored;
      setItems(stored);
      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setCatalogLoading(true);
      setCatalogError(null);

      try {
        const catalog = await fetchLiveCatalog(
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setProducts(catalog);
        }
      } catch {
        if (!controller.signal.aborted) {
          setCatalogError(
            "Unable to refresh prices and availability.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCatalogLoading(false);
        }
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [pathname]);

  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items),
      );
    } catch {
      // Browser storage is optional.
    }
  }, [items, ready]);

  function resolveProduct(product: Product): Product {
    if (!ready || catalogLoading || catalogError) {
      throw new Error("Product availability is not ready");
    }

    const current = products.find(
      p => p.id === product.id,
    );

    if (!current) {
      throw new Error("Product is no longer available");
    }

    return current;
  }

  function addItem(product: Product, quantity = 1) {
    saveItems(
      addToCart(
        itemsRef.current,
        resolveProduct(product),
        quantity,
      ),
    );
  }

  function removeItem(productId: string) {
    saveItems(
      removeFromCart(itemsRef.current, productId),
    );
  }

  function updateItem(product: Product, quantity: number) {
    saveItems(
      updateCartQuantity(
        itemsRef.current,
        resolveProduct(product),
        quantity,
      ),
    );
  }

  function clearCart() {
    saveItems([]);
  }

  function completeCheckout(purchased: CartItem[]) {
    const quantities = new Map(
      purchased.map(item => [
        item.productId,
        item.quantity,
      ]),
    );

    const remaining = itemsRef.current
      .map(item => ({
        ...item,
        quantity: Math.max(
          0,
          item.quantity -
            (quantities.get(item.productId) ?? 0),
        ),
      }))
      .filter(item => item.quantity > 0);

    saveItems(remaining);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(remaining),
      );
    } catch {
      // Browser storage is optional.
    }
  }

  const availableItems = items.filter(item =>
    products.some(p => p.id === item.productId),
  );

  return (
    <CartContext.Provider
      value={{
        items,
        products,
        ready,
        catalogLoading,
        catalogError,
        itemCount: getCartItemCount(items),
        subtotal: calculateSubtotal(
          availableItems,
          products,
        ),
        addItem,
        removeItem,
        updateItem,
        clearCart,
        completeCheckout,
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
