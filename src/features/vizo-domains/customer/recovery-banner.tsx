"use client";

import { useEffect, useState } from "react";

import { domainRequest } from "../api";
import { errorStatus } from "../shared/outcome";
import { readMarkers, removeMarker, type CheckoutMarker } from "../shared/recovery";
import { recoverySchema } from "../shared/schemas";
import { Notice, TextLink } from "../shared/ui";

type Found = { marker: CheckoutMarker; order: string | null };

/** Finds orders whose confirmation never reached this browser. Reads only; never submits anything. */
export function RecoveryBanner({ user }: { user: number }) {
  const [found, setFound] = useState<Found[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      const results: Found[] = [];
      for (const marker of readMarkers(user)) {
        try {
          const { data } = await domainRequest("get_api_my_domains_quotes_quote", recoverySchema, { path: { quote: marker.quote }, signal: controller.signal });
          if (data.order) results.push({ marker, order: data.order.id });
          // Allow time for a request that was still travelling when the quotation expired.
          else if (Date.now() > marker.expires + 5 * 60_000) removeMarker(user, marker.quote);
          else results.push({ marker, order: null });
        } catch (cause) {
          if (controller.signal.aborted) return;
          if (errorStatus(cause) === 404) removeMarker(user, marker.quote);
        }
      }
      if (!controller.signal.aborted) setFound(results);
    }
    void check();
    return () => controller.abort();
  }, [user]);

  function dismiss(quote: string) {
    removeMarker(user, quote);
    setFound((items) => items.filter((item) => item.marker.quote !== quote));
  }

  return <>{found.map(({ marker, order }) => <Notice key={marker.quote} tone={order ? "warning" : "info"}>
    {order ? <>Your interrupted order for <strong className="break-all">{marker.name}</strong> was created.{" "}
      <span onClickCapture={() => dismiss(marker.quote)}><TextLink href={`/dashboard/domains/orders/${order}`}>Continue this order</TextLink></span></>
      : <>We have not received an order for <strong className="break-all">{marker.name}</strong>. Nothing was charged.{" "}
        <button type="button" className="font-semibold underline" onClick={() => dismiss(marker.quote)}>Dismiss</button></>}
  </Notice>)}</>;
}
