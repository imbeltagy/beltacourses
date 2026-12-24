import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { REFUND_STATUSES } from "../../../types/api/admin-purchases";
import {
  parseListState,
  toOneOf,
  type SearchParams,
} from "../../../utils/list-query";
import { RefundTabs } from "./components/refund-tabs";

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.refunds"),
  ]);
  const { page, limit } = parseListState(params);

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <RefundTabs
        query={{
          page,
          limit,
          status: toOneOf(REFUND_STATUSES, params.status) ?? "pending",
        }}
      />
    </PageWrapper>
  );
}
