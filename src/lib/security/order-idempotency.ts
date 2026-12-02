import { createHash } from "node:crypto";
import type { CheckoutItem } from "../../types/order";

export function createOrderId(
  customerId: string,
  idempotencyKey: string,
): string {
  return createHash("sha256")
    .update(JSON.stringify([
      customerId,
      idempotencyKey.toLowerCase(),
    ]))
    .digest("hex");
}

export function createOrderFingerprint(
  items: CheckoutItem[],
): string {
  const normalized = items
    .map(item => ({
      productId: item.productId,
      quantity: item.quantity,
    }))
    .sort((a, b) =>
      a.productId < b.productId ? -1 :
      a.productId > b.productId ? 1 : 0,
    );

  return createHash("sha256")
    .update(JSON.stringify(normalized))
    .digest("hex");
}
