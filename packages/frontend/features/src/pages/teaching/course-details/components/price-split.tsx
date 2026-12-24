"use client";

import { useTranslations } from "next-intl";
import { useTeacherShare } from "../../../../hooks/use-teacher-share";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CourseDetails } from "../../../../types/api/courses";

/**
 * How a sale is divided. The platform fee is shown to admins only, so it has no
 * number here, and neither do the parts that depend on it.
 */
export function PriceSplit({
  course: { academy, author },
  priceCents,
}: {
  course: CourseDetails;
  priceCents: number | null;
}) {
  const t = useTranslations("courses.split");
  const priceLabel = usePriceLabel();
  const share = useTeacherShare(academy?.id, author);

  if (!priceCents) return null;

  const rows: [string, string][] = [
    [t("studentPays"), priceLabel(priceCents)],
    [t("platformFee"), t("takenFirst")],
  ];
  if (!academy) rows.push([t("youReceive"), t("rest")]);
  else if (!author) rows.push([t("academy"), t("rest")]);
  else if (typeof share === "number") {
    rows.push(
      [t("teacher"), t("ofRest", { percent: share })],
      [t("academy"), t("ofRest", { percent: 100 - share })],
    );
  } else rows.push([t("teacherAndAcademy"), t("shareRest")]);

  return (
    <dl className="bg-surface-secondary flex flex-col gap-2 rounded-xl p-4">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd className="text-end font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
