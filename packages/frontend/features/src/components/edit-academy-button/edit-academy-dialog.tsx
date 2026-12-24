"use client";

import { useTranslations } from "next-intl";
import type { Academy } from "../../types/api/academies";
import { AcademyFields } from "../academy-form/academy-fields";
import { EditDialog } from "../edit-dialog";
import { useUpdateAcademySubmit } from "./use-update-academy-submit";

export function EditAcademyDialog({
  academy,
  onClose,
}: {
  academy: Academy;
  onClose: () => void;
}) {
  const t = useTranslations("academies");
  const { form, onSubmit } = useUpdateAcademySubmit({
    academy,
    onSaved: onClose,
  });

  return (
    <EditDialog
      title={t("edit")}
      form={form}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <AcademyFields logoHint={t("form.logoReplaceHint")} />
    </EditDialog>
  );
}
