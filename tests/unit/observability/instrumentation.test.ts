// @vitest-environment node

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import { metrics } from "@/lib/observability/metrics";
import { observeHttp } from "@/lib/observability/http";
import { observeDatabase } from "@/lib/observability/database";

vi.mock("@/lib/observability/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { logger } from "@/lib/observability/logger";

beforeEach(() => {
  metrics.registry.resetMetrics();
  vi.clearAllMocks();
});

describe("HTTP instrumentation", () => {
  it.each([200, 201, 400, 401, 403, 404, 409, 500, 503])(
    "preserves and records HTTP status %i",
    async status => {
      const response = new Response("test", { status });

      const handler = observeHttp(
        "GET",
        "/api/products",
        async () => response,
      );

      expect(await handler()).toBe(response);

      const result = await metrics.requests.get();

      expect(result.values).toContainEqual(
        expect.objectContaining({
          value: 1,
          labels: {
            method: "GET",
            route: "/api/products",
            status: String(status),
          },
        }),
      );
    },
  );

  it("preserves handler arguments", async () => {
    const original = vi.fn(
      async (request: Request) => {
        void request;
        return new Response("ok");
      },
    );

    const handler = observeHttp(
      "GET", "/api/products", original,
    );

    const request = new Request("http://localhost/api/products");

    await handler(request);

    expect(original).toHaveBeenCalledWith(request);
  });

  it("records unexpected exceptions as 500", async () => {
    const failure = new Error("private-error");

    const handler = observeHttp(
      "GET", "/api/products",
      async () => { throw failure; },
    );

    await expect(handler()).rejects.toBe(failure);

    const result = await metrics.requests.get();

    expect(result.values[0].labels).toMatchObject({ status: "500" });
    expect(logger.error).toHaveBeenCalledOnce();
  });

  it("restores active requests after exceptions", async () => {
    const handler = observeHttp(
      "GET", "/api/products",
      async () => { throw new Error("failure"); },
    );

    await expect(handler()).rejects.toThrow("failure");

    const result = await metrics.requestsInProgress.get();

    expect(result.values[0].value).toBe(0);
  });

  it("tracks simultaneous requests", async () => {
    let release!: () => void;

    const pending = new Promise<void>(resolve => {
      release = resolve;
    });

    const handler = observeHttp(
      "GET", "/api/products",
      async () => {
        await pending;
        return new Response("ok");
      },
    );

    const first = handler();
    const second = handler();

    try {
      const active = await metrics.requestsInProgress.get();
      expect(active.values[0].value).toBe(2);
    } finally {
      release();
      await Promise.all([first, second]);
    }

    const completed = await metrics.requestsInProgress.get();

    expect(completed.values[0].value).toBe(0);
  });

  it("does not record raw URLs or query parameters", async () => {
    const handler = observeHttp(
      "GET", "/api/products/[slug]",
      async (request: Request) => {
        void request;
        return new Response("ok");
      },
    );

    await handler(new Request(
      "http://localhost/api/products/private-id?email=private",
    ));

    const output = await metrics.registry.metrics();

    expect(output).toContain("/api/products/[slug]");
    expect(output).not.toContain("private-id");
    expect(output).not.toContain("email=private");

    expect(JSON.stringify(vi.mocked(logger.info).mock.calls))
      .not.toContain("private-id");
  });

  it("records request duration", async () => {
    await observeHttp(
      "GET", "/api/health",
      () => new Response("ok"),
    )();

    const result = await metrics.requestDuration.get();

    expect(result.values.find(
      value => value.metricName?.endsWith("_count"),
    )?.value).toBe(1);
  });
});

describe("Database instrumentation", () => {
  it("preserves successful results", async () => {
    const data = { value: 123 };

    expect(await observeDatabase(
      "list_products", async () => data,
    )).toBe(data);

    const result = await metrics.databaseOperations.get();

    expect(result.values[0].labels).toMatchObject({ outcome: "success" });
    expect(result.values[0].value).toBe(1);
  });

  it("preserves the original error", async () => {
    const failure = new Error("private-database-error");

    await expect(observeDatabase(
      "create_order",
      async () => { throw failure; },
    )).rejects.toBe(failure);

    const result = await metrics.databaseOperations.get();

    expect(result.values[0].labels).toMatchObject({ outcome: "failure" });

    expect(JSON.stringify(vi.mocked(logger.warn).mock.calls))
      .not.toContain("private-database-error");
  });

  it("records operation duration", async () => {
    await observeDatabase("readiness", async () => true);

    const result = await metrics.databaseDuration.get();

    expect(result.values.find(
      value => value.metricName?.endsWith("_count"),
    )?.value).toBe(1);
  });

  it("records one logical repository operation", async () => {
    const operation = vi.fn(async () => true);

    await observeDatabase("create_order", operation);

    expect(operation).toHaveBeenCalledOnce();

    const result = await metrics.databaseOperations.get();

    expect(result.values[0].value).toBe(1);
  });
});
