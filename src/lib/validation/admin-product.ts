import { z } from "zod";
import { productSchema } from "./product";

export const createProductSchema = productSchema.strict();

export const updateProductSchema = productSchema
  .omit({ id: true })
  .extend({
    expectedStock: z.number()
      .int()
      .nonnegative()
      .max(1000000),
  })
  .strict();

export const productIdSchema = z.string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/);

export type ProductUpdate = z.infer<
  typeof updateProductSchema
>;
