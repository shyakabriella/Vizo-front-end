"use client";

import { useState } from "react";
import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

export function RestaurantHeader({
  content,
  source,
  renderImage,
  prefix,
}: ProfessionalTemplateProps & { prefix: string }) {
  const [open, setOpen] = useState(false);
  const logo = source(content.branding.logo);

  return (
    <header className="border-b border-stone-200
      bg-white">
      <div className="mx-auto flex max-w-7xl
        flex-wrap items-center justify-between
        gap-4 px-5 py-4 @3xl:px-10">

        <a
          href={`#${prefix}-home`}
          className="flex min-w-0 items-center gap-3"
        >
          {logo && (
            <div className="size-12 shrink-0 overflow-hidden
              rounded-lg [&_img]:h-full [&_img]:w-full
              [&_img]:object-contain">
              {renderImage(logo, content.business.name)}
            </div>
          )}

          <span className="break-words font-serif
            text-xl font-bold text-stone-900">
            {content.business.name}
          </span>
        </a>

        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${prefix}-nav`}
          onClick={() => setOpen(!open)}
          className="rounded-lg border border-stone-200
            px-4 py-2 text-sm @3xl:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>

        <nav
          id={`${prefix}-nav`}
          aria-label="Website navigation"
          className={`${open ? "flex" : "hidden"}
            w-full flex-col gap-4 text-sm font-medium
            text-stone-700 @3xl:flex @3xl:w-auto
            @3xl:flex-row @3xl:items-center`}
        >
          {[
            ["Home", "home"],
            ["Our Menu", "menu"],
            ["About Us", "about"],
            ["Contact", "contact"],
          ].map(([label, section]) => (
            <a
              key={section}
              href={`#${prefix}-${section}`}
              onClick={() => setOpen(false)}
              className="py-2 hover:text-[var(--brand)]"
            >
              {label}
            </a>
          ))}

          <a
            href={`#${prefix}-menu`}
            className="rounded-full bg-[var(--brand)]
              px-6 py-3 text-center font-semibold
              text-[var(--brand-ink)]"
          >
            Explore Menu
          </a>
        </nav>
      </div>
    </header>
  );
}
