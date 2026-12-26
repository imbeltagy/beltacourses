import { getTranslations } from "next-intl/server";
import { AcademyFilter } from "../../../components/academy-filter";
import { AdminCourseTable } from "../../../components/admin-course-table";
import { CourseFilters } from "../../../components/course-list/course-filters";
import { parseCourseListQuery } from "../../../components/course-list/parse-course-list-query";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableCard } from "../../../components/table-card";
import type { SearchParams } from "../../../utils/list-query";

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.courses"),
  ]);
  const query = parseCourseListQuery(params);

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <TableCard
        filters={
          <CourseFilters>
            <AcademyFilter academyId={query.academy_id} />
          </CourseFilters>
        }
      >
        <AdminCourseTable query={query} />
      </TableCard>
    </PageWrapper>
  );
}
