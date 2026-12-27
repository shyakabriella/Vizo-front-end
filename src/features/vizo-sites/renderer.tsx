"use client";

import type { CommerceCatalog } from "@/features/commerce/contract";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { siteApi } from "./api";
import { color, formatPrice, imageUrl, ink, offeringType, offeringsFor, safeLink, sections, visibleSections, type WebsiteContent } from "./content";
import type { Design } from "./design-contract";
import { resolvePage, type MenuItem } from "./pages-contract";
import { templates } from "./templates";
import styles from "./renderer.module.css";
import { professionalTemplates } from "./engine/template-registry";
import { PublishedRestaurantDesign } from "./templates/restaurant/designs/published-design";

type Location = WebsiteContent["locations"][number];

export function WebsiteMediaImage({ src, alt = "", hero = false }: { src: string | null; alt?: string; hero?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || src === failed) return null;
  if (src.startsWith("/") && !/^\/site-media\/[0-9A-HJKMNP-TV-Z]{26}$/.test(src)) return <PrivatePhoto key={src} path={src} alt={alt} eager={hero} />;
  // Direct allowlisted media keeps private requests out of shared Next.js image caches.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={hero ? "eager" : "lazy"} decoding="async" fetchPriority={hero ? "high" : "auto"} referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}

function PrivatePhoto({ path, alt, eager }: { path: string; alt: string; eager: boolean }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [image, setImage] = useState<string>();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    function load() {
      void siteApi.media(path, controller.signal).then((bytes) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(bytes);
        setImage(url);
      }, () => { if (!controller.signal.aborted) setUnavailable(true); });
    }
    const observer = eager ? undefined : new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer?.disconnect();
        load();
      }
    }, { rootMargin: "200px" });
    if (observer && marker.current) observer.observe(marker.current);
    else load();
    return () => {
      observer?.disconnect();
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, eager]);
  if (!image) return <span ref={marker} data-media-error={unavailable || undefined} className={styles.mediaState}>{unavailable ? "Image unavailable" : ""}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image} alt={alt} referrerPolicy="no-referrer" onError={() => { setImage(undefined); setUnavailable(true); }} />;
}

function ExternalLink({ url, children }: { url?: string | null; children: React.ReactNode }) {
  const href = safeLink(url);
  return href && <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function ContactLinks({ contact }: { contact: WebsiteContent["contact"] }) {
  const email = contact.email?.trim();
  const phone = contact.phone?.replace(/[ ().-]/g, "");
  const whatsapp = contact.whatsapp?.replace(/[ ().-]/g, "").replace(/^\+/, "");
  return <ul className={styles.links}>
    {email && /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email) &&
      <li><a href={`mailto:${email}`}>{email}</a></li>}
    {phone && /^\+?\d{6,15}$/.test(phone) && <li><a href={`tel:${phone}`}>{contact.phone}</a></li>}
    {whatsapp && /^\d{7,15}$/.test(whatsapp) && <li><ExternalLink url={`https://wa.me/${whatsapp}`}>WhatsApp</ExternalLink></li>}
    {safeLink(contact.external_website) && <li><ExternalLink url={contact.external_website}>External website</ExternalLink></li>}
  </ul>;
}

