// @vitest-environment node

import {
  describe,
  it,
  expect,
  beforeEach,
} from "vitest";

import {
  createMetrics,
} from "@/lib/observability/metrics";

describe("SmartStore metrics", () => {
  let m: ReturnType<typeof createMetrics>;

  beforeEach(() => {
    m = createMetrics(false);
  });

  it("registers six application metrics", async () => {
    const result =
      await m.registry.getMetricsAsJSON();

    expect(result).toHaveLength(6);
  });

  it("creates independent registries", () => {
    expect(createMetrics(false).registry)
      .not.toBe(m.registry);
  });

  it("counts completed requests", async () => {
    const labels = {
      method: "GET",
      route: "/api/products",
      status: "200",
    };

    m.requests.inc(labels);
    m.requests.inc(labels);

    const result = await m.requests.get();

    expect(result.values[0].value).toBe(2);
  });

  it("records request duration", async () => {
    m.requestDuration.observe({
      method: "GET",
      route: "/api/products",
      status: "200",
    }, 0.25);

    const result = await m.requestDuration.get();

    expect(result.values.find(
      v => v.metricName?.endsWith("_count"),
    )?.value).toBe(1);

    expect(result.values.find(
      v => v.metricName?.endsWith("_sum"),
    )?.value).toBeCloseTo(0.25);
  });

  it("tracks concurrent requests", async () => {
    const labels = {
      method: "GET",
      route: "/api/products",
    };

    m.requestsInProgress.inc(labels);
    m.requestsInProgress.inc(labels);
    m.requestsInProgress.dec(labels);

    const result =
      await m.requestsInProgress.get();

    expect(result.values[0].value).toBe(1);
  });

  it("returns active requests to zero", async () => {
    const labels = {
      method: "POST",
      route: "/api/orders",
    };

    m.requestsInProgress.inc(labels);
    m.requestsInProgress.dec(labels);

    const result =
      await m.requestsInProgress.get();

    expect(result.values[0].value).toBe(0);
  });

  it("separates database outcomes", async () => {
    m.databaseOperations.inc({
      operation: "list_products",
      outcome: "success",
    });

    m.databaseOperations.inc({
      operation: "list_products",
      outcome: "failure",
    });

    const result =
      await m.databaseOperations.get();

    expect(result.values).toHaveLength(2);
  });

  it("records database duration", async () => {
    m.databaseDuration.observe({
      operation: "create_order",
      outcome: "success",
    }, 0.5);

    const result =
      await m.databaseDuration.get();

    expect(result.values.find(
      v => v.metricName?.endsWith("_sum"),
    )?.value).toBeCloseTo(0.5);
  });

  it("separates created and replayed orders", async () => {
    m.orders.inc({ outcome: "created" });
    m.orders.inc({ outcome: "replayed" });

    const result = await m.orders.get();

    expect(result.values).toHaveLength(2);
  });

  it("exports Prometheus text format", async () => {
    const output = await m.registry.metrics();

    expect(output).toContain(
      "# TYPE smartstore_http_requests_total counter",
    );

    expect(output).toContain(
      "# TYPE smartstore_http_request_duration_seconds histogram",
    );
  });

  it("supports default process metrics", async () => {
    const registry = createMetrics(true).registry;

    expect(await registry.metrics())
      .toContain("process_cpu");
  });
});
