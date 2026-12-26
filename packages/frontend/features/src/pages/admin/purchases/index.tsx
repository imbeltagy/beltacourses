import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableCard } from "../../../components/table-card";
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
      <TableCard
        filters={
          <>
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
          </>
        }
      >
        <PurchasesList
          query={{
            ...parseListState(params),
            status: toOneOf(PURCHASE_STATUSES, params.status),
            created_from: days?.from,
            created_to: days?.to,
          }}
        />
      </TableCard>
    </PageWrapper>
  );
}
