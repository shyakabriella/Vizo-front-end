import { OwnerPreview } from "@/features/vizo-sites/owner";
import { websiteTab } from "@/features/vizo-sites/workspace-tabs";
export default async function Page({ params, searchParams }: {
  params: Promise<{ business: string }>;
  searchParams: Promise<{ page?: string | string[]; returnTab?: string | string[] }>;
}) {
  const [{ business }, { page, returnTab }] = await Promise.all([params, searchParams]);
  const path = typeof page === "string" && page.length <= 130 ? page : "/";
  return <OwnerPreview key={business} id={business} initialPath={path} returnTab={websiteTab(typeof returnTab === "string" ? returnTab : "design")} />;
}
