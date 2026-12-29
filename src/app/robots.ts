import type { MetadataRoute } from "next";

import { vizo } from "@/config/vizo";

const privatePaths = [
  "/admin/",
  "/dashboard/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/change-password",
  "/verify-email",
  "/billing/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ["Googlebot", "Bingbot", "OAI-SearchBot"],
        allow: "/",
        disallow: privatePaths,
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: privatePaths,
      },
    ],

    sitemap: `${vizo.url}/sitemap.xml`,
    host: vizo.url,
  };
}
