import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

import { HowItWorksView } from "./how-it-works-view";

export const metadata = pageMetadata("/how-it-works");

export default function Page() {
  return (
    <>
      <PageJsonLd path="/how-it-works" />
      <HowItWorksView />
    </>
  );
}
