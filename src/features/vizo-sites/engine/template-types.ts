import type { ReactNode } from "react";
import type { WebsiteContent } from "../content";

export type ProfessionalTemplateProps = {
  content: WebsiteContent;
  source: (url?: string | null) => string | null;
  renderImage: (
    src: string,
    alt: string,
    hero?: boolean
  ) => ReactNode;
};
