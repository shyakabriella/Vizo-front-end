import { OwnerSites } from "@/features/vizo-sites/owner";
import { websiteTab } from "@/features/vizo-sites/workspace-tabs";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const { tab } = await searchParams;
  return <OwnerSites initialTab={websiteTab(typeof tab === "string" ? tab : null)} />;
}
