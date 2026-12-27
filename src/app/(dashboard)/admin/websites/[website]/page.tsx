import { AdminSite } from "@/features/vizo-sites/admin";
export default async function Page({ params, searchParams }: {
  params: Promise<{ website: string }>;
  searchParams: Promise<{ page?: string | string[]; revision?: string | string[] }>;
}) {
  const [{ website }, { page, revision }] = await Promise.all([params, searchParams]);
  const path = typeof page === "string" && page.length <= 130 ? page : "/";
  const expected = typeof revision === "string" && revision.length <= 30 ? revision : undefined;
  return <AdminSite key={website} id={website} initialPath={path} expectedRevision={expected} />;
}
