import { PAID_PRICE_MIN_CENTS, PRICE_MAX_CENTS } from "../configs/courses";

/** `""` is "not set". */
export const centsToInput = (cents: number | null) =>
  cents === null ? "" : String(cents / 100);

/** Arabic-Indic digits and `٫` become Latin ones. A `,` is a decimal sign only before the last one or two digits. */
export const toLatinNumber = (value: string) =>
  value
    .trim()
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace("٫", ".")
    .replace(/,(?=\d{1,2}$)/, ".");

export const inputToCents = (value: string) =>
  Math.round(Number(toLatinNumber(value)) * 100);

/** Free, or at least $1, with whole cents. */
export function isValidPrice(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(toLatinNumber(value))) return false;

  const cents = inputToCents(value);
  return (
    cents === 0 || (cents >= PAID_PRICE_MIN_CENTS && cents <= PRICE_MAX_CENTS)
  );
}

/** A limit of a price filter: any amount up to the highest price. */
export const isValidPriceBound = (value: string) =>
  /^\d+(\.\d{1,2})?$/.test(toLatinNumber(value)) &&
  inputToCents(value) <= PRICE_MAX_CENTS;
