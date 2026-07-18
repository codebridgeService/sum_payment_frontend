"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/store/auth/auth";
import Image from "next/image";

const INITIAL_FORM = {
  login: "",
  password: "",
  remember: false,
};

export default function LoginPage() {
  const router = useRouter();

  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const validationErrors = useAuthStore((state) => state.validationErrors);
  const clearError = useAuthStore((state) => state.clearError);

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);

  const loginError = validationErrors?.login?.[0];
  const passwordError = validationErrors?.password?.[0];

  function handleChange(event) {
    const { name, value, checked, type } = event.target;

    if (error || Object.keys(validationErrors ?? {}).length > 0) {
      clearError();
    }

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const loginValue = form.login.trim();

    if (!loginValue || !form.password) {
      return;
    }

    try {
      const data = await login({
        login: loginValue,
        password: form.password,
        remember: form.remember,
      });

      const user = data?.user ?? null;

      if (user?.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      router.replace("/dashboard");
    } catch {
      // The Zustand store already handles API and validation errors.
    }
  }

  return (
    <main className="flex min-h-screen bg-white">
      <section className="flex w-full flex-col lg:w-1/2">
        <header className="p-6">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            disabled={isLoading}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeftIcon />
          </button>
        </header>

        <div className="flex flex-1 flex-col justify-center px-8 pb-12 sm:px-16 md:px-24 lg:px-32">
          <div className="mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7C5CFC] shadow-lg shadow-indigo-200">
              <span className="text-3xl font-bold text-white">A</span>
            </div>
          </div>

          <div className="mb-10">
            <h1 className="text-3xl font-bold text-gray-900">Welcome Back!</h1>

            <p className="mt-2 text-sm text-gray-400">
              Sign in with your email or phone number.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="login"
                className="text-sm font-medium text-gray-700"
              >
                Email or phone
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <MailIcon />
                </span>

                <input
                  id="login"
                  name="login"
                  type="text"
                  value={form.login}
                  onChange={handleChange}
                  placeholder="Email or phone number"
                  autoComplete="username"
                  required
                  disabled={isLoading}
                  aria-invalid={Boolean(loginError)}
                  aria-describedby={loginError ? "login-error" : undefined}
                  className={inputClass(Boolean(loginError), "pr-4")}
                />
              </div>

              {loginError && (
                <p id="login-error" className="text-sm text-red-500">
                  {loginError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="password"
                className="text-sm font-medium text-gray-700"
              >
                Password
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <LockIcon />
                </span>

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? "password-error" : undefined
                  }
                  className={inputClass(Boolean(passwordError), "pr-12")}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={isLoading}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-[#7C5CFC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>

              {passwordError && (
                <p id="password-error" className="text-sm text-red-500">
                  {passwordError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  name="remember"
                  type="checkbox"
                  checked={form.remember}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="h-4 w-4 rounded border-gray-300 text-[#7C5CFC] focus:ring-[#7C5CFC]"
                />

                <span className="text-sm text-gray-500">Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => router.push("/forgot-password")}
                disabled={isLoading}
                className="text-sm font-semibold text-[#7C5CFC] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading || !form.login.trim() || !form.password}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C5CFC] py-4 font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-[#6a4ae0] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
            >
              {isLoading && <LoadingSpinner />}

              {isLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-10 text-center text-sm text-gray-500">
            Not a member?{" "}
            <button
              type="button"
              onClick={() => router.push("/register")}
              disabled={isLoading}
              className="font-bold text-[#7C5CFC] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Register now
            </button>
          </p>
        </div>
      </section>

      <aside className="hidden w-1/2 items-center justify-center bg-[#F8F9FE] p-12 lg:flex">
        <div className="relative flex aspect-square w-full max-w-lg items-center justify-center">
          <Image
            src="https://img.freepik.com/free-vector/user-verification-unauthorized-access-prevention-private-account-authentication-cyber-security-people-entering-password-safety-measures-concept-illustration_335657-2591.jpg"
            alt="Account authentication and security"
            width={800}
            height={800}
            priority
            className="h-auto w-full rounded-3xl opacity-80 mix-blend-multiply"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-indigo-500/5 to-transparent"
          />
        </div>
      </aside>
    </main>
  );
}

function inputClass(hasError, rightPadding) {
  return [
    "w-full rounded-xl border bg-gray-50 py-3.5 pl-12",
    rightPadding,
    "text-sm text-gray-900 outline-none transition-all",
    "disabled:cursor-not-allowed disabled:opacity-60",
    hasError
      ? "border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-100"
      : "border-gray-200 focus:border-[#7C5CFC] focus:ring-2 focus:ring-[#7C5CFC]/10",
  ].join(" ");
}

function ArrowLeftIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m2 2 20 20" />
      <path d="M6.71 6.71C4.67 8.1 3.1 9.93 2 12c2.1 4 5.7 7 10 7 1.5 0 2.9-.36 4.13-.98" />
      <path d="M10.73 5.08A9.77 9.77 0 0 1 12 5c4.3 0 7.9 3 10 7a11.8 11.8 0 0 1-2.08 2.94" />
      <path d="M14.12 14.12A3 3 0 0 1 9.88 9.88" />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <svg
      className="h-5 w-5 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />

      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
      />
    </svg>
  );
}
