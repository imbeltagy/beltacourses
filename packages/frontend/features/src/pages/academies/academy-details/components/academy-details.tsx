"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useGetAcademy } from "../../../../api/hooks/academies/get-academy-hook";
import { AcademyTabs } from "../../../../components/academy-tabs";
import { CoursesTab } from "../../../../components/academy-tabs/courses/courses-tab";
import type { AcademyTabsQuery } from "../../../../components/academy-tabs/types";
import { EditAcademyButton } from "../../../../components/edit-academy-button";
import { PageWrapper } from "../../../../components/page-wrapper";
import { RequestFailed } from "../../../../components/request-failed";
import { UserAvatar } from "../../../../components/user-avatar";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { ACADEMY_ACCESS, ACADEMY_NOT_FOUND, FORBIDDEN } from "../constants";
import { AcademyUnavailable } from "./academy-unavailable";
import { LeaveAcademyButton } from "./leave-academy-button";

export function AcademyDetails({
  id,
  query,
}: {
  id: string;
  query: AcademyTabsQuery;
}) {
  const t = useTranslations("academies");
  const tErrors = useTranslations("errors");
  const {
    data: academy,
    error,
    errorUpdateCount,
    isFetching,
    refetch,
  } = useGetAcademy(id);
  const code = errorCode(error);

  if (code === ACADEMY_NOT_FOUND) {
    return <AcademyUnavailable reason="notFound" />;
  }
  if (code === FORBIDDEN || academy?.role === null) {
    return <AcademyUnavailable reason="forbidden" />;
  }
  if (!academy) {
    // A retry clears the error, but not this count.
    return errorUpdateCount === 0 ? (
      <Skeleton className="h-64 w-full" />
    ) : (
      <div className="flex justify-center py-6">
        <RequestFailed
          title={t("failed.title")}
          subtitle={t("failed.subtitle")}
          message={code && localizeError(tErrors, code, "getAcademy")}
          retry={() => void refetch()}
          isRetrying={isFetching}
        />
      </div>
    );
  }

  const access = ACADEMY_ACCESS[academy.role];

  return (
    <PageWrapper
      align="center"
      className="p-0 sm:p-0 md:p-0"
      title={academy.name}
      description={t("yourRole", { role: t(`roles.${academy.role}`) })}
      image={
        <UserAvatar
          user={{ name: academy.name, avatar: academy.logo }}
          className="size-24"
        />
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {academy.role !== "owner" && <LeaveAcademyButton academy={academy} />}
          {access.canEdit && <EditAcademyButton academy={academy} />}
        </div>
      }
    >
      <AcademyTabs
        academy={academy}
        access={access}
        query={query}
        createdAt={academy.created_at}
        renderCourses={(coursesQuery) => (
          <CoursesTab
            academy={academy}
            query={coursesQuery}
            canFilterByTeacher={access.canReadMemberDetails}
          />
        )}
      />
    </PageWrapper>
  );
}
