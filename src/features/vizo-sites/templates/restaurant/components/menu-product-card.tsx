import type {
  Offering,
  WebsiteContent,
} from "../../../content";

import { formatPrice } from "../../../content";

import type {
  ProfessionalTemplateProps,
} from "../../../engine/template-types";

import { TemplateImage } from
  "../../../components/shared/template-image";

type Props = Pick<
  ProfessionalTemplateProps,
  "source" | "renderImage"
> & {
  item: Offering;
  content: WebsiteContent;
  onSelect: () => void;
};

export function MenuProductCard({
  item,
  content,
  source,
  renderImage,
  onSelect,
}: Props) {
  const price = formatPrice(
    item,
    content.business.currency,
    content.website.language,
  );

  return (
    <article style={{ contentVisibility: "auto", containIntrinsicSize: "auto 320px" }} className="group flex min-w-0 flex-col
      overflow-hidden rounded-2xl border
      border-stone-200 bg-white transition
      hover:border-stone-400 hover:shadow-sm">

      <button type="button"
        aria-label={`View ${item.name}`}
        onClick={onSelect}
        className="block w-full overflow-hidden cursor-pointer">
      <TemplateImage
        src={source(item.image_url)}
        alt={item.name}
        renderImage={renderImage}
        className="aspect-[5/4] [&_img]:transition-transform
          [&_img]:duration-300 group-hover:[&_img]:scale-105"
      />
      </button>

      <div className="flex flex-1 flex-col p-4">

        {item.category_name && (
          <p className="text-xs font-medium text-stone-500">
            {item.category_name}
          </p>
        )}

        <h3 className="mt-1 break-words text-base
          font-semibold text-stone-900">
          <button type="button" onClick={onSelect}
            className="text-left hover:underline cursor-pointer">
            {item.name}
          </button>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm
          leading-relaxed text-stone-600">
          {item.short_description || item.description}
        </p>

        <div className="mt-auto flex flex-wrap
          items-center justify-between gap-3 pt-5">

          <strong className="text-base text-[var(--brand)]">
            {price || "Contact for price"}
          </strong>

          <button
            type="button"
            onClick={onSelect}
            className="rounded-full border
              border-stone-200 px-4 py-2 text-xs
              font-semibold text-stone-800
              hover:bg-stone-100"
          >
            View details
          </button>
        </div>
      </div>
    </article>
  );
}
