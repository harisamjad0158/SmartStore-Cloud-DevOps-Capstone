import {
  AuthenticationError,
  requireVerifiedIdentity,
} from "./customer-auth";

export async function requireAdmin(request: Request) {
  const identity = await requireVerifiedIdentity(request);

  if (identity.admin !== true) {
    throw new AuthenticationError(
      403,
      "Administrator access required",
    );
  }

  return {
    uid: identity.uid,
  };
}
