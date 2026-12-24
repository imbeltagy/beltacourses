import { parseCourseListQuery } from "../../components/course-list/parse-course-list-query";
import type { SearchParams } from "../../utils/list-query";
import { TeachingContent } from "./components/teaching-content";

export default async function TeachingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return <TeachingContent query={parseCourseListQuery(await searchParams)} />;
}
