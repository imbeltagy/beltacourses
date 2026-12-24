import { useFormatter, useTranslations } from "next-intl";

/** An amount in cents as US dollars. */
export function useMoneyLabel() {
  const format = useFormatter();

  return (cents: number) =>
    format.number(cents / 100, { style: "currency", currency: "USD" });
}

/** A price in cents as text; `null` is "Not set". */
export function usePriceLabel() {
  const t = useTranslations("courses.table");
  const moneyLabel = useMoneyLabel();

  return (cents: number | null) => {
    if (cents === null) return t("notSet");
    if (cents === 0) return t("free");

    return moneyLabel(cents);
  };
}
