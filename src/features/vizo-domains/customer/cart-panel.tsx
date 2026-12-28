"use client";

import Link from "next/link";

import { removeFromCart, useCart } from "@/lib/domain-cart";
import { purchasePath } from "../shared/purchase";
import { Notice, Panel, styles } from "../shared/ui";

/** Names chosen before signing in. Each one gets a new check and a final price before payment. */
export function CartPanel({ current, open }: { current: string | null; open: boolean }) {
  const names = useCart();
  if (!open) return <ClosedCart names={names} />;
  if (names.length === 0) return null;

  return <Panel title="Your cart" description="Continue with one domain at a time. We check the name again and show the final price before you pay.">
    <ul className="divide-y divide-slate-100">{names.map((name) => <li key={name} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <span className="break-all font-semibold text-slate-900">{name}</span>
      <span className="flex gap-2">
        {name === current ? <span className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-indigo-700">Selected below</span>
          : <Link href={purchasePath(name)} aria-label={`Continue to payment for ${name}`} className={styles.primary}>Continue to payment</Link>}
        <button type="button" className={styles.secondary} aria-label={`Remove ${name} from cart`} onClick={() => removeFromCart(name)}>Remove</button>
      </span>
    </li>)}</ul>
  </Panel>;
}

/** Buying is switched off on the server: keep the cart and say so, instead of offering a payment that cannot start. */
function ClosedCart({ names }: { names: readonly string[] }) {
  const message = `Hello Vizo, I would like to buy: ${names.join(", ")}.`;

  return <Panel title="Your cart">
    {names.length > 0 && <ul className="divide-y divide-slate-100">{names.map((name) => <li key={name} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <span className="break-all font-semibold text-slate-900">{name}</span>
      <button type="button" className={styles.secondary} aria-label={`Remove ${name} from cart`} onClick={() => removeFromCart(name)}>Remove</button>
    </li>)}</ul>}
    <Notice tone="warning">
      <p className="font-semibold">Online payment is opening soon</p>
      <p className="mt-1">{names.length > 0 ? "Your account is ready and your cart is saved on this device. Nothing has been charged. To buy today, send your cart to our team." : "Your account is ready. You can already search for a name and add it to your cart."}</p>
    </Notice>
    {names.length > 0 ? <a href={`https://wa.me/250782667888?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={styles.primary}>Send cart on WhatsApp</a>
      : <Link href="/#find-a-domain" className={styles.primary}>Search for a domain</Link>}
  </Panel>;
}
