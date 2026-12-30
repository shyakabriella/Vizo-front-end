import Link from "next/link";

import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata("/cloud/terms");

/** Change the version here and in App\Cloud\Orders::TERMS together. Customers accept this exact version. */
const version = "2026-12-30.2";

const terms = [
  ["What you buy", "You rent one server for the period that you pay for. The size, location and price are shown before you pay."],
  ["Identity check", "Vizo checks your identity or your business before the first order. Vizo can refuse an order. Wrong details can stop the service."],
  ["Payment", "You pay in advance with Mobile Money. Nothing is charged automatically."],
  ["Delivery", "A server is usually ready in less than 1 hour after payment, and at most in 24 hours. If we cannot deliver it, we send the full amount back."],
  ["Refunds", "After the server is delivered, the period that you paid for is not refunded."],
  ["You manage the server", "You have full administrator access. Updates, security, software and Linux help are not included."],
  ["Backups", "Backups are not included. You must keep a copy of your important data in another place."],
  ["Forbidden use", "Do not use the server for spam, attacks, phishing, malware, port scanning, crypto mining or anything illegal. Vizo can stop the server immediately, without a refund."],
  ["End of the period", "We send reminders 7, 3 and 1 days before the paid period ends. If you do not renew, the server stops at the end. 7 days later all its data is deleted and cannot be recovered."],
  ["Renewal", "You can renew with Mobile Money at the price that is shown at that time. The new period starts where the old one ended, also when the server was stopped in between."],
  ["Your data", "Vizo keeps your identity details to prevent abuse. The company that runs the data center does not get them from us, except when the law requires it."],
  ["Law", "The laws of Rwanda apply."],
];

export default function CloudTermsPage() {
  return <main className="bg-white px-5 pb-20 pt-36 sm:px-8"><PageJsonLd path="/cloud/terms" /><article className="mx-auto max-w-3xl">
    <h1 className="text-4xl font-bold text-[#10104b]">Vizo Cloud terms</h1>
    <p className="mt-3 text-sm text-slate-600">Version {version}. Seller: Vizo by AsyncAfrica, Kigali, Rwanda, +250 782 667 888.</p>
    <ol className="mt-8 space-y-6 text-base leading-7 text-slate-800">{terms.map(([title, text], index) => <li key={title}><h2 className="font-semibold text-slate-950">{index + 1}. {title}</h2><p>{text}</p></li>)}</ol>
    <p className="mt-10"><Link href="/cloud" className="font-semibold text-teal-700 underline">See the servers and prices</Link></p>
  </article></main>;
}
