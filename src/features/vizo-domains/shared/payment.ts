/** Customers are sent only to the hosted pages of the approved payment provider. */
export function paymentPage(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".pawapay.io") && !url.username && !url.port ? url.href : null;
  } catch {
    return null;
  }
}
