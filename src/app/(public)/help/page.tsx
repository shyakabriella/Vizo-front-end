import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

import { HelpView } from "./help-view";

export const metadata = pageMetadata("/help");

export default function Page() {
  return (
    <>
      <PageJsonLd path="/help" />
      <HelpView />
    </>
  );
}
