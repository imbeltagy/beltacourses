"use client";

import { useTranslations } from "next-intl";
import { useGetPlatformFees } from "../../../api/hooks/fees/get-platform-fees-hook";
import { useMoneyLabel } from "../../../hooks/use-price-label";
import { splitSale } from "../../../utils/split-sale";
import { EXAMPLE_SALE_CENTS } from "../constants";

/** How an example sale is divided with this share. */
export function ShareSplit({ share }: { share: number }) {
  const t = useTranslations("academies.members");
  const money = useMoneyLabel();
  const { data: fees } = useGetPlatformFees();

  if (!fees) return null;

  const { platform, teacher, academy } = splitSale(
    EXAMPLE_SALE_CENTS,
    fees.academy,
    share,
  );
  const parts = [
    { id: "platform", cents: platform, color: "bg-foreground" },
    { id: "teacher", cents: teacher, color: "bg-accent" },
    { id: "academy", cents: academy, color: "bg-accent/30" },
  ] as const;

  return (
    <div className="bg-surface-secondary flex flex-col gap-2 rounded-xl p-4 text-sm">
      <p className="text-muted">
        {t("splitExample", { amount: money(EXAMPLE_SALE_CENTS) })}
      </p>
      <div
        aria-hidden
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {parts.map(({ id, cents, color }) => (
          <div
            key={id}
            className={color}
            style={{ width: `${(cents / EXAMPLE_SALE_CENTS) * 100}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {parts.map(({ id, cents, color }) => (
          <li key={id} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-2 rounded-full ${color}`} />
            {t(`splitPart.${id}`, { amount: money(cents) })}
          </li>
        ))}
      </ul>
    </div>
  );
}
