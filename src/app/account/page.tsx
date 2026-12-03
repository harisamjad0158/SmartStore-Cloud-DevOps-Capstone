"use client";

import {
  Suspense,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  useAuth,
} from "../../context/auth-context";

import {
  registerCustomer,
  loginCustomer,
  logoutCustomer,
  resetCustomerPassword,
} from "../../services/auth";

import {
  sendEmailVerification,
} from "firebase/auth";

type Mode = "login" | "register" | "reset";

function AccountContent({
  initialMode,
}: {
  initialMode: Mode;
}) {
  const { user, loading, error } = useAuth();

  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function perform(
    action: () => Promise<void>,
  ) {
    setBusy(true);
    setMessage("");
    setFailed(false);

    try {
      await action();
    } catch {
      setFailed(true);
      setMessage(
        "Unable to complete the request. Please check your details and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    await perform(async () => {
      if (mode === "register") {
        await registerCustomer(name, email, password);
        setMessage("Account created. Please verify your email.");
      } else if (mode === "reset") {
        await resetCustomerPassword(email);
        setMessage(
          "If an account exists, password reset instructions will be sent."
        );
      } else {
        await loginCustomer(email, password);
      }

      setPassword("");
    });
  }

  function changeMode(next: Mode) {
    setMode(next);
    setMessage("");
    setPassword("");
    setShowPassword(false);
    setFailed(false);
  }

  const inputStyle =
    "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500";

  const buttonStyle =
    "w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

  if (loading) {
    return (
      <div className="p-12 text-center" role="status">
        Loading your account...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-12 text-center" role="alert">
        {error}
      </div>
    );
  }

  return (
    <main className="bg-slate-100 px-4 py-12">
      <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">

        <h1 className="mb-2 text-center text-2xl font-bold text-slate-900">
          {user ? "My account" :
            mode === "register" ? "Create your account" :
            mode === "reset" ? "Reset your password" :
            "Welcome back"}
        </h1>

        <p className="mb-6 text-center text-sm text-slate-500">
          SmartStore customer account
        </p>

        {user ? (
          <div id="account-settings" className="space-y-4 scroll-mt-6">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="font-semibold">
                {user.displayName || "Customer"}
              </p>
              <p className="break-all text-sm">
                {user.email}
              </p>
              <p className="mt-2 text-sm">
                {user.emailVerified
                  ? "Email verified"
                  : "Email verification pending"}
              </p>
            </div>

            {!user.emailVerified && (
              <button
                disabled={busy}
                className={buttonStyle}
                onClick={() => perform(async () => {
                  await sendEmailVerification(user);
                  setMessage("Verification email requested.");
                })}
              >
                Send verification email
              </button>
            )}

            <Link
              href="/orders"
              className="block rounded-lg border p-3 text-center font-medium"
            >
              My Orders
            </Link>

            <Link
              href="/shop"
              className="block rounded-lg border p-3 text-center font-medium"
            >
              Continue shopping
            </Link>

            <button
              disabled={busy}
              className={buttonStyle}
              onClick={() => perform(logoutCustomer)}
            >
              Sign out
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex gap-2">
              <button
                type="button"
                onClick={() => changeMode("login")}
                className="flex-1 rounded-lg border p-3"
                aria-pressed={mode === "login"}
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => changeMode("register")}
                className="flex-1 rounded-lg border p-3"
                aria-pressed={mode === "register"}
              >
                Create account
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {mode === "register" && (
                <label className="block space-y-2">
                  <span>Full name</span>
                  <input
                    className={inputStyle}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    maxLength={100}
                    autoComplete="name"
                  />
                </label>
              )}

              <label className="block space-y-2">
                <span>Email address</span>
                <input
                  className={inputStyle}
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </label>

              {mode !== "reset" && (
                <div className="space-y-2">
                  <label htmlFor="account-password">
                    Password
                  </label>

                  <input
                    id="account-password"
                    className={inputStyle}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={mode === "register" ? 8 : undefined}
                    autoComplete={
                      mode === "register"
                        ? "new-password"
                        : "current-password"
                    }
                  />

                  <button
                    type="button"
                    className="text-sm text-blue-700"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide password" : "Show password"}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className={buttonStyle}
              >
                {busy ? "Please wait..." :
                  mode === "register" ? "Create account" :
                  mode === "reset" ? "Send reset email" :
                  "Sign in securely"}
              </button>
            </form>

            {mode === "login" && (
              <button
                type="button"
                className="mt-4 text-sm text-blue-700"
                onClick={() => changeMode("reset")}
              >
                Forgot password?
              </button>
            )}
          </>
        )}

        {message && (
          <p
            role={failed ? "alert" : "status"}
            className={`mt-4 text-sm ${
              failed ? "text-red-700" : "text-green-700"
            }`}
          >
            {message}
          </p>
        )}
      </section>
    </main>
  );
}

function AccountRoute() {
  const params = useSearchParams();
  const requestedMode = params.get("mode");

  const mode: Mode =
    requestedMode === "register"
      ? "register"
      : requestedMode === "reset"
        ? "reset"
        : "login";

  return (
    <AccountContent
      key={mode}
      initialMode={mode}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div role="status" className="p-12 text-center">
          Loading your account...
        </div>
      }
    >
      <AccountRoute />
    </Suspense>
  );
}
