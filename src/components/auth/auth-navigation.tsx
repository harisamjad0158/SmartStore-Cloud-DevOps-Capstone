"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ChevronDown,
  CircleUserRound,
  LogIn,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/auth-context";
import { logoutCustomer } from "../../services/auth";

export function AuthNavigation() {
  const { user, loading, error } = useAuth();

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const logoutPending = useRef(false);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutside,
    );

    document.addEventListener(
      "keydown",
      handleKeyboard,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutside,
      );

      document.removeEventListener(
        "keydown",
        handleKeyboard,
      );
    };
  }, [open]);

  async function handleLogout() {
    if (logoutPending.current) return;

    logoutPending.current = true;
    setBusy(true);
    setMessage("");

    try {
      await logoutCustomer();
      setOpen(false);
    } catch {
      setMessage(
        "Unable to log out. Please try again.",
      );
    } finally {
      logoutPending.current = false;
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <span
        role="status"
        className="text-sm text-slate-500"
      >
        Loading account...
      </span>
    );
  }

  if (error) {
    return (
      <Link
        href="/account"
        className="text-sm text-blue-700"
      >
        Account unavailable
      </Link>
    );
  }

  if (!user) {
    return (
      <div
        className="flex flex-wrap items-center gap-2"
        aria-label="Customer authentication"
      >
        <Link
          href="/account?mode=login"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <LogIn size={17} aria-hidden="true" />
          Login
        </Link>

        <Link
          href="/account?mode=register"
          className="inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Register
        </Link>
      </div>
    );
  }

  const name = user.displayName?.trim() || "Customer";

  return (
    <div
      ref={containerRef}
      className="relative min-w-0"
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="customer-account-menu"
        onClick={() => setOpen(value => !value)}
        className="flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50"
      >
        <CircleUserRound
          size={25}
          className="shrink-0 text-blue-600"
          aria-hidden="true"
        />

        <span className="min-w-0 text-left">
          <span className="block max-w-28 truncate text-xs text-slate-500">
            {name}
          </span>

          <span className="block text-sm font-semibold text-slate-900">
            My Account
          </span>
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="customer-account-menu"
          className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
        >
          <div className="border-b border-slate-100 px-2 pb-3">
            <p className="break-words font-semibold">
              {name}
            </p>

            <p className="break-all text-xs text-slate-500">
              {user.email}
            </p>

            <p
              className={`mt-2 flex items-center gap-1 text-xs ${
                user.emailVerified
                  ? "text-green-700"
                  : "text-amber-700"
              }`}
            >
              <ShieldCheck
                size={15}
                aria-hidden="true"
              />

              {user.emailVerified
                ? "Email verified"
                : "Email verification pending"}
            </p>
          </div>

          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50"
          >
            <UserRound size={18} aria-hidden="true" />
            My Profile
          </Link>

          <Link
            href="/orders"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50"
          >
            <Package size={18} aria-hidden="true" />
            My Orders
          </Link>

          <Link
            href="/account#account-settings"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50"
          >
            <Settings size={18} aria-hidden="true" />
            Account Settings
          </Link>

          <div className="border-t border-slate-100 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleLogout}
              className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut size={18} aria-hidden="true" />

              {busy ? "Logging out..." : "Logout"}
            </button>
          </div>

          {message && (
            <p
              role="alert"
              className="mt-2 text-sm text-red-700"
            >
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
