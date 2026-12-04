// @vitest-environment node

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { GET } from "@/app/api/metrics/route";
import { metrics } from "@/lib/observability/metrics";

const token = "a".repeat(64);

function request(authorization?: string) {
  return new Request("http://localhost/api/metrics", {
    headers: authorization
      ? { authorization }
      : {},
  });
}

beforeEach(() => {
  vi.stubEnv("METRICS_ENABLED", "true");
  vi.stubEnv("METRICS_TOKEN", token);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Protected metrics endpoint", () => {
  it("is disabled by default", async () => {
    vi.stubEnv("METRICS_ENABLED", undefined);

    expect((await GET(request())).status).toBe(404);
  });

  it("rejects disabled access even with a valid token", async () => {
    vi.stubEnv("METRICS_ENABLED", "false");

    expect((await GET(request(`Bearer ${token}`))).status)
      .toBe(404);
  });

  it.each([undefined, "", "short-token"])(
    "fails closed with invalid token configuration",
    async value => {
      vi.stubEnv("METRICS_TOKEN", value);

      expect((await GET(request())).status).toBe(503);
    },
  );

  it("rejects missing credentials", async () => {
    expect((await GET(request())).status).toBe(401);
  });

  it.each([
    "Bearer invalid",
    "Basic invalid",
    "Bearer",
  ])("rejects invalid credentials: %s", async value => {
    expect((await GET(request(value))).status).toBe(401);
  });

  it("returns metrics for authorized requests", async () => {
    const response = await GET(request(`Bearer ${token}`));

    expect(response.status).toBe(200);

    expect(await response.text())
      .toContain("smartstore_http_requests_total");
  });

  it("uses the registry content type", async () => {
    const response = await GET(request(`Bearer ${token}`));

    expect(response.headers.get("content-type"))
      .toBe(metrics.registry.contentType);
  });

  it("prevents caching", async () => {
    const response = await GET(request(`Bearer ${token}`));

    expect(response.headers.get("cache-control"))
      .toBe("private, no-store");
  });

  it("does not expose the configured token", async () => {
    const response = await GET(request(`Bearer ${token}`));

    expect(await response.text()).not.toContain(token);
  });

  it("handles collection failures without exposing errors", async () => {
    vi.spyOn(metrics.registry, "metrics")
      .mockRejectedValueOnce(new Error("private-error"));

    const response = await GET(request(`Bearer ${token}`));

    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private-error");
  });
});
