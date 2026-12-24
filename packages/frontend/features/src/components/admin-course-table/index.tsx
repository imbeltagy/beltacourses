"use client";

import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListCourses } from "../../api/hooks/courses/list-courses-hook";
import { useAuthorLabel } from "../../hooks/use-author-label";
import { usePriceLabel } from "../../hooks/use-price-label";
import type { ListCoursesQuery, ManagedCourse } from "../../types/api/courses";
import { CourseStatusBadge } from "../course-status";
import { CourseCell } from "../course-table/course-cell";
import { PagedTable } from "../data-table/paged-table";
import type { Column } from "../data-table/types";

/** Courses for an admin: read only, each links to its own page. */
export function AdminCourseTable({
  query,
  hiddenColumn,
}: {
  query: ListCoursesQuery;
  /** Left out where every row would say the same. */
  hiddenColumn?: "academy";
}) {
  const t = useTranslations("admin.courses");
  const tTable = useTranslations("courses.table");
  const tList = useTranslations("courses.list");
  const authorLabel = useAuthorLabel();
  const priceLabel = usePriceLabel();
  const list = useListCourses(query);
  const isFiltered = !!(
    query.search ||
    query.status ||
    query.author_id ||
    (query.academy_id && hiddenColumn !== "academy")
  );

  const columns: Column<ManagedCourse>[] = [
    {
      id: "course",
      title: tTable("course"),
      render: (course) => (
        <CourseCell
          thumbnail={course.thumbnail}
          title={course.title}
          subtitle={tTable("lectureCount", {
            count: course.lecture_count,
          })}
        />
      ),
    },
    {
      id: "teacher",
      title: tTable("teacher"),
      className: "text-muted",
      render: authorLabel,
    },
    {
      id: "academy",
      title: t("academy"),
      className: "text-muted",
      render: ({ academy }) =>
        academy ? (academy.name ?? tTable("deletedAcademy")) : "—",
    },
    {
      id: "status",
      title: tTable("status"),
      render: ({ status }) => <CourseStatusBadge status={status} />,
    },
    {
      id: "price",
      title: tTable("price"),
      className: "whitespace-nowrap",
      render: ({ price_cents }) => priceLabel(price_cents),
    },
    {
      id: "actions",
      title: tTable("actions"),
      isTitleHidden: true,
      render: ({ id, title }) => (
        <Link
          href={`/courses/${id}`}
          aria-label={t("viewNamed", { title })}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            isIconOnly: true,
          })}
        >
          <ChevronRight aria-hidden className="rtl:rotate-180" />
        </Link>
      ),
    },
  ];

  return (
    <PagedTable
      label={t("title")}
      columns={columns.filter(({ id }) => id !== hiddenColumn)}
      list={list}
      errorFallback="listCourses"
      emptyState={isFiltered ? tList("noMatch") : t("empty")}
    />
  );
}
