import { z } from "zod";

export const checkoutItemSchema = z.strictObject({
  productId: z.string()
    .regex(/^[a-zA-Z0-9_-]+$/)
    .max(100),

  quantity: z.number()
    .int()
    .min(1)
    .max(100),
});

export const checkoutSchema = z.strictObject({
  items: z.array(checkoutItemSchema)
    .min(1)
    .max(50),

  idempotencyKey: z.string().uuid(),
}).superRefine((request, context) => {
  const ids = new Set<string>();

  request.items.forEach((item, index) => {
    if (ids.has(item.productId)) {
      context.addIssue({
        code: "custom",
        path: ["items", index, "productId"],
        message: "Duplicate product ID",
      });
    }

    ids.add(item.productId);
  });
});
