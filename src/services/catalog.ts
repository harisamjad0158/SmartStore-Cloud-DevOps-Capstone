import { products } from "../data/products";
import type {
  Product,
  ProductCategory,
} from "../types/product";

export interface CatalogFilters {
  query?: string;
  category?: ProductCategory;
  brand?: string;
  inStock?: boolean;
  sort?: "price-asc" | "price-desc" | "name";
}

export function filterProducts(
  source: readonly Product[],
  filters: CatalogFilters = {},
): Product[] {
  const query = filters.query?.trim().toLowerCase();
  const brand = filters.brand?.trim().toLowerCase();

  const results = source.filter((product) => {
    const searchable = [
      product.name,
      product.brand,
      product.category,
      product.description,
    ].join(" ").toLowerCase();

    return (
      (!query || searchable.includes(query)) &&
      (!filters.category ||
        product.category === filters.category) &&
      (!brand || product.brand.toLowerCase() === brand) &&
      (!filters.inStock || product.stock > 0)
    );
  });

  switch (filters.sort) {
    case "price-asc":
      return results.sort(
        (a, b) => a.priceCents - b.priceCents,
      );
    case "price-desc":
      return results.sort(
        (a, b) => b.priceCents - a.priceCents,
      );
    case "name":
      return results.sort(
        (a, b) => a.name.localeCompare(b.name),
      );
    default:
      return results;
  }
}

export function searchProducts(
  filters: CatalogFilters = {},
): Product[] {
  return filterProducts(products, filters);
}

export function getProductBySlug(
  slug: string,
): Product | undefined {
  return products.find(
    (product) => product.slug === slug,
  );
}

export function getFeaturedProducts(): Product[] {
  return products.filter((product) => product.featured);
}

export function formatPrice(priceCents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(priceCents / 100);
}
