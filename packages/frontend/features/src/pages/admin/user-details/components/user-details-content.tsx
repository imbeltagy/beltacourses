"use client";

import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Alert, Skeleton, StatusBadge } from "@repo/frontend/ui";
import { useGetUser } from "../../../../api/hooks/users/get-user-hook";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { EditButton } from "../../../../components/edit-button";
import { PageWrapper } from "../../../../components/page-wrapper";
import { UserAvatar } from "../../../../components/user-avatar";
import { DATE_FORMAT } from "../../../../configs/formats";
import { MODERATOR_ROLES } from "../../../../types/api/users";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { DeleteUserButton } from "./delete-user-button";
import { EditUserDialog } from "./edit-user-dialog";
import { UserAcademiesCard } from "./user-academies-card";
import { UserDetailsCard } from "./user-details-card";

export function UserDetailsContent({ id }: { id: string }) {
  const t = useTranslations("admin.users");
  const tRoles = useTranslations("roles");
  const tErrors = useTranslations("errors");
  const format = useFormatter();

  const { data: user, error: userError } = useGetUser(id);
  const error = errorCode(userError);

  if (error) {
    // During render, not in an effect: `notFound()` works by throwing.
    if (error === "USER_NOT_FOUND") notFound();

    return (
      <PageWrapper title={t("title")}>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {localizeError(tErrors, error, "getUser")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      </PageWrapper>
    );
  }

  if (!user) {
    return (
      <PageWrapper title={t("title")}>
        <Skeleton className="h-64 w-full" />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={user.name}
      description={t("details.description", {
        created: format.dateTime(new Date(user.created_at), DATE_FORMAT),
      })}
      action={
        <div className="flex flex-wrap gap-2">
          <DeleteUserButton userId={user.id} />
          <EditButton
            label={t("edit")}
            renderDialog={(close) => (
              <EditUserDialog user={user} onClose={close} />
            )}
          />
        </div>
      }
    >
      <div className="mb-6 flex items-center gap-4">
        <UserAvatar user={user} className="size-16" />
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="secondary">{tRoles(user.role)}</StatusBadge>
          <StatusBadge variant={user.confirmed ? "default" : "outline"}>
            {user.confirmed ? t("confirmed") : t("pending")}
          </StatusBadge>
        </div>
      </div>

      <div className="flex flex-col gap-8">
        <UserDetailsCard user={user} />

        {user.academies && !MODERATOR_ROLES.includes(user.role) && (
          <UserAcademiesCard academies={user.academies} />
        )}

        {user.role === "admin" && (
          <DetailsCard className="max-w-2xl">
            <dl>
              <DetailField
                label={t("group.title")}
                value={user.group?.name ?? t("group.none")}
              />
            </dl>
          </DetailsCard>
        )}
      </div>
    </PageWrapper>
  );
}
