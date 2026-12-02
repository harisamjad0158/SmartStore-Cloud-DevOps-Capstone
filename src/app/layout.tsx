import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

import { AuthProvider } from "../context/auth-context";
import { CartProvider } from "../context/cart-context";
import { Header } from "../components/layout/header";
import { Footer } from "../components/layout/footer";

export const metadata: Metadata = {
  title: {
    default: "SmartStore | Electronics",
    template: "%s | SmartStore",
  },
  description:
    "Explore electronics with SmartStore, a cloud-native e-commerce demonstration.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
          <div className="flex min-h-screen flex-col">
            <Header />

            <main className="flex-1">
              {children}
            </main>

            <Footer />
          </div>
        </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
