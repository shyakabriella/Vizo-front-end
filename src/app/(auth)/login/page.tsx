"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { VizoLogo } from "@/components/public/vizo-logo";
import { authPath, domainsEnabled, homeFor } from "@/features/vizo-domains/shared/purchase";
import { useReturnPath } from "@/features/vizo-domains/shared/use-return-path";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage, getFieldErrors } from "@/services/auth.service";

interface LoginFields {
  email?: string;
  password?: string;
}

const inputClass =
  "h-11 w-full rounded-md border bg-white px-3 text-[#10104b] outline-none transition placeholder:text-slate-400 focus:ring-2";

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading, login } = useAuth();
  const next = useReturnPath();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<LoginFields>({});

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(homeFor(user, next));
    }
  }, [isLoading, next, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setErrors({});

    const normalizedEmail = email.trim().toLowerCase();
    const clientErrors: LoginFields = {};

    if (!normalizedEmail) {
      clientErrors.email = "Email address is required.";
    }

    if (!password) {
      clientErrors.password = "Password is required.";
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    try {
      setSubmitting(true);

      const authenticatedUser = await login(
        {
          email: normalizedEmail,
          password,
          device_name: "vizo-web-dashboard",
        },
        remember,
      );

      router.replace(homeFor(authenticatedUser, next));
      router.refresh();
    } catch (error) {
      setErrors(getFieldErrors(error));
      setMessage(
        getApiErrorMessage(
          error,
          "We could not sign you in. Check your details and try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading || user) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f3f6f8]">
        <div className="text-center">
          <VizoLogo size={56} className="mx-auto size-14" />
          <LoaderCircle className="mx-auto mt-5 size-6 animate-spin text-teal-600" />
          <p className="mt-3 text-sm text-slate-500">Checking your session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-white lg:grid lg:grid-cols-[1fr_1fr]">
      {/* left panel */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#07152b] px-10 py-8 text-white lg:flex xl:px-14">
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover"
        >
          <source src="/viz-clean-background.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-gradient-to-r from-[#061225]/90 via-[#061225]/70 to-[#061225]/40" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <VizoLogo size={40} className="size-10" />
            <span className="text-xl font-bold">Vizo</span>
          </Link>

          <Link
            href="/"
            className="text-sm text-slate-300 underline-offset-4 hover:text-white hover:underline"
          >
            Back to home
          </Link>
        </div>

        <div className="fade-up relative z-10 max-w-xl pb-10">
          <h1 className="text-3xl font-bold leading-tight xl:text-4xl">
            Keep your business information accurate and discoverable.
          </h1>

          <p className="mt-4 leading-7 text-slate-300">
            Sign in to manage business profiles, locations, services, website
            connections and visibility measurements.
          </p>
        </div>
      </section>

      {/* form */}
      <section className="flex min-h-screen flex-col justify-center px-5 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-[420px]">
          <Link href="/" className="mb-8 flex items-center gap-3 lg:hidden">
            <VizoLogo size={36} className="size-9" />
            <span className="text-lg font-bold text-[#10104b]">Vizo</span>
          </Link>

          <h2 className="text-3xl font-bold text-[#10104b]">Sign in to Vizo</h2>
          <p className="mt-2 text-slate-500">
            {next
              ? "Sign in to continue with your domain."
              : "Continue managing your business visibility."}
          </p>

          {message ? (
            <div
              role="alert"
              aria-live="polite"
              className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
            >
              {message}
            </div>
          ) : null}

          <GoogleSignIn
            customer={domainsEnabled && Boolean(next)}
            onDone={(user) => router.replace(homeFor(user, next))}
          />

          <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setMessage("");
                  setErrors((current) => ({ ...current, email: undefined }));
                }}
                placeholder="you@business.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={`${inputClass} ${
                  errors.email
                    ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                    : "border-slate-300 focus:border-teal-600 focus:ring-teal-100"
                }`}
              />

              {errors.email ? (
                <p id="email-error" className="mt-1.5 text-sm text-red-600">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-4">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-slate-700"
                >
                  Password
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm text-teal-700 underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setMessage("");
                    setErrors((current) => ({
                      ...current,
                      password: undefined,
                    }));
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  className={`${inputClass} pr-16 ${
                    errors.password
                      ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                      : "border-slate-300 focus:border-teal-600 focus:ring-teal-100"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-900"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {errors.password ? (
                <p id="password-error" className="mt-1.5 text-sm text-red-600">
                  {errors.password}
                </p>
              ) : null}
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="size-4 accent-[#10104b]"
              />
              Keep me signed in
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#10104b] px-6 text-sm font-semibold text-white transition hover:bg-[#1c1c6b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to Vizo?{" "}
            <Link
              href={authPath("/register", next)}
              className="font-medium text-teal-700 underline underline-offset-4"
            >
              Create a business account
            </Link>
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <Link href="/help" className="hover:text-slate-900">
              Help centre
            </Link>
            <Link href="/contact" className="hover:text-slate-900">
              Contact support
            </Link>
            <span>© {new Date().getFullYear()} Vizo</span>
          </div>
        </div>
      </section>
    </main>
  );
}
