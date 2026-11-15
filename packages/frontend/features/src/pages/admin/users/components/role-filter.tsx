"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Select } from "@repo/frontend/ui";
import { useQueryState } from "../../../../hooks/use-query-state";
import { ROLES } from "../../../../types/api/users";

const ALL = "all";

export function RoleFilter() {
  const t = useTranslations("admin.users");
  const tRoles = useTranslations("roles");
  const { searchParams, setQuery } = useQueryState();
  const value = searchParams.get("role") ?? ALL;

  const options = useMemo(
    () => [
      { id: ALL, label: t("allRoles") },
      ...ROLES.map((role) => ({ id: role as string, label: tRoles(role) })),
    ],
    [t, tRoles],
  );

  return (
    <Select
      className="w-full sm:w-[190px]"
      aria-label={t("filterByRole")}
      placeholder={t("allRoles")}
      options={options}
      identifier={(option) => option.id}
      value={options.find((option) => option.id === value) ?? null}
      onSelect={(option) =>
        setQuery({ role: option.id === ALL ? undefined : option.id })
      }
      renderListItem={(option) => option.label}
      renderLabel={(option) => option.label}
    />
  );
}
