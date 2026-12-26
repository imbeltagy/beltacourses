"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";

/** The buttons under a form in a dialog or a side panel. */
export function FormActions({
  formId,
  submitLabel,
  submitVariant,
  isPending,
  isDisabled,
  onCancel,
}: {
  formId: string;
  submitLabel: string;
  submitVariant?: "primary" | "danger";
  isPending: boolean;
  isDisabled?: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations("common");

  return (
    <>
      <Button variant="tertiary" isDisabled={isPending} onPress={onCancel}>
        {t("cancel")}
      </Button>
      <Button
        type="submit"
        form={formId}
        isPending={isPending}
        variant={submitVariant}
        isDisabled={isDisabled}
      >
        {submitLabel}
      </Button>
    </>
  );
}
