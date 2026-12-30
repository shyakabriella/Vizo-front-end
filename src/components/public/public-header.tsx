"use client";

import { ChevronDown, Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { VizoLogo } from "@/components/public/vizo-logo";
import { domainsEnabled, domainSearchPath, homeFor } from "@/features/vizo-domains/shared/purchase";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/domain-cart";

const solutionLinks = [
  {
    title: "AI visibility",
    description: "Help AI assistants understand and recommend your business.",
    href: "/solutions#ai-visibility",
  },
  {
    title: "Website Connect",
    description: "Publish your business details from your own website.",
    href: "/solutions#website-connect",
  },
  {
    title: "Audit and analytics",
    description: "See what is holding your visibility back.",
    href: "/solutions#analytics",
  },
];

const navigationLinks = [
  ...(domainsEnabled ? [{ label: "Domains", href: domainSearchPath }] : []),
  { label: "Websites", href: "/websites" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const cart = useCart();
  const { user } = useAuth();
  // pages that start with a dark banner need a white logo
  const darkBanner = ["/", "/solutions", "/how-it-works", "/pricing", "/contact", "/solutions/retail", "/solutions/hotels", "/solutions/restaurants", "/solutions/salons", "/domains", "/websites", "/cloud"].includes(pathname);

  const [menuOpen, setMenuOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setSolutionsOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSolutionsOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="fade-down pointer-events-none absolute inset-x-0 top-0 z-50">
      <div className="pointer-events-auto mx-auto flex h-24 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label="Vizo home">
          <VizoLogo size={40} className="size-10" />
          <span
            className={`text-2xl font-bold ${
              darkBanner ? "text-white" : "text-[#11113f]"
            }`}
          >
            Vizo
          </span>
        </Link>

        <nav
          className="hidden items-center rounded-lg bg-[#0b0a32] p-1.5 text-white lg:flex"
          aria-label="Main navigation"
        >
          <div
            className="relative"
            onMouseEnter={() => setSolutionsOpen(true)}
            onMouseLeave={() => setSolutionsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setSolutionsOpen((open) => !open)}
              aria-expanded={solutionsOpen}
              className="flex h-11 items-center gap-2 rounded-md px-3 text-sm xl:px-5 font-medium transition hover:bg-white/10"
            >
              Solutions
              <ChevronDown
                className={`size-4 transition-transform duration-200 ${
                  solutionsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className={`absolute left-0 top-full w-[360px] pt-3 transition duration-200 ${
                solutionsOpen
                  ? "visible translate-y-0 opacity-100"
                  : "invisible -translate-y-2 opacity-0"
              }`}
            >
              <div className="rounded-lg border border-slate-200 bg-white p-2 text-slate-900 shadow-lg">
                {solutionLinks.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="block rounded-md px-3 py-3 transition hover:bg-slate-50"
                  >
                    <span className="block text-sm font-semibold">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {item.description}
                    </span>
                  </Link>
                ))}

                <Link
                  href="/solutions"
                  className="mt-1 block rounded-md border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-[#11113f] transition hover:bg-[#11113f] hover:text-white"
                >
                  View all solutions
                </Link>
              </div>
            </div>
          </div>

          {navigationLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-11 items-center rounded-md px-3 text-sm xl:px-5 font-medium transition hover:bg-white/10 ${
                pathname === item.href ? "bg-white/10" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}

          <span className="mx-1 h-6 w-px bg-white/15" />

          {cart.length > 0 ? (
            <Link
              href="/cart"
              aria-label={`Cart, ${cart.length} ${cart.length === 1 ? "domain" : "domains"}`}
              className="flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition hover:bg-white/10"
            >
              <ShoppingCart aria-hidden="true" className="size-5" />
              <span className="grid size-5 place-items-center rounded-full bg-teal-400 text-xs text-[#06121d]">{cart.length}</span>
            </Link>
          ) : null}

          {user ? (
            <Link href={homeFor(user)} className="flex h-11 items-center rounded-md bg-white px-3 text-sm xl:px-5 font-semibold text-[#0b0a32] transition hover:bg-slate-200">
              My dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex h-11 items-center rounded-md px-3 text-sm xl:px-5 font-medium transition hover:bg-white/10"
              >
                Sign in
              </Link>

              <Link
                href="/register"
                className="flex h-11 items-center rounded-md bg-white px-3 text-sm xl:px-5 font-semibold text-[#0b0a32] transition hover:bg-slate-200"
              >
                Get started
              </Link>
            </>
          )}
        </nav>

        {cart.length > 0 ? (
          <Link
            href="/cart"
            aria-label={`Cart, ${cart.length} ${cart.length === 1 ? "domain" : "domains"}`}
            className="ml-auto mr-2 flex h-11 items-center gap-1.5 rounded-md bg-[#0b0a32] px-3 text-sm font-semibold text-white lg:hidden"
          >
            <ShoppingCart aria-hidden="true" className="size-5" />
            {cart.length}
          </Link>
        ) : null}

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-md bg-[#0b0a32] text-white lg:hidden"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <div
        className={`px-5 transition duration-300 sm:px-8 lg:hidden ${
          menuOpen
            ? "pointer-events-auto visible translate-y-0 opacity-100"
            : "pointer-events-none invisible -translate-y-3 opacity-0"
        }`}
      >
        <nav
          className="mx-auto max-w-xl rounded-lg bg-[#0b0a32] p-3 text-white"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            onClick={() => setSolutionsOpen((open) => !open)}
            aria-expanded={solutionsOpen}
            className="flex w-full items-center justify-between rounded-md px-4 py-3 text-left text-sm font-semibold transition hover:bg-white/10"
          >
            Solutions
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${
                solutionsOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <div
            className={`grid transition-all duration-300 ${
              solutionsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="mb-2 rounded-md bg-white/5 p-2">
                {solutionLinks.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="block rounded-md px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {navigationLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-md px-4 py-3 text-sm font-semibold transition hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}

          <div className="my-2 border-t border-white/10" />

          {user ? (
            <Link href={homeFor(user)} className="mt-2 flex h-12 items-center justify-center rounded-md bg-white text-sm font-bold text-[#0b0a32] transition hover:bg-slate-200">
              My dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="block rounded-md px-4 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                Sign in
              </Link>

              <Link
                href="/register"
                className="mt-2 flex h-12 items-center justify-center rounded-md bg-white text-sm font-bold text-[#0b0a32] transition hover:bg-slate-200"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
