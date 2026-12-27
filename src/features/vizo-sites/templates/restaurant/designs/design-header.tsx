"use client";

import { useState } from "react";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import type { RestaurantDesign } from "./registry";

type Props = ProfessionalTemplateProps & {
  design: RestaurantDesign;
  prefix: string;
  publicNavigation?: boolean;
};

export function DesignHeader({
  content,
  source,
  renderImage,
  design,
  prefix,
  publicNavigation = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const logo = source(content.branding.logo);

  const links = [
    ["Home", "home"],
    ["Menu", "menu"],
    ["About", "about"],
    ["Contact", "contact"],
  ].filter(([, target]) =>
    target !== "about" ||
    content.professional_customization?.sections == null ||
    content.professional_customization.sections.includes("about")
  );

  function navigationHref(target: string) {
    if (!publicNavigation) return `#${prefix}-${target}`;

    if (target === "home") return "/";

    if (target === "menu") {
      return content.pages?.pages.find(
        page => page.type === "menu" && !page.archived
      )?.path ?? "/#menu";
    }

    return `/#${target}`;
  }

  const brand = (
    <a
      href={navigationHref("home")}
      className="flex min-w-0 items-center gap-3"
    >
      {logo && (
        <div className="size-11 shrink-0
          overflow-hidden [&_img]:size-full
          [&_img]:object-contain">
          {renderImage(logo, content.business.name)}
        </div>
      )}

      <span className="break-words text-xl
        font-semibold tracking-tight">
        {content.business.name}
      </span>
    </a>
  );

  return (
    <header
      className={`relative z-10
        border-b border-[var(--site-border)]
        bg-[var(--site-surface)]
        text-[var(--site-text)]
        ${
          design.id === "urban-cafe"
            ? "mx-3 mt-3 rounded-3xl border @3xl:mx-8"
            : ""
        }`}
    >
      {design.id === "elegant-dining" && (
        <div className="flex justify-center
          px-5 pb-2 pt-7 font-serif">
          {brand}
        </div>
      )}

      <div className={`mx-auto flex max-w-7xl
        flex-wrap items-center gap-4
        px-5 py-5 @3xl:px-10 ${
          design.id === "elegant-dining"
            ? "justify-center"
            : "justify-between"
        }`}>

        {design.id !== "elegant-dining" && brand}

        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${prefix}-navigation`}
          onClick={() => setOpen(!open)}
          className="rounded-full border
            border-[var(--site-border)]
            px-4 py-2 text-sm @3xl:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>

        <nav
          id={`${prefix}-navigation`}
          aria-label="Main navigation"
          className={`${open ? "flex" : "hidden"}
            w-full flex-col items-center gap-5
            text-sm font-medium
            @3xl:flex @3xl:w-auto
            @3xl:flex-row`}
        >
          {links.map(([label, target]) => (
            <a
              key={target}
              href={navigationHref(target)}
              onClick={() => setOpen(false)}
              className="transition hover:opacity-60"
            >
              {label}
            </a>
          ))}
        </nav>

        {design.id !== "elegant-dining" &&
          design.id !== "minimal-cafe" && (
          <a
            href={navigationHref(
              design.id === "catering-pro" ? "contact" : "menu"
            )}
            className="hidden rounded-full
              bg-[var(--brand)] px-6 py-3
              text-sm font-semibold
              text-[var(--brand-ink)]
              @3xl:inline-flex"
          >
            {design.id === "catering-pro"
              ? "Request information"
              : "Explore menu"}
          </a>
        )}

      </div>
    </header>
  );
}
