import { NextResponse } from "next/server";

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function apiSuccess<T>(
  data: T,
  status = 200,
) {
  return NextResponse.json(
    { success: true, data },
    { status, headers },
  );
}

export function apiError(
  code: string,
  message: string,
  status: number,
) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message },
    },
    { status, headers },
  );
}
