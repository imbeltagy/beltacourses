import { getTranslations } from "next-intl/server";
import type { SearchParams } from "../../utils/list-query";
import { parseSearchState } from "../../utils/search-query";
import { SearchContent } from "./components/search-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.search");

  return { title: t("title"), description: t("description") };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const state = parseSearchState(await searchParams);
  const today = new Date().toISOString().slice(0, 10);

  return <SearchContent state={state} today={today} />;
}
