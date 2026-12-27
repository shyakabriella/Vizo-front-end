import {
  authorizedHostedHost,
} from "@/features/vizo-sites/hosted-request";

export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Content-Type": "text/plain; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};

function unavailable(): Response {
  return new Response("Website unavailable.", {
    status: 404,
    headers: responseHeaders,
  });
}

export async function GET(): Promise<Response> {
  const host = await authorizedHostedHost();

  if (!host) return unavailable();

  try {
    const response = await fetch(
      "http://127.0.0.1:3918/api/hosted/indexnow-key",
      {
        cache: "no-store",
        redirect: "error",
        headers: {
          "X-Vizo-Hosted-Host": host,
          Accept: "text/plain",
        },
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!response.ok) return unavailable();

    const key = await response.text();

    if (!/^[a-f0-9]{64}$/.test(key)) {
      return unavailable();
    }

    return new Response(key, {
      status: 200,
      headers: responseHeaders,
    });
  } catch {
    return unavailable();
  }
}
