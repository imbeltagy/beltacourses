import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableCard } from "../../../components/table-card";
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
      <TableCard
        filters={
          <TableSearch
            placeholder={t("searchPlaceholder")}
            label={t("searchLabel")}
          />
        }
      >
        <AcademiesList {...parseListState(params)} />
      </TableCard>
    </PageWrapper>
  );
}
