import { observeHttp } from "@/lib/observability/http";
import { apiSuccess } from "@/lib/api/response";

export const dynamic = "force-dynamic";

function handleGET() {
  return apiSuccess({
    status: "healthy",
    service: "smartstore",
  });
}

export const GET = observeHttp(
  "GET", "/api/health", handleGET,
);
