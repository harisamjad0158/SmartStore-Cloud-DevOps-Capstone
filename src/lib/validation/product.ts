import { z } from "zod";

export const productCategorySchema = z.enum([
  "smartphones",
  "laptops",
  "audio",
  "wearables",
  "gaming",
  "tablets",
]);

export const productSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(100),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150),
  name: z.string().trim().min(1).max(200),
  brand: z.string().trim().min(1).max(100),
  category: productCategorySchema,
  description: z.string().trim().min(1).max(5000),
  priceCents: z.number().int().nonnegative().max(100000000),
  currency: z.literal("EUR"),
  stock: z.number().int().nonnegative().max(1000000),
  image: z.string().regex(
    /^\/images\/products\/[a-z0-9-]+\.webp$/
  ),
  featured: z.boolean(),
});

export const catalogFiltersSchema = z.object({
  query: z.string().trim().max(200).optional(),
  category: productCategorySchema.optional(),
  brand: z.string().trim().max(100).optional(),
  inStock: z.boolean().optional(),
  sort: z.enum([
    "price-asc",
    "price-desc",
    "name",
  ]).optional(),
});
