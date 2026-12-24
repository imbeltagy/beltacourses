import { toLatinNumber } from "./price";

/** A whole number from 0 to 100, also typed with Arabic digits. */
export const isValidPercent = (value: string) => {
  const latin = toLatinNumber(value);
  return /^\d{1,3}$/.test(latin) && Number(latin) <= 100;
};

export const toPercent = (value: string) => Number(toLatinNumber(value));
