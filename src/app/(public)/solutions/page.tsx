import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

import { SolutionsView } from "./solutions-view";

export const metadata = pageMetadata("/solutions");

export default function Page() {
  return (
    <>
      <PageJsonLd path="/solutions" />
      <SolutionsView />
    </>
  );
}
