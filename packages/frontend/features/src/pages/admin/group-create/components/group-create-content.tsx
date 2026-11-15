"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { getPermissionCatalogAction } from "../../../../api/actions/groups/get-permission-catalog-action";
import { GroupForm } from "../../../../components/group-form";
import { useApi } from "../../../../hooks/use-api";
import { localizeError } from "../../../../utils/localize-error";

export function GroupCreateContent() {
  const tErrors = useTranslations("errors");
  const { data: catalog, error } = useApi(getPermissionCatalogAction, []);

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
