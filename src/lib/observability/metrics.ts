import {
  Registry,
  Counter,
  Histogram,
  Gauge,
  collectDefaultMetrics,
} from "@prometheus-io/client";

export function createMetrics(defaultMetrics = true) {
  const registry = new Registry();

  if (defaultMetrics) {
    collectDefaultMetrics({ register: registry });
  }

  const requests = new Counter({
    name: "smartstore_http_requests_total",
    help: "Completed HTTP API requests",
    labelNames: ["method", "route", "status"] as const,
    registers: [registry],
  });

  const requestDuration = new Histogram({
    name: "smartstore_http_request_duration_seconds",
    help: "HTTP API request duration in seconds",
    labelNames: ["method", "route", "status"] as const,
    buckets: [
      0.005, 0.01, 0.025, 0.05, 0.1,
      0.25, 0.5, 1, 2.5, 5, 10,
    ],
    registers: [registry],
  });

  const requestsInProgress = new Gauge({
    name: "smartstore_http_requests_in_progress",
    help: "HTTP API requests currently executing",
    labelNames: ["method", "route"] as const,
    registers: [registry],
  });

  const databaseOperations = new Counter({
    name: "smartstore_database_operations_total",
    help: "Completed database repository operations",
    labelNames: ["operation", "outcome"] as const,
    registers: [registry],
  });

  const databaseDuration = new Histogram({
    name: "smartstore_database_operation_duration_seconds",
    help: "Database repository operation duration",
    labelNames: ["operation", "outcome"] as const,
    buckets: [
      0.01, 0.025, 0.05, 0.1, 0.25,
      0.5, 1, 2.5, 5, 10,
    ],
    registers: [registry],
  });

  const orders = new Counter({
    name: "smartstore_orders_total",
    help: "Successful order creation and replay events",
    labelNames: ["outcome"] as const,
    registers: [registry],
  });

  return {
    registry,
    requests,
    requestDuration,
    requestsInProgress,
    databaseOperations,
    databaseDuration,
    orders,
  };
}

type Metrics = ReturnType<typeof createMetrics>;

const globalMetrics = globalThis as typeof globalThis & {
  smartstoreMetrics?: Metrics;
};

export const metrics =
  globalMetrics.smartstoreMetrics ??=
    createMetrics();
