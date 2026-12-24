"use client";

import { useTranslations } from "next-intl";
import { useMoneyLabel } from "../../hooks/use-price-label";
import type { StaffPurchase } from "../../types/api/admin-purchases";
import { DetailRow } from "../details-drawer/detail-row";

/** How a sale was divided. A free course has nothing to divide. */
export function PurchaseSplit({ purchase }: { purchase: StaffPurchase }) {
  const t = useTranslations("admin.purchases");
  const money = useMoneyLabel();
  const { teacher_share_percent: share, academy_id, author_id } = purchase;

  if (purchase.price_cents === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{t("split")}</h3>
      <dl className="flex flex-col gap-2">
        <DetailRow
          label={t("platform", { percent: purchase.platform_fee_percent })}
        >
          {money(purchase.platform_cents)}
        </DetailRow>
        {author_id && (
          <DetailRow
            label={
              share === null
                ? t("teacher")
                : t("teacherShare", {
                    percent: share,
                    rest: money(purchase.price_cents - purchase.platform_cents),
                  })
            }
          >
            {money(purchase.teacher_cents)}
          </DetailRow>
        )}
        {academy_id && (
          <DetailRow label={t("academy")}>
            {money(purchase.academy_cents)}
          </DetailRow>
        )}
      </dl>
    </section>
  );
}
