import { getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getAdminFirestore } from "../firebase/admin";

export class AuthenticationError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AuthenticationError";
  }
}

export async function requireVerifiedIdentity(request: Request) {
  const authorization =
    request.headers.get("authorization");

  const match = authorization?.match(
    /^Bearer ([^\s]+)$/i,
  );

  if (!match || match[1].length > 8192) {
    throw new AuthenticationError(
      401,
      "Authentication required",
    );
  }

  getAdminFirestore();

  const auth = getAuth(getApp("smartstore-admin"));

  let customer;

  try {
    customer = await auth.verifyIdToken(
      match[1],
      true,
    );
  } catch {
    throw new AuthenticationError(
      401,
      "Invalid or expired authentication",
    );
  }

  if (!customer.email_verified) {
    throw new AuthenticationError(
      403,
      "Email verification required",
    );
  }

  return customer;
}

export async function requireCustomer(request: Request) {
  const customer = await requireVerifiedIdentity(request);

  return {
    uid: customer.uid,
  };
}
