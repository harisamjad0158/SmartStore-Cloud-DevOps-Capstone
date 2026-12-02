"use client";

import { useState } from "react";
import Link from "next/link";

import { useAuth } from "@/context/auth-context";

import {
  fetchAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from "@/services/admin-client";

import {
  createProductSchema,
} from "@/lib/validation/admin-product";

import type { Product } from "@/types/product";

const emptyProduct: Product = {
  id: "",
  slug: "",
  name: "",
  brand: "",
  category: "audio",
  description: "",
  priceCents: 0,
  currency: "EUR",
  stock: 0,
  image: "/images/products/sony-wh-1000xm5.webp",
  featured: false,
};

const categories = [
  "smartphones",
  "laptops",
  "audio",
  "wearables",
  "gaming",
  "tablets",
] as const;

export default function AdminPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <main className="p-8">Checking authentication...</main>;
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="text-2xl font-bold">
          Administrator sign-in required
        </h1>
        <Link href="/account" className="text-blue-600">
          Sign in to SmartStore
        </Link>
      </main>
    );
  }

  return <AdminWorkspace key={user.uid} user={user} />;
}

function AdminWorkspace({
  user,
}: {
  user: NonNullable<ReturnType<typeof useAuth>["user"]>;
}) {
  const [authorized, setAuthorized] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<Product | null>(null);
  const [original, setOriginal] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function token() {
    await user.reload();

    const result = await user.getIdTokenResult(true);

    if (!user.emailVerified || result.claims.admin !== true) {
      setAuthorized(false);
      setProducts([]);
      setDraft(null);
      throw new Error("Administrator access required");
    }

    return result.token;
  }

  async function refresh() {
    setBusy(true);
    setMessage("");

    try {
      const result = await fetchAdminProducts(await token());

      setProducts(result.products);
      setAuthorized(true);
    } catch (error) {
      setAuthorized(false);
      setProducts([]);
      setDraft(null);
      setMessage(error instanceof Error
        ? error.message
        : "Unable to load products");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!draft || busy) return;

    setBusy(true);
    setMessage("");

    try {
      const product = createProductSchema.parse(draft);
      const accessToken = await token();

      if (original) {
        const { id, ...fields } = product;

        await updateAdminProduct(accessToken, id, {
          ...fields,
          expectedStock: original.stock,
        });
      } else {
        await createAdminProduct(accessToken, product);
      }

      setDraft(null);
      setOriginal(null);

      const result = await fetchAdminProducts(accessToken);
      setProducts(result.products);
      setMessage("Product saved successfully");
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message
        : "Unable to save product");
    } finally {
      setBusy(false);
    }
  }

  async function remove(product: Product) {
    if (busy || product.stock !== 0) return;

    if (!window.confirm(`Delete ${product.name}?`)) return;

    setBusy(true);
    setMessage("");

    try {
      const accessToken = await token();

      await deleteAdminProduct(accessToken, product.id);

      const result = await fetchAdminProducts(accessToken);

      setProducts(result.products);
      setDraft(null);
      setOriginal(null);
      setMessage("Product deleted successfully");
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message
        : "Unable to delete product");
    } finally {
      setBusy(false);
    }
  }

  const visible = products.filter(product =>
    `${product.name} ${product.brand} ${product.id}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="rounded-xl bg-[#08182d] p-6 text-white">
        <h1 className="text-2xl font-bold">
          SmartStore Administration
        </h1>
        <p>Secure product and inventory management</p>
      </header>

      {message && (
        <p role="status" className="rounded border bg-white p-3">
          {message}
        </p>
      )}

      <button
        disabled={busy}
        onClick={refresh}
        className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {busy ? "Please wait..." : authorized
          ? "Refresh catalog"
          : "Verify administrator access"}
      </button>

      {authorized && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            {[
              ["Products", products.length],
              ["Inventory", products.reduce(
                (total, product) => total + product.stock, 0,
              )],
              ["Featured", products.filter(p => p.featured).length],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border bg-white p-5">
                <p className="text-slate-500">{label}</p>
                <p className="text-3xl font-bold text-blue-600">
                  {value}
                </p>
              </div>
            ))}
          </section>

          <section className="space-y-4 rounded-xl border bg-white p-4">
            <div className="flex flex-wrap gap-3">
              <input
                aria-label="Search products"
                placeholder="Search products..."
                value={query}
                onChange={event => setQuery(event.target.value)}
                className="flex-1 rounded border p-2"
              />

              <button
                disabled={busy}
                onClick={() => {
                  setOriginal(null);
                  setDraft({ ...emptyProduct });
                }}
                className="rounded bg-blue-600 px-4 py-2 text-white"
              >
                Add product
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-100">
                    {["Product", "Stock", "Price", "Actions"].map(
                      label => <th key={label} className="p-3">{label}</th>,
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visible.map(product => (
                    <tr key={product.id} className="border-b">
                      <td className="p-3">{product.name}</td>
                      <td className="p-3">{product.stock}</td>
                      <td className="p-3">
                        €{(product.priceCents / 100).toFixed(2)}
                      </td>
                      <td className="space-x-3 p-3">
                        <button
                          disabled={busy}
                          onClick={() => {
                            setOriginal(product);
                            setDraft({ ...product });
                          }}
                          className="text-blue-600"
                        >
                          Edit
                        </button>
                        <button
                          disabled={busy || product.stock !== 0}
                          onClick={() => remove(product)}
                          className="text-red-600 disabled:opacity-30"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {draft && (
            <form
              onSubmit={event => {
                event.preventDefault();
                void save();
              }}
              className="space-y-4 rounded-xl border bg-white p-6"
            >
              <h2 className="text-xl font-bold">
                {original ? "Edit product" : "Create product"}
              </h2>

              {([
                "id", "slug", "name", "brand", "description", "image",
              ] as const).map(field => (
                <label key={field} className="block">
                  <span className="capitalize">{field}</span>
                  <input
                    required
                    disabled={busy || (field === "id" && !!original)}
                    value={draft[field]}
                    onChange={event => setDraft({
                      ...draft,
                      [field]: event.target.value,
                    })}
                    className="mt-1 w-full rounded border p-2"
                  />
                </label>
              ))}

              <label className="block">
                Category
                <select
                  disabled={busy}
                  value={draft.category}
                  onChange={event => setDraft({
                    ...draft,
                    category: event.target.value as Product["category"],
                  })}
                  className="mt-1 w-full rounded border p-2"
                >
                  {categories.map(category => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              {(["priceCents", "stock"] as const).map(field => (
                <label key={field} className="block">
                  {field === "priceCents" ? "Price in cents" : "Inventory"}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    disabled={busy}
                    value={draft[field]}
                    onChange={event => setDraft({
                      ...draft,
                      [field]: event.target.valueAsNumber,
                    })}
                    className="mt-1 w-full rounded border p-2"
                  />
                </label>
              ))}

              <label className="flex gap-2">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={draft.featured}
                  onChange={event => setDraft({
                    ...draft,
                    featured: event.target.checked,
                  })}
                />
                Featured product
              </label>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-blue-600 px-4 py-2 text-white"
                >
                  Save product
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDraft(null);
                    setOriginal(null);
                  }}
                  className="rounded border px-4 py-2"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </main>
  );
}
