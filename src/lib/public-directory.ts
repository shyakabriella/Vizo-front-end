export interface DirectoryOpeningHour {
  day_of_week: number;
  period: number;
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
}

export interface DirectoryLocation {
  id: string;
  name: string;
  is_main: boolean;
  country: string | null;
  province: string | null;
  district: string | null;
  city: string | null;
  sector: string | null;
  cell: string | null;
  village: string | null;
  street_address: string | null;
  latitude: string | null;
  longitude: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  google_maps_url: string | null;
  opening_hours: DirectoryOpeningHour[];
}

export interface DirectoryOffering {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  type: string;
  short_description: string | null;
  description: string | null;
  pricing_type: string | null;
  price: string | null;
  price_min: string | null;
  price_max: string | null;
  currency: string | null;
  unit: string | null;
  duration_minutes: number | null;
  image_url: string | null;
  action_url: string | null;
}

export interface DirectoryBusiness {
  id: string;
  slug: string;
  name: string;
  legal_name: string | null;
  business_type: string | null;
  description: string | null;
  logo: string | null;
  cover_image: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  social_links: {
    facebook?: string | null;
    instagram?: string | null;
    tiktok?: string | null;
    youtube?: string | null;
    linkedin?: string | null;
    x?: string | null;
  };
  currency: string | null;
  timezone: string | null;
  language: string | null;
  public_url: string;
  locations: DirectoryLocation[];
  offerings: DirectoryOffering[];
  machine_readable: {
    profile: string;
    schema: string;
    llms: string;
  };
  published_at: string | null;
  updated_at: string | null;
}

export interface DirectoryBusinessSummary {
  id: string;
  slug: string;
  name: string;
  business_type: string | null;
  description: string | null;
  website: string | null;
  city: string | null;
  sector: string | null;
  district: string | null;
  country: string | null;
  public_url: string;
  updated_at: string | null;
}

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://www.vizo.asyncafrica.com/api"
).replace(/\/$/, "");

export async function getPublicBusiness(
  slug: string,
): Promise<DirectoryBusiness | null> {
  const response = await fetch(
    `${API_BASE}/public/directory/businesses/${encodeURIComponent(slug)}`,
    {
      headers: {
        Accept: "application/json",
      },
      next: {
        revalidate: 300,
      },
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Could not load public business: ${response.status}`);
  }

  const payload = (await response.json()) as {
    success: boolean;
    data: {
      business: DirectoryBusiness;
    };
  };

  return payload.data.business;
}

export async function getPublicBusinesses(): Promise<
  DirectoryBusinessSummary[]
> {
  const response = await fetch(`${API_BASE}/public/directory/businesses`, {
    headers: {
      Accept: "application/json",
    },
    next: {
      revalidate: 300,
    },
  });

  if (!response.ok) {
    throw new Error(`Could not load public businesses: ${response.status}`);
  }

  const payload = (await response.json()) as {
    success: boolean;
    data: {
      businesses: DirectoryBusinessSummary[];
    };
  };

  return payload.data.businesses;
}

export function directoryOfferingSegment(type: string): string {
  switch (type) {
    case "service":
      return "services";

    case "product":
      return "products";

    case "menu_item":
      return "menu";

    case "room":
      return "rooms";

    case "experience":
      return "experiences";

    case "package":
      return "packages";

    default:
      return "offerings";
  }
}

export function directoryOfferingUrl(
  business: DirectoryBusiness,
  offering: DirectoryOffering,
): string {
  return `${business.public_url}/${directoryOfferingSegment(
    offering.type,
  )}/${offering.slug}`;
}

export interface DirectoryOfferingPage {
  business: DirectoryBusiness;
  offering: DirectoryOffering;
}

export async function getPublicBusinessFresh(
  slug: string,
): Promise<DirectoryBusiness | null> {
  const response = await fetch(
    `${API_BASE}/public/directory/businesses/${encodeURIComponent(slug)}`,
    {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Could not load public business: ${response.status}`);
  }

  const payload = (await response.json()) as {
    success: boolean;
    data: {
      business: DirectoryBusiness;
    };
  };

  return payload.data.business;
}

export async function getPublicOfferingPage(
  businessSlug: string,
  kind: string,
  offeringSlug: string,
): Promise<DirectoryOfferingPage | null> {
  const business = await getPublicBusinessFresh(businessSlug);

  if (!business) {
    return null;
  }

  const offering = business.offerings.find(
    (item) =>
      item.slug === offeringSlug &&
      directoryOfferingSegment(item.type) === kind,
  );

  if (!offering) {
    return null;
  }

  return {
    business,
    offering,
  };
}
