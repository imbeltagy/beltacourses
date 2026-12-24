"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@repo/frontend/ui";

/** HeroUI's widest titled modal is `lg`, so `xl` widens that one. */
const SIZES = {
  md: { container: "md", className: undefined },
  lg: { container: "lg", className: undefined },
  xl: { container: "lg", className: "max-w-3xl" },
} as const;

/** A titled modal. Its children are a `Modal.Body`, a `Modal.Footer`, or both. */
export function Dialog({
  title,
  description,
  isOpen,
  isPending,
  onClose,
  size = "md",
  role,
  children,
}: {
  title: string;
  description?: string;
  isOpen: boolean;
  /** Keeps the dialog open until the request it started has answered. */
  isPending: boolean;
  onClose: () => void;
  size?: keyof typeof SIZES;
  role?: "alertdialog";
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const descriptionId = useId();

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <Modal.Container placement="center" size={SIZES[size].container}>
        <Modal.Dialog
          role={role}
          aria-describedby={description && descriptionId}
          className={SIZES[size].className}
        >
          <Modal.CloseTrigger aria-label={t("close")} />
          <Modal.Header className="gap-1 pe-10">
            <Modal.Heading className="text-lg font-semibold wrap-anywhere">
              {title}
            </Modal.Heading>
            {description && (
              <p
                id={descriptionId}
                className="text-muted text-sm wrap-anywhere"
              >
                {description}
              </p>
            )}
          </Modal.Header>
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
