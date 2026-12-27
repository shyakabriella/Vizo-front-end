import type { ReactNode } from "react";

type Props = {
  src: string | null;
  alt: string;
  renderImage: (
    src: string,
    alt: string,
    hero?: boolean
  ) => ReactNode;
  hero?: boolean;
  className?: string;
};

export function TemplateImage({
  src,
  alt,
  renderImage,
  hero = false,
  className = "",
}: Props) {
  return (
    <div
      className={`relative overflow-hidden
        bg-stone-100
        [&_img]:h-full
        [&_img]:w-full
        [&_img]:object-cover
        ${className}`}
    >
      {src ? (
        renderImage(src, alt, hero)
      ) : (
        <div className="flex h-full min-h-24 items-center
          justify-center p-4 text-center text-sm
          text-stone-500">
          {alt}
        </div>
      )}
    </div>
  );
}
