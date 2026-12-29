import type { PublicPath } from "@/config/public-pages";
import { pageSchema, type SchemaNode, serializeSchema } from "@/lib/seo/schema";

/** One structured data block, written into the first HTML response. */
export function JsonLd({ nodes }: { nodes: SchemaNode[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(nodes) }} />;
}

/** Describes one Vizo page and its breadcrumbs, plus anything else that page shows. */
export function PageJsonLd({ path, extra = [] }: { path: PublicPath; extra?: SchemaNode[] }) {
  return <JsonLd nodes={[...pageSchema(path), ...extra]} />;
}
