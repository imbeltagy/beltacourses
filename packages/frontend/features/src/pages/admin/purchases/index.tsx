import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableDateRange } from "../../../components/table-date-range";
import { TableFilter } from "../../../components/table-filter";
import { TableSearch } from "../../../components/table-search";
import { PURCHASE_STATUSES } from "../../../types/api/purchases";
import { toDayRange } from "../../../utils/day-range";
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
  const [params, t, tStatus] = await Promise.all([
    searchParams,
    getTranslations("admin.purchases"),
    getTranslations("purchases.status"),
  ]);
  const days = toDayRange(params.from, params.to);

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:flex-wrap sm:items-center">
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
            label: id === "completed" ? t("paid") : tStatus(id),
          }))}
        />
        <TableDateRange label={t("filterByDate")} />
      </div>
      <PurchasesList
        query={{
          ...parseListState(params),
          status: toOneOf(PURCHASE_STATUSES, params.status),
          created_from: days?.from,
          created_to: days?.to,
        }}
      />
    </PageWrapper>
  );
}
