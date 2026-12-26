"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useListAcademyCourses } from "../../../api/hooks/courses/list-academy-courses-hook";
import { useAuthorLabel } from "../../../hooks/use-author-label";
import type { Academy } from "../../../types/api/academies";
import type { ListCoursesQuery } from "../../../types/api/courses";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { CourseFilters } from "../../course-list/course-filters";
import { CoursesTable } from "../../course-table";
import { NewCourseLink } from "../../new-course-link";
import { TableCard } from "../../table-card";
import { TableEmpty } from "../../table-empty";
import { TablePagination } from "../../table-pagination";
import { TeacherFilter } from "./teacher-filter";

export function CoursesTab({
  academy,
  query,
  canFilterByTeacher,
}: {
  academy: Academy;
  query: ListCoursesQuery;
  /** A teacher only gets their own courses, so has nothing to pick. */
  canFilterByTeacher: boolean;
}) {
  const t = useTranslations("courses");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <h2 className="text-lg font-semibold">{t("academy.title")}</h2>
        <NewCourseLink academyId={academy.id} />
      </div>
      <TableCard
        filters={
          <CourseFilters>
            {canFilterByTeacher && <TeacherFilter academyId={academy.id} />}
          </CourseFilters>
        }
      >
        <CourseList academy={academy} query={query} />
      </TableCard>
    </>
  );
}

function CourseList({
  academy,
  query,
}: {
  academy: Academy;
  query: ListCoursesQuery;
}) {
  const t = useTranslations("courses");
  const tErrors = useTranslations("errors");
  const authorLabel = useAuthorLabel();
  const { data, error } = useListAcademyCourses(academy.id, query);
  const code = errorCode(error);

  if (code) {
    return <ErrorAlert message={localizeError(tErrors, code, "listCourses")} />;
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  return (
    <>
      {data.data.length > 0 ? (
        <CoursesTable
          courses={data.data}
          label={t("academy.title")}
          second={{
            title: t("table.teacher"),
            render: authorLabel,
          }}
        />
      ) : (
        <TableEmpty
          message={
            query.search || query.status || query.author_id
              ? t("list.noMatch")
              : t("academy.empty")
          }
        />
      )}
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
