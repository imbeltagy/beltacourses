"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { PermissionsField } from "./permissions-field";

export function GroupFields() {
  const t = useTranslations("admin.groups.form");
  const tCommon = useTranslations("common");

  return (
    <>
      <RHFInput name="name" label={tCommon("name")} type="text" />
      <RHFInput
        name="description"
        label={t("description")}
        multiline
        rows={3}
      />
      <PermissionsField />
    </>
  );
}
