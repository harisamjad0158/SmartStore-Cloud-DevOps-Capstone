export interface CheckoutItem {
  productId: string;
  quantity: number;
}

export interface CheckoutRequest {
  items: CheckoutItem[];
  idempotencyKey: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
}

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  subtotalCents: number;
  currency: "EUR";
  status: "confirmed";
  paymentMethod: "simulation";
  paymentStatus: "simulated";
  createdAt: string;
}
