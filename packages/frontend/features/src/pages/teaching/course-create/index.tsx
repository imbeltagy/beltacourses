import { toUuid, type SearchParams } from "../../../utils/list-query";
import { CreateCourseContent } from "./components/create-course-content";

export default async function CourseCreatePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { academy_id } = await searchParams;

  return <CreateCourseContent academyId={toUuid(academy_id)} />;
}
