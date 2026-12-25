"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Skeleton, StatusBadge } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { DetailField } from "../../../components/detail-field";
import { DetailsCard } from "../../../components/details-card";
import { EditButton } from "../../../components/edit-button";
import { PageWrapper } from "../../../components/page-wrapper";
import { UserAvatar } from "../../../components/user-avatar";
import { DATE_FORMAT } from "../../../configs/formats";
import { NARROW_PAGE_WIDTH } from "../../../configs/page-width";
import { canWriteCourses } from "../../../utils/can-write-courses";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { EditProfileDialog } from "./edit-profile-dialog";
import { PurchasedRow } from "./purchased-row";
import { SavedRow } from "./saved-row";
import { TeachingRow } from "./teaching-row";

export function ProfileContent() {
  const t = useTranslations("profile");
  const tErrors = useTranslations("errors");
  const tGenders = useTranslations("genders");
  const tRoles = useTranslations("roles");
  const format = useFormatter();
  const { data: user, error } = useGetCurrentUser();

  if (!user) {
    const code = errorCode(error);

    return (
      <PageWrapper title={t("title")} className={NARROW_PAGE_WIDTH}>
        {code ? (
          <ErrorAlert message={localizeError(tErrors, code, "getUser")} />
        ) : (
          <Skeleton className="h-32 w-full" />
        )}
      </PageWrapper>
    );
  }

  const formatDate = (date: string) =>
    format.dateTime(new Date(date), DATE_FORMAT);

  return (
    <PageWrapper
      className={NARROW_PAGE_WIDTH}
      title={user.name}
      badge={<StatusBadge variant="secondary">{tRoles(user.role)}</StatusBadge>}
      description={t("description", {
        email: user.email,
        joined: formatDate(user.created_at),
      })}
      image={<UserAvatar user={user} className="size-16" />}
      action={
        <EditButton
          label={t("edit")}
          renderDialog={(close) => (
            <EditProfileDialog user={user} onClose={close} />
          )}
        />
      }
    >
      <DetailsCard>
        {user.bio && (
          <p className="mb-4 wrap-anywhere whitespace-pre-line">{user.bio}</p>
        )}
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          <DetailField
            label={t("gender")}
            value={tGenders(user.gender ?? "none")}
          />
          <DetailField
            label={t("dateOfBirth")}
            value={user.date_of_birth && formatDate(user.date_of_birth)}
          />
        </dl>
      </DetailsCard>
      {/* The API lists these two only for a confirmed email. */}
      {user.confirmed && canWriteCourses(user) && <TeachingRow />}
      {user.confirmed && user.role === "student" && <PurchasedRow />}
      {user.role === "student" && <SavedRow />}
    </PageWrapper>
  );
}
