"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import { useListGroups } from "../../../../api/hooks/groups/list-groups-hook";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { GROUP_PICKER_LIMIT } from "../constants";

export function GroupField() {
  const t = useTranslations("admin.users.group");
  const tErrors = useTranslations("errors");
  const { data: groups, error } = useListGroups({ limit: GROUP_PICKER_LIMIT });
  const code = errorCode(error);

  if (code) {
    return <ErrorAlert message={localizeError(tErrors, code, "listGroups")} />;
  }

  if (!groups) return <Skeleton className="h-20 w-full shrink-0" />;

  return (
    <RHFSelect
      name="group_id"
      label={t("title")}
      placeholder={t("none")}
      options={groups.data.map(({ id, name }) => ({ value: id, label: name }))}
      helperText={t("hint")}
    />
  );
}
