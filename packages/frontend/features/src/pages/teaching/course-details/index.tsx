import { toUuid, type SearchParams } from "../../../utils/list-query";
import { CourseDetailsContent } from "./components/course-details-content";
import { parseCourseQuery } from "./constants";

export default async function CourseDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  return (
    <CourseDetailsContent id={toUuid(id)} query={parseCourseQuery(query)} />
  );
}
