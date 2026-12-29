import type { ReactNode } from "react";

import { JsonLd } from "@/components/public/json-ld";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";

type PublicLayoutProps = {
  children: ReactNode;
};

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <JsonLd nodes={[organizationSchema(), websiteSchema()]} />
      <PublicHeader />

      <div className="flex-1">{children}</div>

      <PublicFooter />
    </div>
  );
}
