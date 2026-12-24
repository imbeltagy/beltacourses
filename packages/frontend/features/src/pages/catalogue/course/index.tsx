import { getTranslations } from "next-intl/server";
import { toUuid } from "../../../utils/list-query";
import { CourseContent } from "./components/course-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.publicCourse");

  return { title: t("title"), description: t("description") };
}

export default async function PublicCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CourseContent id={toUuid(id)} />;
}
