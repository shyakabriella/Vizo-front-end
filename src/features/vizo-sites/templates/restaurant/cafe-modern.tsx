"use client";

import { useId, useState, type CSSProperties } from "react";

import { color, ink } from "../../content";

import type {
  ProfessionalTemplateProps,
} from "../../engine/template-types";

import { RestaurantHeader } from
  "./components/restaurant-header";

import { HeroRenderer } from
  "../../component-library/heroes/hero-renderer";

import { HeroSelector } from
  "../../component-library/heroes/hero-selector";

import type { HeroKey } from
  "../../component-library/heroes/registry";

import { MenuGrid } from "./components/menu-grid";

import { RestaurantFooter } from
  "./components/restaurant-footer";

import { TemplateImage } from
  "../../components/shared/template-image";

export function CafeModern(props: ProfessionalTemplateProps) {
  const { content, source, renderImage } = props;

  const prefix = `cafe-${useId()}`;

  const [hero, setHero] =
    useState<HeroKey>("fullscreen-slider");

  const [menuSearch, setMenuSearch] =
    useState("");

  const brand = color(
    content.design?.colors.primary ||
      content.branding.primary_color,
    "#783C25"
  );

  const gallery = content.gallery.flatMap(item => {
    const src = source(item.url);
    return src ? [{ ...item, src }] : [];
  });

  return (
    <article
      lang={content.website.language || undefined}
      className="@container min-w-0 overflow-hidden
        bg-[#faf9f6] font-sans text-stone-900"
      style={{
        "--brand": brand,
        "--brand-ink": ink(brand),
      } as CSSProperties}
    >
      <HeroSelector
        selected={hero}
        onSelect={setHero}
      />

      <RestaurantHeader {...props} prefix={prefix} />

      <main>
        <HeroRenderer
          key={hero}
          {...props}
          prefix={prefix}
          hero={hero}
          onSearch={setMenuSearch}
        />

        <MenuGrid
          {...props}
          prefix={prefix}
          searchQuery={menuSearch}
          onSearchChange={setMenuSearch}
        />

        <section
          id={`${prefix}-about`}
          className="mx-auto max-w-7xl px-5 py-12 @3xl:px-8"
        >
          <div className="rounded-3xl bg-stone-100
            px-7 py-10 @3xl:px-14">
            <p className="mb-3 text-xs font-semibold
              uppercase tracking-[0.2em] text-stone-500">
              Get to know us
            </p>

            <h2 className="font-serif text-3xl font-semibold
              @3xl:text-4xl">
              About {content.business.name}
            </h2>

            <p className="mt-5 max-w-3xl whitespace-pre-line
              leading-relaxed text-stone-600">
              {content.business.description}
            </p>
          </div>
        </section>

        {gallery.length > 0 && (
          <section className="mx-auto max-w-7xl
            px-5 py-10 @3xl:px-8">

            <h2 className="mb-6 font-serif text-3xl
              font-semibold">
              Our gallery
            </h2>

            <div className="grid grid-cols-2 gap-4
              @3xl:grid-cols-3">
              {gallery.map(item => (
                <TemplateImage
                  key={item.public_id}
                  src={item.src}
                  alt={item.alt_text || item.name || ""}
                  renderImage={renderImage}
                  className="aspect-[4/3] rounded-2xl"
                />
              ))}
            </div>
          </section>
        )}

        {content.faqs.length > 0 && (
          <section className="mx-auto max-w-4xl px-5 py-12">

            <h2 className="mb-6 font-serif text-3xl
              font-semibold">
              Frequently asked questions
            </h2>

            <div className="space-y-3">
              {content.faqs.map(faq => (
                <details
                  key={faq.public_id}
                  className="rounded-xl border
                    border-stone-200 bg-white p-5">
                  <summary className="cursor-pointer
                    font-medium">
                    {faq.question || faq.title}
                  </summary>

                  <p className="mt-4 whitespace-pre-line
                    text-sm leading-relaxed text-stone-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>

      <RestaurantFooter content={content} prefix={prefix} />
    </article>
  );
}
