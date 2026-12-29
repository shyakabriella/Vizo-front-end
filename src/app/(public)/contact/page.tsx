import { PageJsonLd } from "@/components/public/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

import { ContactView } from "./contact-view";

export const metadata = pageMetadata("/contact");

export default function Page() {
  return (
    <>
      <PageJsonLd path="/contact" />
      <ContactView />
    </>
  );
}
