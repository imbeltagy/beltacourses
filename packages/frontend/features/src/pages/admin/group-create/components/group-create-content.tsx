"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { useGetPermissionCatalog } from "../../../../api/hooks/groups/get-permission-catalog-hook";
import { GroupForm } from "../../../../components/group-form";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";

export function GroupCreateContent() {
  const tErrors = useTranslations("errors");
  const { data: catalog, error: queryError } = useGetPermissionCatalog();
  const error = errorCode(queryError);

  if (error) {
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            {localizeError(tErrors, error, "permissionCatalog")}
          </Alert.Title>
        </Alert.Content>
      </Alert>
    );
  }

  if (!catalog) {
    return <Skeleton className="h-64 max-w-3xl" />;
  }

  return <GroupForm catalog={catalog} />;
}
