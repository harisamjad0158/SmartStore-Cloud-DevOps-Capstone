import type {
  CheckoutItem,
  OrderItem,
} from "../types/order";

import type { Product } from "../types/product";

export class OrderError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export function calculateOrder(
  items: CheckoutItem[],
  products: Product[],
): {
  items: OrderItem[];
  subtotalCents: number;
} {
  if (items.length === 0 || items.length > 50) {
    throw new OrderError(
      "INVALID_ORDER",
      "Invalid order size",
    );
  }

  const seen = new Set<string>();
  const catalog = new Map(
    products.map(product => [product.id, product]),
  );

  const orderItems = items.map(item => {
    if (
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      throw new OrderError(
        "INVALID_QUANTITY",
        "Invalid product quantity",
      );
    }

    if (seen.has(item.productId)) {
      throw new OrderError(
        "DUPLICATE_PRODUCT",
        "Duplicate product",
      );
    }

    seen.add(item.productId);

    const product = catalog.get(item.productId);

    if (!product) {
      throw new OrderError(
        "PRODUCT_NOT_FOUND",
        "Product is unavailable",
      );
    }

    if (product.stock < item.quantity) {
      throw new OrderError(
        "INSUFFICIENT_STOCK",
        `Insufficient stock for ${product.name}`,
      );
    }

    if (
      !Number.isSafeInteger(product.priceCents) ||
      product.priceCents < 0 ||
      product.currency !== "EUR"
    ) {
      throw new OrderError(
        "INVALID_PRICE",
        "Invalid product price",
      );
    }

    const totalCents =
      product.priceCents * item.quantity;

    if (!Number.isSafeInteger(totalCents)) {
      throw new OrderError(
        "INVALID_TOTAL",
        "Invalid order total",
      );
    }

    return {
      productId: product.id,
      name: product.name,
      slug: product.slug,
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      totalCents,
    };
  });

  const subtotalCents = orderItems.reduce(
    (total, item) => total + item.totalCents,
    0,
  );

  if (!Number.isSafeInteger(subtotalCents)) {
    throw new OrderError(
      "INVALID_TOTAL",
      "Invalid order subtotal",
    );
  }

  return {
    items: orderItems,
    subtotalCents,
  };
}
