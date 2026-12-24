import { getTranslations } from "next-intl/server";
import { HomeContent } from "./components/home-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.client");

  return { title: t("title"), description: t("description") };
}

export default function HomePage() {
  return <HomeContent />;
}
