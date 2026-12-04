import { observeDatabase } from "../lib/observability/database";
import { getAdminFirestore } from "../lib/firebase/admin";
import { productSchema } from "../lib/validation/product";
import { checkoutSchema } from "../lib/validation/order";

import {
  createOrderId,
  createOrderFingerprint,
} from "../lib/security/order-idempotency";

import {
  calculateOrder,
  OrderError,
} from "../services/orders";

import type {
  CheckoutRequest,
  Order,
} from "../types/order";

function customerOrders(customerId: string) {
  return getAdminFirestore()
    .collection("customers")
    .doc(customerId)
    .collection("orders");
}

async function createOrderInternal(
  customerId: string,
  input: CheckoutRequest,
): Promise<{ order: Order; replayed: boolean }> {
  const request = checkoutSchema.parse(input);
  const db = getAdminFirestore();

  const id = createOrderId(
    customerId,
    request.idempotencyKey,
  );

  const fingerprint = createOrderFingerprint(
    request.items,
  );

  const orderRef = customerOrders(customerId).doc(id);

  return db.runTransaction(async transaction => {
    const existing = await transaction.get(orderRef);

    if (existing.exists) {
      const record = existing.data();

      if (
        !record ||
        record.requestFingerprint !== fingerprint
      ) {
        throw new OrderError(
          "IDEMPOTENCY_CONFLICT",
          "Checkout key already used",
        );
      }

      return {
        order: record.order as Order,
        replayed: true,
      };
    }

    const references = request.items.map(item =>
      db.collection("products").doc(item.productId),
    );

    const snapshots = await transaction.getAll(
      ...references,
    );

    const products = snapshots.map(snapshot => {
      if (!snapshot.exists) {
        throw new OrderError(
          "PRODUCT_NOT_FOUND",
          "Product is unavailable",
        );
      }

      const product = productSchema.parse(
        snapshot.data(),
      );

      if (product.id !== snapshot.id) {
        throw new Error("Product ID mismatch");
      }

      return product;
    });

    const calculated = calculateOrder(
      request.items,
      products,
    );

    const order: Order = {
      id,
      customerId,
      items: calculated.items,
      subtotalCents: calculated.subtotalCents,
      currency: "EUR",
      status: "confirmed",
      paymentMethod: "simulation",
      paymentStatus: "simulated",
      createdAt: new Date().toISOString(),
    };

    for (const item of calculated.items) {
      const product = products.find(
        p => p.id === item.productId,
      )!;

      transaction.update(
        db.collection("products").doc(product.id),
        {
          stock: product.stock - item.quantity,
        },
      );
    }

    transaction.create(orderRef, {
      order,
      requestFingerprint: fingerprint,
      createdAt: order.createdAt,
    });

    return {
      order,
      replayed: false,
    };
  });
}

async function listCustomerOrdersInternal(
  customerId: string,
): Promise<Order[]> {
  const snapshot = await customerOrders(customerId)
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map(
    document => document.data().order as Order,
  );
}

export function createOrder(
  ...args: Parameters<typeof createOrderInternal>
) {
  return observeDatabase("create_order",
    () => createOrderInternal(...args));
}

export function listCustomerOrders(
  ...args: Parameters<typeof listCustomerOrdersInternal>
) {
  return observeDatabase("list_orders",
    () => listCustomerOrdersInternal(...args));
}
