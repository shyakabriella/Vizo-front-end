export type MullaProvider = "MTN_RW" | "AIRTEL_RW";

export type MullaPayment = {
  id: string;
  status: "pending" | "successful" | "failed" | "expired";
  confirming: boolean;
  needs_review: boolean;
  provider: MullaProvider;
  amount: number;
  currency: string;
  transaction_id: string;
  reference: string;
  gateway_reference: string | null;
  failure: string | null;
  failure_message: string | null;
  expires_at: string | null;
  paid_at: string | null;
};

export type MullaOptions = {
  available: boolean;
  providers: MullaProvider[];
  payment: MullaPayment | null;
};

export const providerNames: Record<MullaProvider, string> = {
  MTN_RW: "MTN MoMo",
  AIRTEL_RW: "Airtel Money",
};

/** Returns a message when the number cannot be right. The server checks again. */
export function checkPhone(
  provider: MullaProvider,
  phone: string,
): string | null {
  const digits = phone.replace(/[\s()-]+/g, "");
  const local = provider === "MTN_RW" ? /^(?:0|\+?250)?7[89]\d{7}$/ : /^(?:0|\+?250)?7[23]\d{7}$/;

  if (local.test(digits)) return null;

  return provider === "MTN_RW"
    ? "Enter an MTN number that starts with 078 or 079."
    : "Enter an Airtel number that starts with 072 or 073.";
}
