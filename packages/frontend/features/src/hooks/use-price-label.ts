import { useFormatter, useTranslations } from "next-intl";

/** A price in cents as text; `null` is "Not set". */
export function usePriceLabel() {
  const t = useTranslations("courses.table");
  const format = useFormatter();

  return (cents: number | null) => {
    if (cents === null) return t("notSet");
    if (cents === 0) return t("free");

    return format.number(cents / 100, { style: "currency", currency: "USD" });
  };
}
