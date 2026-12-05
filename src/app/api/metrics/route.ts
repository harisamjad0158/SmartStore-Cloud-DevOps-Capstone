import {
  createHash,
  timingSafeEqual,
} from "node:crypto";

import { metrics } from "@/lib/observability/metrics";
import { logger } from "@/lib/observability/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

function hash(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function GET(request: Request) {
  if (process.env.METRICS_ENABLED !== "true") {
    return new Response("Not found", {
      status: 404,
      headers,
    });
  }

  const token = process.env.METRICS_TOKEN;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return new Response("Metrics unavailable", {
      status: 503,
      headers,
    });
  }

  const authorization =
    request.headers.get("authorization") ?? "";

  const expected = `Bearer ${token}`;

  if (!timingSafeEqual(
    hash(authorization),
    hash(expected),
  )) {
    return new Response("Unauthorized", {
      status: 401,
      headers: {
        ...headers,
        "WWW-Authenticate": "Bearer",
      },
    });
  }

  try {
    return new Response(
      await metrics.registry.metrics(),
      {
        status: 200,
        headers: {
          ...headers,
          "Content-Type": metrics.registry.contentType,
        },
      },
    );
  } catch {
    logger.error({
      event: "metrics_collection_failed",
    });

    return new Response("Metrics unavailable", {
      status: 503,
      headers,
    });
  }
}
