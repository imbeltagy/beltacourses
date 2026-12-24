import { getTranslations } from "next-intl/server";
import { toUuid } from "../../../utils/list-query";
import { TeacherContent } from "./components/teacher-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.publicTeacher");

  return { title: t("title"), description: t("description") };
}

export default async function PublicTeacherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <TeacherContent id={toUuid(id)} />;
}
