import { useFormatter, useTranslations } from "next-intl";

const LEFT_TO_RIGHT_MARK = "\u200e";

/** An amount in cents as US dollars. The mark keeps "US$" from turning into "$US" in Arabic text. */
export function useMoneyLabel() {
  const format = useFormatter();

  return (cents: number) =>
    format
      .number(cents / 100, { style: "currency", currency: "USD" })
      .replace("US$", (symbol) => symbol + LEFT_TO_RIGHT_MARK);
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