function SocialLinks({ links }: { links: WebsiteContent["social_links"] }) {
  if (Array.isArray(links)) return null;
  const social = Object.entries(links)
    .filter(([platform, url]) => ["facebook", "instagram", "linkedin", "youtube", "tiktok", "twitter", "x"].includes(platform) && safeLink(url));
  return social.length ? <ul className={styles.links}>{social.map(([platform, url]) =>
    <li key={platform}><ExternalLink url={url}>{platform}</ExternalLink></li>)}</ul> : null;
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function LocationCard({ item }: { item: Location }) {
  const address = ["street_address", "village", "cell", "sector", "city", "district", "province", "country"]
    .map((key) => item.address[key]).filter(Boolean);
  return <article className={styles.location}>
    <h3>{item.name}</h3>
    {address.length > 0 && <address>{[...new Set(address)].join(", ")}</address>}
    <ExternalLink url={item.google_maps_url}>Get directions</ExternalLink>
    <ContactLinks contact={item.contact} />
    {item.opening_hours.length > 0 && <><h4>Opening hours</h4><dl className={styles.hours}>
      {item.opening_hours.map((day) => <div key={day.day_of_week}><dt>{days[day.day_of_week]}</dt>
        <dd>{day.is_closed ? "Closed" : day.periods.filter((p) => p.opens_at && p.closes_at)
          .map((p) => `${p.opens_at?.slice(0,5)}–${p.closes_at?.slice(0,5)}`).join(", ")}</dd></div>)}
    </dl></>}
    {item.special_hours.length > 0 && <><h4>Special hours</h4><dl className={styles.hours}>
      {item.special_hours.map((day, i) => <div key={`${day.date}-${day.period}-${i}`}><dt>{day.date}</dt>
        <dd>{day.is_closed ? "Closed" : day.opens_at && day.closes_at ? `${day.opens_at.slice(0,5)}–${day.closes_at.slice(0,5)}` : null}</dd></div>)}
    </dl></>}
  </article>;
}

function Catalog({ content, section, source, links, anchor = section }: { content: WebsiteContent; section: string; source: MediaSource; links?: (item: string, label: string) => React.ReactNode; anchor?: string }) {
  const items = offeringsFor(content, section);
  const categories = content.catalog.categories.filter((cat) => items.some((item) => item.category_public_id === cat.public_id));
  const groups = [...categories.map((category) => ({ id: category.public_id, name: category.name, description: category.description,
    items: items.filter((item) => item.category_public_id === category.public_id) })),
  { id: "uncategorized", name: null, description: null, items: items.filter((item) => !categories.some((cat) => item.category_public_id === cat.public_id)) }];
  return <>
    {categories.length > 1 && <nav aria-label={`${sections[section]} categories`} className={styles.categories}>
      {categories.map((cat) => <a key={cat.public_id} href={`#${anchor}-${cat.public_id}`}>{cat.name}</a>)}</nav>}
    {groups.filter((group) => group.items.length > 0).map((group) => <div className={styles.group} id={`${anchor}-${group.id}`} key={group.id}>
      {group.name && <h3>{group.name}</h3>}{group.description && <p>{group.description}</p>}
      <div className={styles.cards}>{group.items.map((item) => {
        const image = source(item.image_url);
        const price = formatPrice(item, content.business.currency, content.website.language);
        return <article className={styles.card} key={item.public_id}>
          {image && <div className={styles.cardImage}><WebsiteMediaImage src={image} alt="" /></div>}
          <div className={styles.cardCopy}><h4>{links ? links(item.public_id, item.name) : item.name}</h4>
            {(item.description || item.short_description) && <p>{item.description || item.short_description}</p>}
            {item.duration_minutes ? <small>{item.duration_minutes} min</small> : null}
            {price && <strong>{price}{item.unit && price !== "Free" && price !== "Contact for price" ? ` / ${item.unit}` : ""}</strong>}
          </div>
        </article>;
      })}</div>
    </div>)}
  </>;
}

const fontPairs: Record<Design["typography"], readonly [string, string]> = {
  "modern-corporate": ["Arial, sans-serif", "system-ui, sans-serif"],
  "elegant-editorial": ["Georgia, serif", "system-ui, sans-serif"],
  "luxury-serif": ["Baskerville, Georgia, serif", "Georgia, serif"],
  "friendly-contemporary": ["Trebuchet MS, system-ui, sans-serif", "Verdana, sans-serif"],
  "clean-minimal": ["system-ui, sans-serif", "system-ui, sans-serif"],
  "bold-commercial": ["Impact, Arial Black, sans-serif", "Arial, sans-serif"],
  "professional-institutional": ["Cambria, Georgia, serif", "Tahoma, sans-serif"],
  "classic-business": ["Times New Roman, serif", "Arial, sans-serif"],
};

const fontOverrides = {
  system: "system-ui, sans-serif",
  grotesk: "Arial, sans-serif",
  serif: "Georgia, serif",
  humanist: "Trebuchet MS, system-ui, sans-serif",
  condensed: "Impact, Arial Black, sans-serif",
};

function designStyle(design: Design) {
  const [heading, body] = fontPairs[design.typography];
  return {
    ...Object.fromEntries(Object.entries(design.colors).map(([key, value]) => [`--d-${key.replaceAll("_", "-")}`, value])),
    "--d-heading-font": design.heading_font === "preset" ? heading : fontOverrides[design.heading_font],
    "--d-body-font": design.body_font === "preset" ? body : fontOverrides[design.body_font],
    "--d-card-alignment": design.card_alignment, "--d-section-heading": design.section_heading,
    "--d-hero-background": design.colors[design.hero_background],
    "--d-overlay": { soft: .2, medium: .4, strong: .65 }[design.overlay],
    "--d-nav-justify": { start: "flex-start", center: "center", end: "flex-end" }[design.navigation_alignment],
    "--d-focal": `${design.focal_x}% ${design.focal_y}%`,
    "--d-ratio": design.ratio.replace(":", " / "),
    "--d-fit": design.fit, "--d-alignment": design.alignment,
  };
}

type MediaSource = (url?: string | null) => string | null;
export function WebsiteRenderer({ content, mode, revisionId, selectedPath, onPage, addressable, miniature = false, commerce }: {
  content: WebsiteContent; mode: "editable" | "submitted" | "approved" | "public"; revisionId?: string;
  selectedPath?: string; onPage?: (path: string) => void; addressable?: boolean; miniature?: boolean; commerce?: CommerceCatalog;
}) {
  const template = templates[content.website.template_key];
  const [professionalPreview, setProfessionalPreview] =
    useState(addressable === true && !miniature);
  const [path, setPath] = useState("/");
  const [open, setOpen] = useState(false);
  const instance = useId();
  const workspace = content.pages;
  const route = workspace ? resolvePage(workspace, selectedPath ?? path) : null;
  const page = route && "page" in route ? route.page : undefined;
  const routeId = route?.id ?? (mode === "public" && selectedPath && Object.hasOwn(content.offering_routes ?? {}, selectedPath)
    ? content.offering_routes?.[selectedPath] : undefined);
  const offering = routeId ? content.catalog.offerings.find((item) => item.public_id === routeId) : undefined;
  const singleSection = mode === "public" && !workspace && selectedPath !== "/" ? selectedPath?.slice(1) : undefined;
  const shown = page?.sections.filter((section) => section.visible) ?? [];
  const pageHero = shown.find((section) => section.type === "home");
  const design = content.design ? { ...content.design, ...page?.appearance } : undefined;
  const attributes = design ? {
    "data-heading-weight": design.heading_weight, "data-body-size": design.body_size,
    "data-heading-scale": design.heading_scale, "data-line-height": design.line_height,
    "data-logo-size": design.logo_size, "data-header-height": design.header_height,
    "data-sticky": design.sticky, "data-hero-height": design.hero_height, "data-image-align": design.image_alignment,
    "data-section-background": design.section_background, "data-columns": design.columns,
    "data-button-size": design.button_size, "data-button-radius": design.button_radius,
    "data-card-radius": design.card_radius, "data-card-border": design.card_border,
    "data-card-shadow": design.card_shadow, "data-card-padding": design.card_padding,
  } : {};
  const scopedPath = (scope: string, id: string) => `/businesses/${encodeURIComponent(content.business.public_id)}/website/media/${scope}/${id}`;
  const versions = new Map(Object.values(content.verified_media ?? {}).map(({ url, id }) => [url, id]));
  const source: MediaSource = (url) => {
    if (!url) return null;
    if (mode === "public") return /^\/site-media\/[0-9A-HJKMNP-TV-Z]{26}$/.test(url) ? url : null;
    if (mode === "editable") {
      const asset = content.media_assets?.[url];
      if (asset) return scopedPath("current", asset);
      return content.media_assets === undefined ? imageUrl(url, content.business.public_id) : null;
    }
    const version = versions.get(url);
    return revisionId && version ? scopedPath(revisionId, version) : null;
  };
  const gallery = content.gallery.flatMap((item) => {
    const src = source(item.url);
    return src ? [{ ...item, src }] : [];
  });
  const navigation = visibleSections(content, gallery.length > 0);
  const description = content.business.description?.trim();
  const sentences = description?.match(/^.{35,155}?[.!?](?=\s|$)/u);
  const introduction = design?.description || (navigation.includes("about") ? sentences?.[0] || description : null);
  const target = content.primary_action !== "home" && navigation.includes(content.primary_action) ? content.primary_action : "contact";
  const primary = color(content.branding.primary_color, "#243450");
  const secondary = color(content.branding.secondary_color, "#536781");
  const cover = source(pageHero?.image_url || content.hero_media?.primary || content.branding.cover_image);
  const secondaryCover = source(content.hero_media?.secondary) ?? gallery.find((item) => item.src !== cover)?.src;
  const logo = source(content.branding.logo);
  const contactPath = workspace?.pages.find((entry) => entry.type === "contact")?.path ?? (mode === "public" ? "/contact" : "/");
  const sectionHref = (key: string) => mode === "public" ? (key === "home" ? "/" : `/${key}`) : `#${key}`;
  function go(destination: string) {
    if (onPage) onPage(destination); else setPath(destination);
    setOpen(false);
    requestAnimationFrame(() => {
      const current = document.getElementById(instance);
      current?.focus();
      current?.scrollIntoView({ block: "nearest" });
    });
  }
  function href(destination: string) {
    if (mode === "public") return destination;
    if (!addressable) return `#preview${destination}`;
    const params = new URLSearchParams({ page: destination });
    if (revisionId) params.set("revision", revisionId);
    return `?${params}`;
  }
  function link(destination: string, label: string, className?: string) {
    return <a className={className} href={href(destination)} onClick={(event) => {
      if (mode === "public") return;
      if (addressable && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      event.currentTarget.closest("details")?.removeAttribute("open");
      go(destination);
    }}>{label}</a>;
  }
  function offeringLink(id: string, label: string) {
    const destination = Object.entries(workspace?.offering_routes ?? content.offering_routes ?? {}).find(([, candidate]) => candidate === id)?.[0];
    return destination ? link(destination, label) : label;
  }
  function menu(items: MenuItem[]): React.ReactNode {
    return items.filter((item) => item.visible !== false).map((item, index) => {
      if (item.children?.length) return <details key={index} className={styles.dropdown} onKeyDown={(event) => {
        if (event.key === "Escape") { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); }
      }}><summary>{item.label}</summary><div>{menu(item.children)}</div></details>;
      const entry = workspace?.pages.find((candidate) => candidate.id === item.page_id);
      if (entry?.show_in_navigation && !entry.archived) return <span key={index}>{link(entry.path, item.label)}</span>;
      if (item.offering_id) {
        const rendered = offeringLink(item.offering_id, item.label);
        return typeof rendered === "string" ? null : <span key={index}>{rendered}</span>;
      }
      return item.url ? <span key={index}><ExternalLink url={item.url}>{item.label}</ExternalLink></span> : null;
    });
  }

  const professionalMenuPage = mode === "public"
    && workspace?.pages.some((page) => page.type === "menu" && !page.archived && page.path === (selectedPath ?? path));
  const usePublishedProfessional =
    mode !== "editable" &&
    content.business.type_slug === "restaurant" &&
    content.website.template_key === "restaurant" &&
    Boolean(content.professional_composition) &&
    (
      (selectedPath ?? path) === "/" ||
      professionalMenuPage ||
      Boolean(
        offering &&
        offeringsFor(content, "menu").some(
          item => item.public_id === offering.public_id
        )
      )
    );

  if (usePublishedProfessional) {
    return (
      <PublishedRestaurantDesign
        initialProductId={offering?.public_id}
        menuOnly={professionalMenuPage}
        publicNavigation={mode === "public"}
        commerce={mode === "public" ? commerce : undefined}
        content={content}
        source={source}
        renderImage={(src, alt, hero) => (
          <WebsiteMediaImage
            src={src}
            alt={alt}
            hero={hero}
          />
        )}
      />
    );
  }

  const canPreviewProfessional =
    !miniature &&
    mode === "editable" &&
    content.business.type_slug === "restaurant" &&
    content.website.template_key === "restaurant";

  if (canPreviewProfessional && professionalPreview) {
    const Template =
      professionalTemplates["cafe-modern"].component;

    return (
      <div className="min-w-0">
        <div className="flex flex-wrap items-center
          justify-between gap-3 border-b border-indigo-200
          bg-indigo-50 p-4">
          <span className="text-sm font-semibold text-indigo-900">
            Professional website designs — Private preview
          </span>
          <button
            type="button"
            onClick={() => setProfessionalPreview(false)}
            className="rounded-lg border border-indigo-200
              bg-white px-4 py-2 text-sm font-medium">
            Return to classic preview
          </button>
        </div>
        <Template
          content={content}
          source={source}
          renderImage={(src, alt, hero) => (
            <WebsiteMediaImage
              src={src}
              alt={alt}
              hero={hero}
            />
          )}
        />
      </div>
    );
  }

  return <article lang={content.website.language || undefined} className={styles.site} data-layout={template.layout}
    {...attributes} data-offerings={template.offerings} data-design={design?.version} data-header={design?.header}
    data-footer={design?.footer} data-hero={design?.hero} data-button={design?.button}
    data-card={design?.card} data-section={design?.section} data-gallery={design?.gallery}
    data-spacing={design?.spacing} data-width={design?.width} style={{ "--primary": primary, "--ink": ink(primary),
      "--secondary": secondary, "--tone": template.tone, ...(design ? designStyle(design) : {}) } as CSSProperties}>
    {canPreviewProfessional && (
      <div className="flex items-center justify-between
        gap-3 border-b border-indigo-200 bg-indigo-50 p-4">
        <span className="text-sm text-indigo-900">
          Vizo Sites 2.0
        </span>
        <button
          type="button"
          onClick={() => setProfessionalPreview(true)}
          className="rounded-lg bg-indigo-700 px-4 py-2
            text-sm font-semibold text-white">
          Explore website designs
        </button>
      </div>
    )}
    <a className={styles.skip} href={`#${workspace || offering ? instance : singleSection || "home"}`}>Skip to content</a>
    <header className={styles.header}>
      <a href={workspace || mode === "public" ? href("/") : "#home"} onClick={workspace && mode !== "public" ? (event) => { event.preventDefault(); go("/"); } : undefined} className={styles.brand}>{logo && <WebsiteMediaImage src={logo} hero />}{content.business.name}</a>
      <button className={styles.toggle} type="button" aria-expanded={open} aria-controls={`website-navigation-${instance}`} onClick={() => setOpen(!open)}>Menu</button>
      <nav id={`website-navigation-${instance}`} aria-label="Website" data-open={open}>{workspace ? menu(workspace.header) : navigation.map((key) =>
        <a key={key} href={sectionHref(key)} onClick={() => setOpen(false)}>{sections[key]}</a>)}</nav>
      {design?.header === "action" && (workspace ? link(contactPath, "Contact", styles.action) : <a className={styles.action} href={sectionHref(target)}>{sections[target]}</a>)}
    </header>
    {workspace || offering ? <div id={instance} tabIndex={-1}>
      {page ? <>
        {pageHero ? <div className={styles.hero} data-photo={Boolean(cover)}>
          <div className={styles.heroCopy}><h1>{pageHero.title || design?.heading || (page.type === "home" ? content.business.name : page.title)}</h1>
            {(pageHero.text || design?.description || page.description) && <p>{pageHero.text || design?.description || page.description}</p>}
            {link(contactPath, "Contact", styles.action)}</div>
          {cover && <div className={styles.heroPicture}><WebsiteMediaImage src={cover} alt={pageHero.alt ?? design?.alt} hero /></div>}
        </div> : <section className={styles.section}><h1>{page.title}</h1>{page.description && <p>{page.description}</p>}</section>}
        {shown.filter((section) => section.id !== pageHero?.id).map((section) => {
          const key = section.type;
          const destination = workspace?.pages.find((entry) => entry.id === section.target && !entry.archived)?.path;
          if (key === "divider") return <hr key={section.id} className={styles.section} />;
          if (key === "spacing") return <div key={section.id} className={styles.section} aria-hidden="true" />;
          const photograph = source(section.image_url);
          const hasDefaultContent = (key === "about" && Boolean(description))
            || (Object.hasOwn(offeringType, key) && offeringsFor(content, key).length > 0)
            || (key === "categories" && content.catalog.categories.length > 0)
            || (key === "gallery" && gallery.length > 0)
            || (key === "faqs" && content.faqs.length > 0)
            || (["locations", "location", "hours", "contact"].includes(key) && content.locations.length > 0)
            || key === "contact" || key === "cta";
          if (!section.text?.trim() && !photograph && !hasDefaultContent) return null;
          return <section id={section.id} key={section.id} className={styles.section}>
            {(section.title || sections[key]) && <h2>{section.title || sections[key]}</h2>}
            {section.text && <p>{section.text}</p>}
            {photograph && <div className={styles.cardImage}><WebsiteMediaImage src={photograph} alt={section.alt ?? ""} /></div>}
            {key === "about" && <p>{content.business.description}</p>}
            {Object.hasOwn(offeringType, key) && <Catalog content={content} section={key} source={source} links={offeringLink} anchor={section.id} />}
            {key === "categories" && <ul>{content.catalog.categories.map((cat) => <li key={cat.public_id}>{cat.name}</li>)}</ul>}
            {key === "gallery" && <div className={styles.gallery}>{gallery.map((item) =>
              <figure key={item.public_id}><div className={styles.galleryPicture}><WebsiteMediaImage src={item.src} alt={item.alt_text || ""} /></div>
                {item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div>}
            {key === "faqs" && content.faqs.map((faq) => <details key={faq.public_id}><summary>{faq.question || faq.title}</summary><p>{faq.answer}</p></details>)}
            {["locations", "location", "hours", "contact"].includes(key) && <div className={styles.locations}>
              {content.locations.map((location) => <LocationCard key={location.public_id} item={location} />)}</div>}
            {key === "contact" && <><ContactLinks contact={content.contact} /><SocialLinks links={content.social_links} /></>}
            {key === "cta" && link(destination ?? contactPath, section.title || "Contact", styles.action)}
          </section>;
        })}
      </> : offering ? <section className={styles.section}>
        <h1>{offering.name}</h1>{offering.category_name && <p>{offering.category_name}</p>}
        {source(offering.image_url) && <div className={styles.detailImage}><WebsiteMediaImage src={source(offering.image_url)} hero /></div>}
        {offering.short_description && <p>{offering.short_description}</p>}
        {offering.description && offering.description !== offering.short_description && <p>{offering.description}</p>}
        <p><strong>{formatPrice(offering, content.business.currency, content.website.language)}</strong></p>
        {offering.duration_minutes && <p>{offering.duration_minutes} min</p>}
        {link(contactPath, "Contact", styles.action)}
        {content.catalog.offerings.some((item) => item.type === offering.type && item.public_id !== offering.public_id) && <aside>
          <h2>More from {content.business.name}</h2><ul>{content.catalog.offerings.filter((item) => item.type === offering.type && item.public_id !== offering.public_id)
            .slice(0, 4).map((item) => <li key={item.public_id}>{offeringLink(item.public_id, item.name)}</li>)}</ul>
        </aside>}
      </section> : <section className={styles.section}><h1>Page not found</h1>{link("/", "Return to home", styles.action)}</section>}
    </div> : <>
    {!singleSection && <div id="home" className={styles.hero} tabIndex={-1} data-photo={Boolean(cover)}>
      <div className={styles.heroCopy}>
        {content.business.type && <p className={styles.category}>{content.business.type}</p>}
        <h1>{design?.heading || content.business.name}</h1>
        {introduction && <p className={styles.intro}>{introduction}</p>}
        <div className={styles.heroActions}><a className={styles.action} href={sectionHref(target)}>{sections[target]}</a>
          {design?.secondary_action === "contact" && target !== "contact" && <a className={styles.secondaryAction} href={sectionHref("contact")}>Contact</a>}
        </div>
      </div>
      {cover &&
        <div className={styles.heroPicture}><WebsiteMediaImage src={cover} alt={design?.alt} hero />
          {design?.hero === "editorial" && secondaryCover && <div className={styles.heroInset}>
            <WebsiteMediaImage src={secondaryCover} alt={design.secondary_alt} />
          </div>}
        </div>}
    </div>}
    {navigation.slice(1).filter((key) => !singleSection || key === singleSection).map((key) => <section id={key} className={styles.section} key={key} aria-label={sections[key]}>
      <h2>{sections[key]}</h2>
      {key === "about" && <p className={styles.about}>{content.business.description}</p>}
      {Object.hasOwn(offeringType, key) && <Catalog content={content} section={key} source={source} links={mode === "public" ? offeringLink : undefined} />}
      {key === "gallery" && <div className={styles.gallery}>{gallery.map((item) =>
        <figure key={item.public_id}>{item.src.startsWith("/") ? <div className={styles.galleryPicture}>
          <WebsiteMediaImage src={item.src} alt={item.alt_text || ""} />
        </div> : <a href={item.src} target="_blank" rel="noopener noreferrer" aria-label={item.alt_text || item.name || "Open image"}>
          <WebsiteMediaImage src={item.src} alt={item.alt_text || item.name || ""} /></a>}{item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div>}
      {key === "faqs" && content.faqs.map((faq) => <details key={faq.public_id}><summary>{faq.question || faq.title}</summary><p>{faq.answer}</p></details>)}
      {(key === "locations" || key === "hours" || key === "contact" && !navigation.includes("locations") && !navigation.includes("hours")) &&
        <div className={styles.locations}>{content.locations.map((item) => <LocationCard key={item.public_id} item={item} />)}</div>}
      {key === "contact" && <>
        <ContactLinks contact={content.contact} />
        <SocialLinks links={content.social_links} />
      </>}
    </section>)}
    {!singleSection && !navigation.includes("faqs") && content.faqs.length > 0 && <section className={styles.section} aria-label="Frequently asked questions">
      <h2>Frequently asked questions</h2>{content.faqs.map((faq) => <details key={faq.public_id}><summary>{faq.question || faq.title}</summary><p>{faq.answer}</p></details>)}
    </section>}
    </>}
    <footer className={styles.footer}>
      <strong>{design ? "© " : ""}{content.business.name}</strong>
      {workspace ? <nav aria-label="Footer" className={styles.links}>{menu(workspace.footer)}</nav> : design?.footer === "columns" && <nav aria-label="Footer" className={styles.links}>
        {navigation.map((key) => <a key={key} href={sectionHref(key)}>{sections[key]}</a>)}
      </nav>}
      {design && design.footer !== "minimal" && <div>
        {content.locations[0] && <p>{content.locations[0].name}</p>}
        <ContactLinks contact={content.contact} />
        <SocialLinks links={content.social_links} />
      </div>}
      <a href={`#${workspace || offering ? instance : singleSection || "home"}`}>Back to top</a>
    </footer>
  </article>;
}
