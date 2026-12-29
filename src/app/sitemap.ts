import type { MetadataRoute } from "next";

import { indexablePaths, publicPages } from "@/config/public-pages";
import { absoluteUrl, vizo } from "@/config/vizo";
import { domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";
import {
  directoryOfferingUrl,
  getPublicBusinessFresh,
  getPublicBusinesses,
} from "@/lib/public-directory";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const businesses = await getPublicBusinesses();

  const staticPages: MetadataRoute.Sitemap = indexablePaths(domainSearchEnabled).map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: publicPages[path].frequency,
    priority: publicPages[path].priority,
  }));

  const businessPages: MetadataRoute.Sitemap = businesses.map((business) => ({
    url: `${vizo.url}/business/${business.slug}`,

    ...(business.updated_at
      ? {
          lastModified: new Date(business.updated_at),
        }
      : {}),

    changeFrequency: "weekly" as const,

    priority: 0.9,
  }));

  const businessDetails = await Promise.all(
    businesses.map((business) => getPublicBusinessFresh(business.slug)),
  );

  const offeringPages: MetadataRoute.Sitemap = businessDetails.flatMap(
    (business) => {
      if (!business) {
        return [];
      }

      return business.offerings.map((offering) => ({
        url: directoryOfferingUrl(business, offering),

        ...(business.updated_at
          ? {
              lastModified: new Date(business.updated_at),
            }
          : {}),

        changeFrequency: "weekly" as const,

        priority: 0.8,
      }));
    },
  );

  return [...staticPages, ...businessPages, ...offeringPages];
}
