import type {
  CartItem,
  Product,
} from "../types/product";

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("Invalid quantity");
  }
}

export function addToCart(
  cart: CartItem[],
  product: Product,
  quantity = 1,
): CartItem[] {
  validateQuantity(quantity);

  const existing = cart.find(
    (item) => item.productId === product.id,
  );

  const totalQuantity =
    (existing?.quantity ?? 0) + quantity;

  if (totalQuantity > product.stock) {
    throw new Error("Insufficient stock");
  }

  if (existing) {
    return cart.map((item) =>
      item.productId === product.id
        ? { ...item, quantity: totalQuantity }
        : item,
    );
  }

  return [
    ...cart,
    { productId: product.id, quantity },
  ];
}

export function removeFromCart(
  cart: CartItem[],
  productId: string,
): CartItem[] {
  return cart.filter(
    (item) => item.productId !== productId,
  );
}

export function updateCartQuantity(
  cart: CartItem[],
  product: Product,
  quantity: number,
): CartItem[] {
  validateQuantity(quantity);

  if (quantity > product.stock) {
    throw new Error("Insufficient stock");
  }

  return cart.map((item) =>
    item.productId === product.id
      ? { ...item, quantity }
      : item,
  );
}

export function calculateSubtotal(
  cart: CartItem[],
  products: Product[],
): number {
  return cart.reduce((total, item) => {
    validateQuantity(item.quantity);

    const product = products.find(
      (entry) => entry.id === item.productId,
    );

    if (!product) {
      throw new Error("Unknown product");
    }

    return total + product.priceCents * item.quantity;
  }, 0);
}

export function getCartItemCount(
  cart: CartItem[],
): number {
  return cart.reduce(
    (total, item) => total + item.quantity,
    0,
  );
}
