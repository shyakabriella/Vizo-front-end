import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { useTypeScriptCli: false },
  // Always send the title, canonical and sharing tags inside <head>. By default Next.js streams them into the
  // body of dynamic pages, such as business profiles, where crawlers that do not run JavaScript may miss them.
  htmlLimitedBots: /.*/,
  async headers() {
    const privateAreas = ["/dashboard/:path*", "/admin/:path*", "/billing/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));

    const protectedPages = ["/dashboard/website/:path*", "/admin/websites/:path*", "/dashboard/domains/:path*", "/admin/domains/:path*", "/dashboard/bookings/:path*", "/dashboard/commerce/:path*", "/hosted-render/_vizo-shop", "/hosted-render/_vizo-checkout"].map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store, max-age=0" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }));

    return [...privateAreas, ...protectedPages];
  },
};

export default nextConfig;
