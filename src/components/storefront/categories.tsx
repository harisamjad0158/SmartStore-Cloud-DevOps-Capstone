import Link from "next/link";
import { ProductImage } from "../ui/product-image";

const categories = [
  {
    name: "Smartphones",
    slug: "smartphones",
    image: "samsung-galaxy-s26-ultra",
  },
  {
    name: "Laptops",
    slug: "laptops",
    image: "macbook-air-m2",
  },
  {
    name: "Audio",
    slug: "audio",
    image: "sony-wh-1000xm5",
  },
  {
    name: "Wearables",
    slug: "wearables",
    image: "apple-watch-series-10",
  },
  {
    name: "Gaming",
    slug: "gaming",
    image: "sony-playstation-5",
  },
  {
    name: "Tablets",
    slug: "tablets",
    image: "apple-ipad-air",
  },
];

export function Categories() {
  return (
    <section className="store-section">
      <h2 className="store-heading">Shop by Category</h2>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={`/shop?category=${category.slug}`}
            className="rounded-xl border border-slate-200 bg-white p-3 text-center transition-shadow hover:shadow-md"
          >
            <ProductImage
              src={`/images/products/${category.image}.webp`}
              alt={category.name}
            />

            <h3 className="mt-3 font-semibold">
              {category.name}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
