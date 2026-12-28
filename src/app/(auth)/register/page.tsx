"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { VizoLogo } from "@/components/public/vizo-logo";
import { authPath, businessStart, domainsEnabled, homeFor } from "@/features/vizo-domains/shared/purchase";
import { useReturnPath } from "@/features/vizo-domains/shared/use-return-path";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage, getValidationErrors } from "@/lib/api";
import type { User } from "@/types/auth";

const fields = [
  {
    name: "name" as const,
    label: "Full name",
    type: "text",
    placeholder: "Your full name",
    autoComplete: "name",
    required: true,
  },
  {
    name: "email" as const,
    label: "Email address",
    type: "email",
    placeholder: "you@example.com",
    autoComplete: "email",
    required: true,
  },
  {
    name: "phone" as const,
    label: "Phone number",
    type: "tel",
    placeholder: "+250 7XX XXX XXX",
    autoComplete: "tel",
    required: false,
  },
  {
    name: "password" as const,
    label: "Password",
    type: "password",
    placeholder: "At least 8 characters",
    autoComplete: "new-password",
    required: true,
  },
  {
    name: "password_confirmation" as const,
    label: "Confirm password",
    type: "password",
    placeholder: "Repeat your password",
    autoComplete: "new-password",
    required: true,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const next = useReturnPath();
  const [purpose, setPurpose] = useState<"domain" | "business">("business");
  // People who come to buy a domain do not need a business account.
  const customer = domainsEnabled && (Boolean(next) || purpose === "domain");
  const home = (user: User) => customer || !domainsEnabled || homeFor(user) !== "/dashboard" ? homeFor(user, next) : businessStart;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function updateField(name: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: [] }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});

    if (form.password !== form.password_confirmation) {
      setErrors({
        password_confirmation: ["The passwords do not match."],
      });
      return;
    }

    setLoading(true);

    try {
      const user = await register({
        ...form,
        ...(customer ? { account_type: "customer" as const } : {}),
        phone: form.phone || undefined,
        language: "en",
        timezone: "Africa/Kigali",
      });

      toast.success(
        "Account created. Please check your email for verification.",
      );
      router.replace(home(user));
    } catch (error) {
      setErrors(getValidationErrors(error));
      toast.error(
        getApiErrorMessage(error, "We could not create your account."),
      );
    } finally {
      setLoading(false);
    }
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
            Start making your business easier to find.
          </h1>

          <p className="mt-4 leading-7 text-slate-300">
            Create an account to build your business profile, connect your
            website and see how visible your business is.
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

          <h2 className="text-3xl font-bold text-[#10104b]">
            Create your Vizo account
          </h2>
          <p className="mt-2 text-slate-500">
            {next
              ? "Create a free account to continue with your domain. No business is needed."
              : domainsEnabled ? "Choose what you need. You can add the other one later." : "Start improving your business visibility."}
          </p>

          {domainsEnabled && !next && (
            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-medium text-slate-700">What do you want to do?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {([["domain", "Get a domain name", "Buy and manage domains. No business needed."], ["business", "Manage my business", "Business page, website and visibility."]] as const).map(([value, label, text]) => (
                  <label key={value} className="flex cursor-pointer items-start gap-3 rounded-md border border-slate-300 p-3 text-sm has-checked:border-teal-600 has-checked:bg-teal-50">
                    <input type="radio" name="purpose" value={value} checked={purpose === value} onChange={() => setPurpose(value)} className="mt-1" />
                    <span><span className="block font-semibold text-[#10104b]">{label}</span><span className="text-slate-600">{text}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <GoogleSignIn
            customer={customer}
            onDone={(user) => router.replace(home(user))}
          />

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {fields.map((field) => {
              const isPassword = field.type === "password";
              const hasError = Boolean(errors[field.name]?.[0]);

              return (
                <div key={field.name}>
                  <label
                    htmlFor={field.name}
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    {field.label}
                    {!field.required && (
                      <span className="ml-1 font-normal text-slate-400">
                        (optional)
                      </span>
                    )}
                  </label>

                  <div className="relative">
                    <input
                      id={field.name}
                      type={
                        isPassword && showPassword ? "text" : field.type
                      }
                      required={field.required}
                      autoComplete={field.autoComplete}
                      value={form[field.name]}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                      placeholder={field.placeholder}
                      aria-invalid={hasError}
                      className={`h-11 w-full rounded-md border bg-white px-3 text-[#10104b] outline-none transition placeholder:text-slate-400 focus:ring-2 ${
                        isPassword ? "pr-16" : ""
                      } ${
                        hasError
                          ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-300 focus:border-teal-600 focus:ring-teal-100"
                      }`}
                    />

                    {isPassword && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-900"
                        aria-label={
                          showPassword ? "Hide passwords" : "Show passwords"
                        }
                        aria-pressed={showPassword}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    )}
                  </div>

                  {hasError && (
                    <p className="mt-1.5 text-sm text-red-600">
                      {errors[field.name][0]}
                    </p>
                  )}
                </div>
              );
            })}

            <p className="text-xs leading-5 text-slate-500">
              Your password must contain at least 8 characters, including
              letters and numbers.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#10104b] px-6 text-sm font-semibold text-white transition hover:bg-[#1c1c6b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <LoaderCircle className="size-4 animate-spin" />}
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href={authPath("/login", next)}
              className="font-medium text-teal-700 underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
