import Script from "next/script";

type Props = {
  siteId?: string;
  scriptUrl?: string;
};

/** Only included by the public, approved hosted website renderer. */
export function WebsiteConnectScript({ siteId, scriptUrl }: Props) {
  if (!siteId || !scriptUrl) return null;

  return (
    <Script
      src={scriptUrl}
      strategy="afterInteractive"
      data-vizo-site-id={siteId}
    />
  );
}
