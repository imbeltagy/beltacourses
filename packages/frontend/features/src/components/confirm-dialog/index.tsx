"use client";

import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Dialog } from "../dialog";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant = "danger",
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  /** Defaults to "Cancel". */
  cancelLabel?: string;
  confirmVariant?: "danger" | "primary";
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("common");

  return (
    <Dialog
      role="alertdialog"
      title={title}
      description={description}
      isOpen={isOpen}
      isPending={isPending}
      onClose={onClose}
    >
      <Modal.Footer className="flex-wrap">
        <Button variant="tertiary" isDisabled={isPending} onPress={onClose}>
          {cancelLabel ?? t("cancel")}
        </Button>
        <Button
          variant={confirmVariant}
          isPending={isPending}
          onPress={onConfirm}
        >
          {confirmLabel}
        </Button>
      </Modal.Footer>
    </Dialog>
  );
}
