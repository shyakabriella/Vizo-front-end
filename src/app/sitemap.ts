import type { MetadataRoute } from "next";

import { domainSearchEnabled } from "@/features/vizo-domains/shared/purchase";
import {
  directoryOfferingUrl,
  getPublicBusinessFresh,
  getPublicBusinesses,
} from "@/lib/public-directory";

const PUBLIC_URL = "https://www.vizomap.com";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const businesses = await getPublicBusinesses();

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: PUBLIC_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${PUBLIC_URL}/business`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${PUBLIC_URL}/solutions`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${PUBLIC_URL}/solutions/salons`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${PUBLIC_URL}/solutions/restaurants`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${PUBLIC_URL}/solutions/hotels`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${PUBLIC_URL}/solutions/retail`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${PUBLIC_URL}/how-it-works`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${PUBLIC_URL}/pricing`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${PUBLIC_URL}/websites`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...(domainSearchEnabled
      ? [{ url: `${PUBLIC_URL}/domains`, changeFrequency: "weekly" as const, priority: 0.8 }]
      : []),
  ];

  const businessPages: MetadataRoute.Sitemap = businesses.map((business) => ({
    url: `${PUBLIC_URL}/business/${business.slug}`,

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
