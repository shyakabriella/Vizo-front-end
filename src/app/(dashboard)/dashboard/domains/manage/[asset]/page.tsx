import { notFound, redirect } from "next/navigation";

/** Address used before the domain workspace. Kept for bookmarks and older messages. */
export default async function Page({ params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (!/^[1-9]\d{0,14}$/.test(asset)) notFound();
  redirect(`/dashboard/domains/${asset}`);
}
