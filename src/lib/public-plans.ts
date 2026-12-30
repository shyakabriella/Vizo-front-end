/** A subscription plan as an administrator saved it. Prices are whole Rwandan francs. */
export type PublicPlan = {
  slug: string;
  name: string;
  description: string;
  monthly: number;
  yearly: number;
  trialDays: number;
  points: string[];
  featured: boolean;
};

type ApiPlan = {
  slug: string;
  name: string;
  description?: string | null;
  pricing: { monthly: string | number; yearly: string | number; currency: string };
  trial_days?: number;
  selling_points?: string[];
  is_featured?: boolean;
};

export function readPlans(body: unknown): PublicPlan[] {
  const list = (body as { data?: ApiPlan[] } | null)?.data;
  if (!Array.isArray(list)) return [];

  return list
    .map((plan) => ({
      slug: plan.slug,
      name: plan.name,
      description: plan.description ?? "",
      monthly: Number(plan.pricing?.monthly ?? NaN),
      yearly: Number(plan.pricing?.yearly ?? NaN),
      trialDays: plan.trial_days ?? 0,
      points: plan.selling_points ?? [],
      featured: Boolean(plan.is_featured),
      currency: plan.pricing?.currency,
    }))
    .filter((plan) => plan.currency === "RWF" && plan.monthly >= 0 && plan.yearly >= 0)
    .map(({ slug, name, description, monthly, yearly, trialDays, points, featured }) => ({ slug, name, description, monthly, yearly, trialDays, points, featured }));
}

/** Active plans from the Vizo API. Without an answer there are none: visitors never see a guessed price. */
export async function publicPlans(
  request: typeof fetch = fetch,
  api = process.env.NEXT_PUBLIC_API_URL,
): Promise<PublicPlan[]> {
  if (!api) return [];
  try {
    const response = await request(`${api.replace(/\/+$/, "")}/plans`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4_000),
    } as RequestInit);
    return response.ok ? readPlans(await response.json()) : [];
  } catch {
    return [];
  }
}

export const rwf = (amount: number) => `RWF ${Math.round(amount).toLocaleString("en-US")}`;

/** Percent saved by paying yearly, rounded down so it is never overstated. */
export function yearlySaving(plan: Pick<PublicPlan, "monthly" | "yearly">): number {
  if (plan.monthly <= 0 || plan.yearly <= 0) return 0;
  return Math.max(0, Math.floor((1 - plan.yearly / (plan.monthly * 12)) * 100));
}
