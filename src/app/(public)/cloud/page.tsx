import Link from "next/link";

import { PageJsonLd } from "@/components/public/json-ld";
import { cloudPrices } from "@/lib/cloud-products";
import { rwf } from "@/lib/public-plans";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/cloud");

/** Prices are read again at most once a minute. */
export const revalidate = 60;

const regions: Record<string, string> = { EU: "European Union" };

const facts = [
  { title: "Your own server", text: "You get full administrator access and choose the software you install." },
  { title: "Backups are your responsibility", text: "Backups are not included. Keep a copy of your important data in another place." },
  { title: "You manage the server", text: "Updates, security and the software on the server are managed by you." },
];

export default async function CloudPage() {
  const { open, products, vatIncluded } = await cloudPrices();

  return (
    <main className="overflow-hidden bg-white">
      <PageJsonLd path="/cloud" />
      <section className="bg-[#10104b] pt-24 text-white">
        <div className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12 lg:py-12">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Cloud servers with prices in Rwandan francs</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-200">
            Run your website, application or business system on your own server. {open ? "Choose a size, pay with Mobile Money and get your server, usually in less than 1 hour." : "Ordering is not open yet. These are the sizes and prices we are preparing."}
          </p>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-[1100px]">
          <h2 className="text-3xl font-bold leading-tight text-slate-950">Server sizes</h2>
          {products.length > 0 ? (
            <ul className="mt-8 grid gap-6 md:grid-cols-2">
              {products.map((product) => (
                <li key={product.code} className="rounded-lg border border-slate-200 p-6 sm:p-8">
                  <h3 className="text-xl font-semibold text-slate-950">{product.name}</h3>
                  <p className="mt-3">
                    <span className="text-3xl font-bold text-slate-950">{rwf(product.monthly)}</span>
                    <span className="text-slate-600"> per month{vatIncluded ? ", VAT included" : ""}</span>
                  </p>
                  <dl className="mt-6 divide-y divide-slate-200 border-t border-slate-200 text-sm">
                    {[
                      ["Processor", `${product.cpu} vCPU cores`],
                      ["Memory", `${product.ramGb} GB RAM`],
                      ["Storage", `${product.diskGb} GB SSD`],
                      ["Location", regions[product.region] ?? product.region],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 py-3">
                        <dt className="text-slate-600">{label}</dt>
                        <dd className="font-medium text-slate-950">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {open ? <Link href="/dashboard/cloud" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800">Order this server</Link>
                    : <p className="mt-5 text-sm font-medium text-teal-700">Not on sale yet</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-slate-600">Prices are not available right now. Please try again later.</p>
          )}
          <p className="mt-6 text-sm text-slate-600">{open ? <>Read the <Link href="/cloud/terms" className="font-semibold text-teal-700 underline">Vizo Cloud terms</Link> before you order.</> : "Prices may change before ordering opens."}</p>
        </div>
      </section>

      <section className="bg-[#f3f6f8] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-[1100px]">
          <h2 className="text-3xl font-bold leading-tight text-slate-950">Good to know</h2>
          <ul className="mt-8 grid gap-8 border-t border-slate-300 pt-8 md:grid-cols-3">
            {facts.map((fact) => (
              <li key={fact.title}>
                <h3 className="font-semibold text-slate-950">{fact.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{fact.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-slate-600">
            Questions about servers? <Link href="/contact" className="font-semibold text-teal-700 underline">Contact us</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
