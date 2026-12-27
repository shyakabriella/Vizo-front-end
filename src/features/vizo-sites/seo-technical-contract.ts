import { z } from "zod";

export const resourcePaths = {
  sitemap: "/sitemap.xml",
  robots: "/robots.txt",
  schema: "/schema.json",
  profile: "/profile.json",
  llms: "/llms.txt",
  indexnow_key: "/indexnow-key.txt",
} as const;

export const resourceKey = z.enum([
  "sitemap",
  "robots",
  "schema",
  "profile",
  "llms",
  "indexnow_key",
]);

export const technicalResource = z.object({
  key: resourceKey,
  label: z.string(),
  path: z.string(),
  description: z.string(),

  url: z.string().url().nullable(),

  state: z.enum([
    "eligible",
    "publication_required",
    "disabled",
  ]),

  http_verified: z.boolean(),
});

function validOrigin(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:"
      && url.origin === value
      && !url.username
      && !url.password
      && !url.port
      && url.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

export const technicalSeoResponse = z.object({
  canonical_origin: z.string().nullable(),

  serving_state: z.enum([
    "eligible",
    "domain_required",
    "publication_required",
  ]),

  live_http_verified: z.boolean(),

  resources: z.array(technicalResource),
}).superRefine((value, context) => {
  const origin = value.canonical_origin;

  if (origin !== null && !validOrigin(origin)) {
    context.addIssue({
      code: "custom",
      path: ["canonical_origin"],
      message: "Invalid canonical HTTPS origin.",
    });
  }

  if (
    value.serving_state === "eligible"
    && origin === null
  ) {
    context.addIssue({
      code: "custom",
      path: ["canonical_origin"],
      message: "Eligible serving requires an origin.",
    });
  }

  const seen = new Set<string>();

  for (const [index, item] of value.resources.entries()) {
    const expectedPath = resourcePaths[item.key];

    if (
      seen.has(item.key)
      || item.path !== expectedPath
    ) {
      context.addIssue({
        code: "custom",
        path: ["resources", index],
        message: "Invalid or duplicate resource.",
      });
    }

    seen.add(item.key);

    if (item.state === "eligible") {
      if (
        value.serving_state !== "eligible"
        || !origin
        || item.url !== `${origin}${expectedPath}`
      ) {
        context.addIssue({
          code: "custom",
          path: ["resources", index, "url"],
          message: "Unexpected resource destination.",
        });
      }
    } else if (item.url !== null) {
      context.addIssue({
        code: "custom",
        path: ["resources", index, "url"],
        message: "Unavailable resource must not expose a URL.",
      });
    }

    if (
      item.http_verified
      && item.state !== "eligible"
    ) {
      context.addIssue({
        code: "custom",
        path: ["resources", index, "http_verified"],
        message: "Unavailable resource cannot be verified.",
      });
    }
  }

  if (
    seen.size !== Object.keys(resourcePaths).length
  ) {
    context.addIssue({
      code: "custom",
      path: ["resources"],
      message: "Incomplete discovery resource inventory.",
    });
  }
});

export type TechnicalSeoData =
  z.infer<typeof technicalSeoResponse>;

export type TechnicalResource =
  z.infer<typeof technicalResource>;
