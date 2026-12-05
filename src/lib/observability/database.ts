import { performance } from "node:perf_hooks";
import { metrics } from "./metrics";
import { logger } from "./logger";

export type DatabaseOperation =
  | "readiness"
  | "list_products"
  | "find_product"
  | "create_product"
  | "update_product"
  | "delete_product"
  | "create_order"
  | "list_orders";

export async function observeDatabase<T>(
  operation: DatabaseOperation,
  execute: () => Promise<T>,
): Promise<T> {
  const start = performance.now();

  let outcome: "success" | "failure" = "failure";

  try {
    const result = await execute();

    outcome = "success";

    return result;
  } finally {
    const duration =
      (performance.now() - start) / 1000;

    const labels = {
      operation,
      outcome,
    };

    metrics.databaseOperations.inc(labels);

    metrics.databaseDuration.observe(
      labels,
      duration,
    );

    if (outcome === "failure") {
      logger.warn({
        event: "database_operation_unsuccessful",
        operation,
        durationMs: Math.round(duration * 1000),
      });
    }
  }
}
