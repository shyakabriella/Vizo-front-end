import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Domain registration terms",
  description: "The terms for registering a domain name with Vizo.",
  alternates: { canonical: "https://www.vizomap.com/domains/terms" },
};

/** The same text that customers accept at checkout, read from Vizo. */
async function currentTerms(): Promise<{ version: string; body: string } | null> {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return null;
  try {
    const response = await fetch(`${api.replace(/\/+$/, "")}/domains/terms`, { headers: { Accept: "application/json", "X-Domains-Version": "1" }, next: { revalidate: 60 }, signal: AbortSignal.timeout(4_000) });
    const { data } = (await response.json()) as { data?: { version?: unknown; body?: unknown } };
    return response.ok && typeof data?.version === "string" && typeof data.body === "string" ? { version: data.version, body: data.body } : null;
  } catch {
    return null;
  }
}

export default async function DomainTermsPage() {
  const terms = await currentTerms();
  return <main className="bg-white px-5 pb-20 pt-36 sm:px-8"><article className="mx-auto max-w-3xl">
    <h1 className="text-4xl font-bold text-[#10104b]">Domain registration terms</h1>
    {terms ? <><p className="mt-3 text-sm text-slate-600">Version {terms.version}</p><div className="mt-8 whitespace-pre-wrap break-words text-base leading-7 text-slate-800">{terms.body}</div></>
      : <p className="mt-8 text-base text-slate-800">The terms could not be loaded. Please reload this page, or <Link href="/contact" className="font-semibold text-teal-700 underline">contact Vizo</Link>.</p>}
    <p className="mt-10"><Link href="/domains" className="font-semibold text-teal-700 underline">Search for a domain</Link></p>
  </article></main>;
}
