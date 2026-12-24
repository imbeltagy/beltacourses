import { notFound } from "next/navigation";
import { toOneOf, toUuid, type SearchParams } from "../../../utils/list-query";
import { CourseDetailsContent } from "./components/course-details-content";
import { COURSE_TABS } from "./constants";

export default async function AdminCourseDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const courseId = toUuid(id);

  if (!courseId) notFound();

  return (
    <CourseDetailsContent
      id={courseId}
      tab={toOneOf(COURSE_TABS, query.tab) ?? "overview"}
    />
  );
}
