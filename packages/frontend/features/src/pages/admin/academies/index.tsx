import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableSearch } from "../../../components/table-search";
import { parseListState, type SearchParams } from "../../../utils/list-query";
import { AcademiesList } from "./components/academies-list";

export default async function AcademiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.academies"),
  ]);

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <div className="pb-4">
        <TableSearch
          placeholder={t("searchPlaceholder")}
          label={t("searchLabel")}
        />
      </div>

      <AcademiesList {...parseListState(params)} />
    </PageWrapper>
  );
}
