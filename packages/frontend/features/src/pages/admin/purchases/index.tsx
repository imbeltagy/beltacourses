import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableFilter } from "../../../components/table-filter";
import { TableSearch } from "../../../components/table-search";
import { PURCHASE_STATUSES } from "../../../types/api/purchases";
import {
  parseListState,
  toOneOf,
  type SearchParams,
} from "../../../utils/list-query";
import { PurchasesList } from "./components/purchases-list";

export default async function AdminPurchasesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.purchases"),
  ]);

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center">
        <TableSearch
          placeholder={t("searchPlaceholder")}
          label={t("searchLabel")}
        />
        <TableFilter
          name="status"
          label={t("filterByStatus")}
          allLabel={t("allStatuses")}
          options={PURCHASE_STATUSES.map((id) => ({
            id,
            label: t(`status.${id}`),
          }))}
        />
      </div>
      <PurchasesList
        query={{
          ...parseListState(params),
          status: toOneOf(PURCHASE_STATUSES, params.status),
        }}
      />
    </PageWrapper>
  );
}
