import type { NextRequest } from "next/server";

import { createLimiter, lookup } from "@/lib/domain-check";
import { domainExtensions, similarNames, splitDomain } from "@/lib/domain-names";

export const dynamic = "force-dynamic";

const allowed = createLimiter();
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Only the first part of the name is used, so one answer covers every ending. */
export async function GET(request: NextRequest) {
  const { label, valid } = splitDomain((request.nextUrl.searchParams.get("name") ?? "").slice(0, 100));
  if (!valid) return answer({ message: "Use letters, numbers and hyphens only." }, 422);
  if (!allowed(request.headers.get("x-real-ip") ?? "unknown")) return answer({ message: "Too many searches. Please wait a minute and try again." }, 429);
  const names = [...domainExtensions.map((item) => `${label}.${item}`), ...similarNames(label)];
  return answer({ results: await Promise.all(names.map((name) => lookup(name))) });
}
