"use client";

import { useTranslations } from "next-intl";
import type { Academy } from "../../types/api/academies";
import { EditButton } from "../edit-button";
import { EditAcademyDialog } from "./edit-academy-dialog";

export function EditAcademyButton({ academy }: { academy: Academy }) {
  const t = useTranslations("academies");

  return (
    <EditButton
      label={t("edit")}
      renderDialog={(close) => (
        <EditAcademyDialog academy={academy} onClose={close} />
      )}
    />
  );
}
