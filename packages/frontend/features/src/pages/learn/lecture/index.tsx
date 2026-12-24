import { getTranslations } from "next-intl/server";
import { toUuid } from "../../../utils/list-query";
import { LectureContent } from "./components/lecture-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.lecture");

  return { title: t("title"), description: t("description") };
}

export default async function LecturePage({
  params,
}: {
  params: Promise<{ id: string; lectureId: string }>;
}) {
  const { id, lectureId } = await params;

  return <LectureContent courseId={toUuid(id)} lectureId={toUuid(lectureId)} />;
}
