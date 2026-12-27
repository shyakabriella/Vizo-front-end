import type { NextRequest } from "next/server";

import { createLimiter, domainExtensions, domainNames, lookup } from "@/lib/domain-check";

export const dynamic = "force-dynamic";

const allowed = createLimiter();
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest) {
  const names = domainNames((request.nextUrl.searchParams.get("name") ?? "").slice(0, 100));
  if (!names) return answer({ message: `Use letters, numbers or hyphens, with one of these endings: ${domainExtensions.map((item) => `.${item}`).join(", ")}.` }, 422);
  if (!allowed(request.headers.get("x-real-ip") ?? "unknown")) return answer({ message: "Too many searches. Please wait a minute and try again." }, 429);
  return answer({ results: await Promise.all(names.map((name) => lookup(name))) });
}
