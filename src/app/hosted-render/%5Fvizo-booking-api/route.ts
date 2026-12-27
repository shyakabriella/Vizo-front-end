import { authorizedHostedHost } from "@/features/vizo-sites/hosted-request";
import { forwardBooking } from "@/features/bookings/hosted";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

export async function POST(request: Request) {
  const host = await authorizedHostedHost();
  if (!host || request.headers.get("origin") !== `https://${host}`) {
    return Response.json({ message: "Booking is unavailable." }, { status: 404, headers });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) {
    return Response.json({ message: "Use a JSON booking request." }, { status: 415, headers });
  }

  const reader = request.body.getReader();
  try {
    const decoder = new TextDecoder();
    let payload = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return Response.json({ message: "Booking request is too large." }, { status: 413, headers });
      }
      payload += decoder.decode(value, { stream: true });
    }
    const upstream = await forwardBooking(host, payload + decoder.decode(), request.headers.get("idempotency-key"));
    if (!upstream.headers.get("content-type")?.includes("application/json")) throw new Error("Unexpected booking response");
    return Response.json(await upstream.json(), { status: upstream.status, headers });
  } catch {
    return Response.json({ message: "The booking service is unavailable." }, { status: 503, headers });
  }
}
