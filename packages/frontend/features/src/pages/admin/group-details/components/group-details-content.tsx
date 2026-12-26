"use client";

import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Skeleton, StatusBadge } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetGroup } from "../../../../api/hooks/groups/get-group-hook";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { EditButton } from "../../../../components/edit-button";
import { PageWrapper } from "../../../../components/page-wrapper";
import { DATE_FORMAT } from "../../../../configs/formats";
import { useIsSuperAdmin } from "../../../../hooks/use-is-super-admin";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { DeleteGroupButton } from "./delete-group-button";
import { EditGroupDrawer } from "./edit-group-drawer";
import { GroupPermissionsCard } from "./group-permissions-card";

export function GroupDetailsContent({ id }: { id: string }) {
  const t = useTranslations("admin.groups");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const format = useFormatter();
  const isSuperAdmin = useIsSuperAdmin();

  const { data: group, error: groupError } = useGetGroup(id);
  const error = errorCode(groupError);

  if (error === "GROUP_NOT_FOUND") notFound();

  if (!group) {
    return (
      <PageWrapper title={t("title")}>
        {error ? (
          <ErrorAlert message={localizeError(tErrors, error, "getGroup")} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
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
      action={
        isSuperAdmin && (
          <div className="flex flex-wrap gap-2">
            <DeleteGroupButton groupId={group.id} />
            <EditButton
              label={t("edit")}
              renderDialog={(close) => (
                <EditGroupDrawer group={group} onClose={close} />
              )}
            />
          </div>
        )
      }
    >
      <div className="mb-4 flex items-center gap-2">
        <StatusBadge variant="secondary">
          {t("details.members", { count: group.users_count })}
        </StatusBadge>
      </div>

      <div className="flex flex-col gap-4">
        <DetailsCard className="max-w-3xl">
          <dl className="flex flex-col gap-4">
            <DetailField label={tCommon("name")} value={group.name} />
            <DetailField
              label={t("form.description")}
              value={group.description}
            />
          </dl>
        </DetailsCard>
        <GroupPermissionsCard permissions={group.permissions} />
      </div>
    </PageWrapper>
  );
}
