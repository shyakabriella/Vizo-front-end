"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { DomainSearch } from "../customer/domain-search";
import { authPath, purchasePath } from "../shared/purchase";

const primary = "inline-flex h-12 items-center justify-center rounded-md bg-teal-400 px-6 text-sm font-semibold text-[#06121d] transition hover:bg-teal-300";
const secondary = "inline-flex h-12 items-center justify-center rounded-md border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10";

function NextStep({ name, open, onClose }: { name: string; open: boolean; onClose: () => void }) {
  const { user, isLoading } = useAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  const next = purchasePath(name);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return <section aria-labelledby="domain-next-step" className="space-y-4 rounded-2xl bg-[#10104b] p-6 text-white md:p-8">
    <h2 id="domain-next-step" ref={heading} tabIndex={-1} className="break-all text-2xl font-bold outline-none">Register {name}</h2>
    <p className="max-w-2xl text-sm leading-6 text-slate-200">{!open
      ? "Online registration is not open yet. You can check names and prices now, and contact us if you want to be told when it opens."
      : user
      ? "We will check the name again and prepare your final price."
      : "Create a free account or sign in to continue. We will bring you back to this name, check it again and prepare your final price. No business is needed."}</p>
    <p className="text-sm text-slate-200">The name is not reserved yet.</p>
    <div className="flex flex-wrap gap-3">
      {!open ? <Link href="/contact" className={primary}>Contact Vizo</Link>
        : isLoading ? <span role="status" className="text-sm">Checking your session…</span>
        : user ? <Link href={next} className={primary}>Continue to final price</Link>
        : <><Link href={authPath("/register", next)} className={primary}>Create account</Link><Link href={authPath("/login", next)} className={secondary}>Sign in</Link></>}
      <button type="button" className={secondary} onClick={onClose}>Choose another name</button>
    </div>
  </section>;
}

export function PublicDomainMarketplace({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<{ name: string; open: boolean } | null>(null);

  return <DomainSearch actionLabel="Select" buttonClass={`${primary} disabled:opacity-60`} compact={compact} onSelect={(name, open) => setSelected(name ? { name, open } : null)}>
    {selected && <NextStep key={selected.name} name={selected.name} open={selected.open} onClose={() => setSelected(null)} />}
  </DomainSearch>;
}
