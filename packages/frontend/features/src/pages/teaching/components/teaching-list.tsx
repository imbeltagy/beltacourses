"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useListMyCourses } from "../../../api/hooks/courses/list-my-courses-hook";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { CourseFilters } from "../../../components/course-list/course-filters";
import { CoursesTable } from "../../../components/course-table";
import { NewCourseLink } from "../../../components/new-course-link";
import { TableEmpty } from "../../../components/table-empty";
import { TableFilter } from "../../../components/table-filter";
import { TablePagination } from "../../../components/table-pagination";
import type { Course, ListCoursesQuery } from "../../../types/api/courses";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";

export function TeachingList({ query }: { query: ListCoursesQuery }) {
  const t = useTranslations("courses");
  const tErrors = useTranslations("errors");
  const { data: user } = useGetCurrentUser();
  const { data, error } = useListMyCourses(query);
  const code = errorCode(error);
  const academies = user?.academies ?? [];
  const isFiltered = !!(query.search || query.status || query.academy_id);

  if (code) {
    return <ErrorAlert message={localizeError(tErrors, code, "listCourses")} />;
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  if (data.meta.total === 0 && !isFiltered) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
        <BookOpen aria-hidden className="text-muted size-7" />
        <h2 className="text-lg font-semibold">{t("teaching.emptyTitle")}</h2>
        <p className="text-muted text-sm">{t("teaching.emptyBody")}</p>
        <NewCourseLink />
      </div>
    );
  }

  const isTeacherIn = ({ academy }: Course) =>
    academies.some(({ id, role }) => id === academy?.id && role === "teacher");

  return (
    <>
      <CourseFilters>
        {academies.length > 0 && (
          <TableFilter
            name="academy_id"
            label={t("list.filterByOwner")}
            allLabel={t("list.allOwners")}
            options={academies.map(({ id, name }) => ({ id, label: name }))}
          />
        )}
      </CourseFilters>

      {data.data.length > 0 ? (
        <CoursesTable
          courses={data.data}
          label={t("teaching.title")}
          second={{
            title: t("table.owner"),
            render: (course) =>
              course.academy
                ? (course.academy.name ?? t("table.deletedAcademy"))
                : t("table.ownCourse"),
          }}
          isPriceHidden={isTeacherIn}
        />
      ) : (
        <TableEmpty message={t("list.noMatch")} />
      )}
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
