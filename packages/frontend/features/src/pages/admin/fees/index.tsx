import { getTranslations } from "next-intl/server";
import { FeesContent } from "./components/fees-content";

export default async function FeesPage() {
  const t = await getTranslations("admin.fees");

  return <FeesContent title={t("title")} description={t("description")} />;
}
