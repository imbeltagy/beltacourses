"use client";

import { useTranslations } from "next-intl";
import { Tabs } from "@repo/frontend/ui";
import { useListRefundRequests } from "../../../../api/hooks/refunds/list-refund-requests-hook";
import { TableCard } from "../../../../components/table-card";
import { useQueryState } from "../../../../hooks/use-query-state";
import { REFUND_STATUSES } from "../../../../types/api/purchases";
import type { RefundTabQuery } from "../types";
import { RefundsList } from "./refunds-list";

export function RefundTabs({ query }: { query: RefundTabQuery }) {
  const t = useTranslations("admin.refunds");
  const { setQuery } = useQueryState();
  // Only for the number on the tab.
  const { data: pending } = useListRefundRequests({
    status: "pending",
    limit: 1,
  });

  return (
    <Tabs
      variant="secondary"
      selectedKey={query.status}
      onSelectionChange={(status) =>
        setQuery({
          status: status === "pending" ? undefined : String(status),
        })
      }
    >
      <Tabs.ListContainer className="w-fit max-w-full">
        <Tabs.List aria-label={t("tabsLabel")} className="w-fit">
          {REFUND_STATUSES.map((status) => (
            <Tabs.Tab key={status} id={status} className="whitespace-nowrap">
              {status === "pending" && pending
                ? t("counted", {
                    label: t("status.pending"),
                    count: pending.meta.total,
                  })
                : t(`status.${status}`)}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      {REFUND_STATUSES.map((status) => (
        <Tabs.Panel key={status} id={status} className="px-0 pt-4">
          <TableCard>
            <RefundsList query={query} />
          </TableCard>
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
