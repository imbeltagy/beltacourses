"use client";

import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useGetAcademy } from "../../../../api/hooks/academies/get-academy-hook";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { AdminCourseTable } from "../../../../components/admin-course-table";
import { AcademyTabs } from "../../../../components/academy-tabs";
import { TeacherFilter } from "../../../../components/academy-tabs/courses/teacher-filter";
import type { AcademyTabsQuery } from "../../../../components/academy-tabs/types";
import { CourseFilters } from "../../../../components/course-list/course-filters";
import { EditAcademyButton } from "../../../../components/edit-academy-button";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { PageWrapper } from "../../../../components/page-wrapper";
import { TableCard } from "../../../../components/table-card";
import { UserAvatar } from "../../../../components/user-avatar";
import { DATE_FORMAT } from "../../../../configs/formats";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { toAcademyAccess } from "../to-academy-access";

export function AcademyDetailsContent({
  id,
  query,
}: {
  id: string;
  query: AcademyTabsQuery;
}) {
  const t = useTranslations("admin.academies");
  const tErrors = useTranslations("errors");
  const format = useFormatter();
  const { data: academy, error: academyError } = useGetAcademy(id);
  const { data: admin, error: adminError } = useGetCurrentUser();
  const code = errorCode(academyError ?? adminError);

  if (code === "ACADEMY_NOT_FOUND") notFound();

  if (!academy || !admin) {
    return (
      <PageWrapper title={t("title")}>
        {code ? (
          <ErrorAlert message={localizeError(tErrors, code, "getAcademy")} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </PageWrapper>
    );
  }

  const access = toAcademyAccess(admin);

  return (
    <PageWrapper
      title={academy.name}
      description={t("details.description", {
        created: format.dateTime(new Date(academy.created_at), DATE_FORMAT),
      })}
      image={
        <UserAvatar
          user={{ name: academy.name, avatar: academy.logo }}
          className="size-16"
        />
      }
      action={access.canEdit && <EditAcademyButton academy={academy} />}
    >
      <AcademyTabs
        academy={academy}
        access={access}
        query={query}
        renderCourses={(coursesQuery) => (
          <TableCard
            filters={
              <CourseFilters>
                {access.canReadMembers && <TeacherFilter academyId={id} />}
              </CourseFilters>
            }
          >
            {" "}
            <AdminCourseTable
              query={{ ...coursesQuery, academy_id: id }}
              hiddenColumn="academy"
            />
          </TableCard>
        )}
      />
    </PageWrapper>
  );
}
