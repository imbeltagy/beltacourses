import { getTranslations } from "next-intl/server";
import type { SearchParams } from "../../../utils/list-query";
import { MyCoursesContent } from "./components/my-courses-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.myCourses");

  return { title: t("title"), description: t("description") };
}

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { tab } = await searchParams;

  return <MyCoursesContent tab={tab === "saved" ? "saved" : "purchased"} />;
}
