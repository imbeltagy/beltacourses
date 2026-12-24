import { getTranslations } from "next-intl/server";
import { toUuid } from "../../../utils/list-query";
import { AcademyContent } from "./components/academy-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.publicAcademy");

  return { title: t("title"), description: t("description") };
}

export default async function PublicAcademyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <AcademyContent id={toUuid(id)} />;
}
