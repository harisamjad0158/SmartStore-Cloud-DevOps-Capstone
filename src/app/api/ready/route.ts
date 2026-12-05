import { observeDatabase } from "@/lib/observability/database";
import { observeHttp } from "@/lib/observability/http";
import { apiSuccess, apiError } from "@/lib/api/response";
import { getAdminFirestore } from "@/lib/firebase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleGET() {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await observeDatabase("readiness", () => Promise.race([
      getAdminFirestore()
        .collection("products")
        .limit(1)
        .get(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Database timeout")),
          5000,
        );
      }),
    ]));

    return apiSuccess({
      status: "ready",
      database: "connected",
    });
  } catch {
    return apiError(
      "NOT_READY",
      "Service dependency unavailable",
      503,
    );
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export const GET = observeHttp(
  "GET", "/api/ready", handleGET,
);
