import type { useFormatter } from "next-intl";

/** "1.2 MB", in the reader's digits and words. */
export function formatFileSize(
  format: ReturnType<typeof useFormatter>,
  bytes: number,
) {
  const unit = bytes >= 1024 * 1024 ? "megabyte" : "kilobyte";
  const size = bytes / (unit === "megabyte" ? 1024 * 1024 : 1024);

  return format.number(size, {
    style: "unit",
    unit,
    maximumFractionDigits: unit === "megabyte" ? 1 : 0,
  });
}
