// @vitest-environment node

import {
  describe,
  it,
  expect,
  beforeEach,
} from "vitest";

import {
  createLogger,
} from "@/lib/observability/logger";

describe("Structured logging", () => {
  let records: Record<string, unknown>[];
  let logger: ReturnType<typeof createLogger>;

  beforeEach(() => {
    records = [];

    logger = createLogger({
      write(line: string) {
        records.push(JSON.parse(line));
      },
    });
  });

  it("produces structured JSON", () => {
    logger.info({ event: "test_event" });

    expect(records[0]).toMatchObject({
      service: "smartstore",
      severity: "INFO",
      event: "test_event",
    });
  });

  it.each([
    ["info", "INFO"],
    ["warn", "WARNING"],
    ["error", "ERROR"],
    ["fatal", "CRITICAL"],
  ] as const)(
    "maps %s to %s",
    (level, severity) => {
      logger[level]({ event: "test" });

      expect(records[0].severity).toBe(severity);
    },
  );

  it("removes sensitive fields", () => {
    logger.info({
      event: "test",
      email: "private@example.com",
      password: "private-password",
      token: "private-token",
      customerId: "private-id",
      authorization: "private-auth",
      cookie: "private-cookie",
      body: { secret: "private-body" },
      headers: { secret: "private-header" },
    });

    expect(JSON.stringify(records))
      .not.toContain("private-");

    expect(records[0].event).toBe("test");
  });

  it("preserves safe request metadata", () => {
    logger.info({
      method: "GET",
      route: "/api/products",
      status: 200,
      durationMs: 25,
    });

    expect(records[0]).toMatchObject({
      method: "GET",
      route: "/api/products",
      status: 200,
      durationMs: 25,
    });
  });
});
