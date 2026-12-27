import { forwardCommerce } from "@/features/commerce/hosted";
import { authorizedHostedHost } from "@/features/vizo-sites/hosted-request";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

export async function POST(request: Request) {
  const host = await authorizedHostedHost();
  if (process.env.VIZO_PUBLIC_COMMERCE_ENABLED !== "true" || !host || request.headers.get("origin") !== `https://${host}`) {
    return Response.json({ message: "Ordering is unavailable." }, { status: 404, headers });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) {
    return Response.json({ message: "Use a JSON ordering request." }, { status: 415, headers });
  }
  const reader = request.body.getReader();
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let payload = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32768) {
        await reader.cancel();
        return Response.json({ message: "Ordering request is too large." }, { status: 413, headers });
      }
      payload += decoder.decode(value, { stream: true });
    }

    const upstream = await forwardCommerce(host, payload + decoder.decode(), request.headers.get("idempotency-key"));
    if (!upstream.headers.get("content-type")?.includes("application/json")) throw new Error("Invalid upstream response");
    if (upstream.status >= 500) throw new Error("Ordering service unavailable");
    return Response.json(await upstream.json(), { status: upstream.status, headers });
  } catch {
    return Response.json({ message: "The ordering service is unavailable." }, { status: 503, headers });
  }
}
