"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@repo/frontend/ui";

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
  size?: "md" | "lg";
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
      <Modal.Container placement="center" size={size}>
        <Modal.Dialog
          role={role}
          aria-describedby={description && descriptionId}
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
