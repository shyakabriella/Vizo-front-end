"use client";

import { useEffect, useRef } from "react";
import { X, ShoppingBag } from "lucide-react";
import type { ProfessionalTemplateProps } from "@/features/vizo-sites/engine/template-types";
import { RestaurantCheckout } from "./restaurant-checkout";

type Props = Pick<
  ProfessionalTemplateProps,
  "content" | "source" | "renderImage"
> & {
  onClose: () => void;
};

export function RestaurantOrderModal({
  content,
  source,
  renderImage,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;

    if (element && !element.open) {
      element.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;

      if (element?.open) {
        element.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="restaurant-order-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="
        fixed inset-x-0 bottom-0 top-auto m-0
        mx-auto w-full max-w-none
        max-h-[95dvh]
        overflow-hidden rounded-t-[24px]
        border-0 bg-[var(--site-surface,#ffffff)]
        p-0 text-[var(--site-text,#29231e)]
        shadow-2xl
        backdrop:bg-black/50
        sm:inset-0 sm:m-auto
        sm:w-[calc(100%-2rem)]
        sm:max-w-[980px]
        sm:max-h-[90dvh]
        sm:rounded-[24px]
      "
    >
      <div className="flex max-h-[95dvh] min-w-0 flex-col sm:max-h-[90dvh]">

        <header className="shrink-0 border-b border-black/10 px-4 pb-4 pt-3 sm:px-6 sm:pt-5">

          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 sm:hidden" />

          <div className="flex items-center justify-between gap-3">

            <div className="flex min-w-0 items-center gap-3">

              <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-black/10">
                <ShoppingBag size={20} />
              </div>

              <div className="min-w-0">

                <h2
                  id="restaurant-order-title"
                  className="text-lg font-semibold tracking-tight"
                >
                  Your order
                </h2>

                <p className="truncate text-xs opacity-60">
                  {content.business.name}
                </p>

              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close order"
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-black/10 transition hover:bg-black/5"
            >
              <X size={20} />
            </button>

          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">

          <RestaurantCheckout
            content={content}
            source={source}
            renderImage={renderImage}
            onBack={onClose}
            modalMode
          />

        </div>
      </div>
    </dialog>
  );
}
