"use client";

import { useTranslations } from "next-intl";
import { Receipt } from "lucide-react";
import { buttonVariants, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListMyPurchases } from "../../../../api/hooks/purchases/list-my-purchases-hook";
import { PageWrapper } from "../../../../components/page-wrapper";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { TableCard } from "../../../../components/table-card";
import { TableEmpty } from "../../../../components/table-empty";
import { TableFilter } from "../../../../components/table-filter";
import { TablePagination } from "../../../../components/table-pagination";
import { TableSearch } from "../../../../components/table-search";
import { useQueryState } from "../../../../hooks/use-query-state";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import {
  PURCHASE_STATUSES,
  type ListPurchasesQuery,
} from "../../../../types/api/purchases";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { searchPath } from "../../../../utils/search-query";
import { PurchaseDrawer } from "./purchase-drawer";
import { PurchasesTable } from "./purchases-table";

type Props = { query: ListPurchasesQuery; openId: string | undefined };

export function PurchasesContent(props: Props) {
  const t = useTranslations("purchases");

  return (
    <PageWrapper
      align="center"
      title={t("title")}
      description={t("description")}
    >
      <RequireConfirmedEmail area="learning">
        <Purchases {...props} />
      </RequireConfirmedEmail>
    </PageWrapper>
  );
}

function Purchases({ query, openId }: Props) {
  const t = useTranslations("purchases");
  const tErrors = useTranslations("errors");
  const { setQuery } = useQueryState();
  const { data, error, isPlaceholderData, refetch } = useListMyPurchases(query);
  const code = errorCode(error);
  // The API sends dates that sort as text.
  const [firstToExpire] = (data?.data ?? [])
    .filter(({ status }) => status === "pending")
    .map(({ expires_at }) => expires_at)
    .sort();
  useRefetchAt(firstToExpire, refetch);
  const isFiltered = !!(query.search || query.status);

  if (!data && code) {
    return (
      <ErrorAlert message={localizeError(tErrors, code, "listPurchases")} />
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  if (data.meta.total === 0 && !isFiltered) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
        <Receipt aria-hidden className="text-muted size-7" />
        <h2 className="text-lg font-semibold">{t("emptyTitle")}</h2>
        <p className="text-muted text-sm">{t("emptyBody")}</p>
        <Link
          href={searchPath({ types: ["courses"] })}
          className={buttonVariants()}
        >
          {t("browse")}
        </Link>
      </div>
    );
  }

  // The drawer stays on the page and filters it was opened from.
  const open = (purchase: string | undefined) =>
    setQuery({ purchase, page: query.page });

  return (
    <>
      <TableCard
        filters={
          <>
            <TableSearch
              label={t("searchLabel")}
              placeholder={t("searchPlaceholder")}
            />
            <TableFilter
              name="status"
              label={t("filterStatus")}
              allLabel={t("allStatuses")}
              options={PURCHASE_STATUSES.map((status) => ({
                id: status,
                label: t(`status.${status}`),
              }))}
            />
          </>
        }
      >
        <div className={isPlaceholderData ? "opacity-60" : undefined}>
          {data.data.length > 0 ? (
            <PurchasesTable purchases={data.data} onOpen={open} />
          ) : (
            <TableEmpty message={t("noMatch")} />
          )}
        </div>
        <TablePagination
          page={data.meta.page}
          limit={data.meta.limit}
          total={data.meta.total}
        />
      </TableCard>
      {openId && <PurchaseDrawer id={openId} onClose={() => open(undefined)} />}
    </>
  );
}
