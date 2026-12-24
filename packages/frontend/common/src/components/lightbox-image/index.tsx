"use client";

import { useTranslations } from "next-intl";
import { ZoomIn } from "lucide-react";
import { Modal } from "../../ui";
import { cn } from "../../utils";

/** A thumbnail (`children`) that opens the full image in a white box. */
export function LightboxImage({
  src,
  alt,
  className,
  children,
}: {
  src: string;
  alt: string;
  /** Shapes the thumbnail, so the hover effect is cut to the same corners. */
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");

  return (
    <Modal>
      <Modal.Trigger
        aria-label={t("viewImage", { name: alt })}
        className={cn(
          "group relative inline-flex shrink-0 cursor-zoom-in overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-focus",
          className,
        )}
      >
        {children}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <ZoomIn className="size-1/2 max-w-6" />
        </span>
      </Modal.Trigger>
      <Modal.Backdrop>
        <Modal.Container placement="center" size="lg">
          <Modal.Dialog aria-label={alt} className="bg-white">
            <Modal.CloseTrigger aria-label={t("close")} />
            <Modal.Body className="flex justify-center">
              {/* Not next/image: uploads come from storage hosts and in sizes it does not know. */}
              <img
                src={src}
                alt={alt}
                className="max-h-[75svh] max-w-full rounded-md object-contain"
              />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
