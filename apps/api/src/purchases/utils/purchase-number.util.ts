/** The apps show purchase 7 as `BC-7`. */
const PURCHASE_NUMBER = /^(?:BC-?)?(\d+)$/i;
const MAX_NUMBER = 2 ** 31 - 1;

/** The number a search text stands for, with or without its prefix. */
export function toPurchaseNumber(text: string): number | undefined {
  const number = Number(PURCHASE_NUMBER.exec(text)?.[1]);
  return number <= MAX_NUMBER ? number : undefined;
}
