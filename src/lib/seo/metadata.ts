import type { Metadata } from "next";

import { publicPages, type PublicPath } from "../../config/public-pages.ts";
import { absoluteUrl, vizo } from "../../config/vizo.ts";
import type { DirectoryBusiness } from "../public-directory.ts";

type SocialInput = { title: string; description: string; url: string; image?: { url: string; alt: string } | null };

/** Open Graph and X card tags. Uses the Vizo card when a page has no image of its own. */
export function socialMetadata({ title, description, url, image }: SocialInput): Pick<Metadata, "openGraph" | "twitter"> {
  const { path, ...card } = vizo.socialImage;
  const picture = image ?? { url: absoluteUrl(path), ...card };

  return {
    openGraph: { type: "website", siteName: vizo.name, locale: "en_US", title, description, url, images: [picture] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: picture.url, alt: picture.alt }] },
  };
}

/** The first published image of a listed business, or null when it has none. */
export function businessImage(business: DirectoryBusiness, ...images: (string | null)[]) {
  const url = images.find((image) => image && /^https:\/\//i.test(image));

  return url ? { url, alt: business.name } : null;
}

/** Title, description, canonical address and sharing tags for one Vizo page. */
export function pageMetadata(path: PublicPath): Metadata {
  const { title, description } = publicPages[path];
  const url = absoluteUrl(path);
  const fullTitle = title.includes(vizo.name) ? title : `${title} | ${vizo.name}`;

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    ...socialMetadata({ title: fullTitle, description, url }),
  };
}
