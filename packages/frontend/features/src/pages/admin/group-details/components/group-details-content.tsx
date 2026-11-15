"use client";

import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Alert, Skeleton, StatusBadge } from "@repo/frontend/ui";
import { getGroupAction } from "../../../../api/actions/groups/get-group-action";
import { getPermissionCatalogAction } from "../../../../api/actions/groups/get-permission-catalog-action";
import { GroupForm } from "../../../../components/group-form";
import { PageWrapper } from "../../../../components/page-wrapper";
import { DATE_FORMAT } from "../../../../configs/formats";
import { useApi } from "../../../../hooks/use-api";
import { localizeError } from "../../../../utils/localize-error";
import { DeleteGroupButton } from "./delete-group-button";

export function GroupDetailsContent({ id }: { id: string }) {
  const t = useTranslations("admin.groups");
  const tErrors = useTranslations("errors");
  const format = useFormatter();

  const {
    data: group,
    error,
    refetch: refetchGroup,
  } = useApi(() => getGroupAction(id), [id]);
  const { data: catalog, error: catalogError } = useApi(
    getPermissionCatalogAction,
    [],
  );

  if (error) {
    if (error === "GROUP_NOT_FOUND") notFound();

    return (
      <PageWrapper title={t("title")}>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {localizeError(tErrors, error, "getGroup")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      </PageWrapper>
    );
  }

  if (!group) {
    return (
      <PageWrapper title={t("title")}>
        <Skeleton className="h-64 w-full" />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={group.name}
      description={t("details.description", {
        count: group.users_count,
        created: format.dateTime(new Date(group.created_at), DATE_FORMAT),
      })}
      action={<DeleteGroupButton groupId={group.id} />}
    >
      <div className="mb-4 flex items-center gap-2">
        <StatusBadge variant="secondary">
          {t("details.members", { count: group.users_count })}
        </StatusBadge>
      </div>

      {catalogError ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {localizeError(tErrors, catalogError, "permissionCatalog")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      ) : catalog ? (
        // Keyed by `updated_at` so a save remounts the form on the new values.
        <GroupForm
          key={group.updated_at}
          group={group}
          catalog={catalog}
          onSaved={refetchGroup}
        />
      ) : (
        <Skeleton className="h-64 max-w-3xl" />
      )}
    </PageWrapper>
  );
}
