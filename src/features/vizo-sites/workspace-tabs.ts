export const websiteTabs = ["Overview", "Design", "Pages", "Navigation", "Media", "Domains", "SEO", "Publication"] as const;
export type WebsiteTab = typeof websiteTabs[number];

export function websiteTab(value?: string | null): WebsiteTab {
  return websiteTabs.find((tab) => tab.toLowerCase() === value?.toLowerCase()) ?? "Overview";
}

export function tabUrl(tab: WebsiteTab) {
  return `/dashboard/website?tab=${tab.toLowerCase()}`;
}

export function retainsPageWorkspace(from: WebsiteTab, to: WebsiteTab) {
  return [from, to].every((tab) => tab === "Pages" || tab === "Navigation");
}
