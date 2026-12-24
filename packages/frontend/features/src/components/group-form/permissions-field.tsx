"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetPermissionCatalog } from "../../api/hooks/groups/get-permission-catalog-hook";
import { errorCode } from "../../utils/action-error";
import { localizeError } from "../../utils/localize-error";
import { PermissionPicker } from "./permission-picker";

export function PermissionsField() {
  const tErrors = useTranslations("errors");
  const { data: catalog, error } = useGetPermissionCatalog();
  const code = errorCode(error);

  if (code) {
    return (
      <ErrorAlert message={localizeError(tErrors, code, "permissionCatalog")} />
    );
  }

  if (!catalog) return <Skeleton className="h-64 w-full shrink-0" />;

  return <PermissionPicker name="permissions" catalog={catalog} />;
}
