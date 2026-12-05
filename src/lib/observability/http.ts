import { performance } from "node:perf_hooks";
import { metrics } from "./metrics";
import { logger } from "./logger";

export type ApiRoute =
  | "/api/health"
  | "/api/ready"
  | "/api/products"
  | "/api/products/[slug]"
  | "/api/orders"
  | "/api/admin/products"
  | "/api/admin/products/[id]";

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE";

export function observeHttp<
  Args extends unknown[],
  Result extends Response,
>(
  method: HttpMethod,
  route: ApiRoute,
  handler: (...args: Args) => Result | Promise<Result>,
) {
  return async (...args: Args): Promise<Result> => {
    const start = performance.now();

    let status = 500;

    metrics.requestsInProgress.inc({
      method,
      route,
    });

    try {
      const response = await handler(...args);

      status = response.status;

      return response;
    } finally {
      const duration =
        (performance.now() - start) / 1000;

      const labels = {
        method,
        route,
        status: String(status),
      };

      metrics.requestsInProgress.dec({
        method,
        route,
      });

      metrics.requests.inc(labels);

      metrics.requestDuration.observe(
        labels,
        duration,
      );

      const record = {
        event: "request_completed",
        method,
        route,
        status,
        durationMs: Math.round(duration * 1000),
      };

      if (status >= 500) {
        logger.error(record);
      } else if (status >= 400) {
        logger.warn(record);
      } else {
        logger.info(record);
      }
    }
  };
}
