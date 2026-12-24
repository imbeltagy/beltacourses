"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { EditDialog } from "../../../../components/edit-dialog";
import type { PlatformFees } from "../../../../types/api/fees";
import { useFeesSubmit } from "../hooks/use-fees-submit";

export function EditFeesDialog({
  fees,
  onClose,
}: {
  fees: PlatformFees;
  onClose: () => void;
}) {
  const t = useTranslations("admin.fees");
  const { form, onSubmit } = useFeesSubmit({ fees, onSaved: onClose });

  return (
    <EditDialog
      title={t("editTitle")}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <p className="text-muted text-sm">{t("editHint")}</p>
      {(["teacher", "academy"] as const).map((seller) => (
        <RHFInput
          key={seller}
          name={seller}
          label={t(`${seller}Percent`)}
          inputMode="numeric"
          dir="ltr"
        />
      ))}
    </EditDialog>
  );
}
