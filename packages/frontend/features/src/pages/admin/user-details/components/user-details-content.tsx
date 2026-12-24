"use client";

import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Alert, Skeleton, StatusBadge } from "@repo/frontend/ui";
import { useListGroups } from "../../../../api/hooks/groups/list-groups-hook";
import { useGetUser } from "../../../../api/hooks/users/get-user-hook";
import { PageWrapper } from "../../../../components/page-wrapper";
import { UserAvatar } from "../../../../components/user-avatar";
import { UserForm } from "../../../../components/user-form";
import { DATE_FORMAT } from "../../../../configs/formats";
import { MODERATOR_ROLES } from "../../../../types/api/users";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { DeleteUserButton } from "./delete-user-button";
import { UserAcademiesCard } from "./user-academies-card";
import { UserGroupCard } from "./user-group-card";

const GROUP_PICKER_LIMIT = 100;

export function UserDetailsContent({ id }: { id: string }) {
  const t = useTranslations("admin.users");
  const tRoles = useTranslations("roles");
  const tErrors = useTranslations("errors");
  const format = useFormatter();

  const { data: user, error: userError } = useGetUser(id);
  const error = errorCode(userError);

  // Only an admin can hold a group, so only an admin needs the group list.
  const { data: groups, error: groupsQueryError } = useListGroups(
    { limit: GROUP_PICKER_LIMIT },
    { enabled: user?.role === "admin" },
  );
  const groupsError = errorCode(groupsQueryError);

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
      action={<DeleteUserButton userId={user.id} />}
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
        {/* Keyed by `updated_at` so a save remounts the form on the new values. */}
        <UserForm key={user.updated_at} user={user} />

        {user.academies && !MODERATOR_ROLES.includes(user.role) && (
          <UserAcademiesCard academies={user.academies} />
        )}

        {user.role === "admin" &&
          (groupsError ? (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  {localizeError(tErrors, groupsError, "listGroups")}
                </Alert.Title>
              </Alert.Content>
            </Alert>
          ) : groups ? (
            <UserGroupCard user={user} groups={groups.data} />
          ) : (
            <Skeleton className="h-32 max-w-2xl" />
          ))}
      </div>
    </PageWrapper>
  );
}
