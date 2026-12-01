export type ProductCategory =
  | "smartphones"
  | "laptops"
  | "audio"
  | "wearables"
  | "gaming"
  | "tablets";

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  priceCents: number;
  currency: "EUR";
  stock: number;
  image: string;
  featured: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}
