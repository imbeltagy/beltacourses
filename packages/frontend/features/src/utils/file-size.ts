import type { useFormatter } from "next-intl";

/** "1.2 MB", in the reader's digits and words. */
export function formatFileSize(
  format: ReturnType<typeof useFormatter>,
  bytes: number,
) {
  const [unit, divisor, maximumFractionDigits] =
    bytes >= 1024 ** 3
      ? (["gigabyte", 1024 ** 3, 2] as const)
      : bytes >= 1024 ** 2
        ? (["megabyte", 1024 ** 2, 1] as const)
        : (["kilobyte", 1024, 0] as const);

  return format.number(bytes / divisor, {
    style: "unit",
    unit,
    maximumFractionDigits,
  });
}
