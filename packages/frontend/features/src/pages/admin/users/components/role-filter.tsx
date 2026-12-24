"use client";

import { useTranslations } from "next-intl";
import { TableFilter } from "../../../../components/table-filter";
import { ROLES } from "../../../../types/api/users";

export function RoleFilter() {
  const t = useTranslations("admin.users");
  const tRoles = useTranslations("roles");

  return (
    <TableFilter
      name="role"
      label={t("filterByRole")}
      allLabel={t("allRoles")}
      options={ROLES.map((role) => ({ id: role, label: tRoles(role) }))}
    />
  );
}
