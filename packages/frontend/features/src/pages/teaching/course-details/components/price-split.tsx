"use client";

import { useTranslations } from "next-intl";
import { useGetPlatformFees } from "../../../../api/hooks/fees/get-platform-fees-hook";
import { useMoneyLabel } from "../../../../hooks/use-price-label";
import { useTeacherShare } from "../../../../hooks/use-teacher-share";
import type { CourseDetails } from "../../../../types/api/courses";
import { splitSale } from "../../../../utils/split-sale";

/** How a sale at this price is divided. */
export function PriceSplit({
  course: { academy, author },
  priceCents,
}: {
  course: CourseDetails;
  priceCents: number | null;
}) {
  const t = useTranslations("courses.split");
  const money = useMoneyLabel();
  const share = useTeacherShare(academy?.id, author);
  const { data: fees } = useGetPlatformFees();

  if (!priceCents || !fees) return null;

  const fee = academy ? fees.academy : fees.teacher;
  const parts = splitSale(priceCents, fee, share ?? 0);
  const rows: [string, number][] = [
    [t("studentPays"), priceCents],
    [t("platformFee", { percent: fee }), -parts.platform],
  ];
  if (!academy) rows.push([t("youReceive"), parts.rest]);
  else if (!author) rows.push([t("academy"), parts.rest]);
  else if (typeof share === "number") {
    rows.push(
      [t("teacher", { percent: share }), parts.teacher],
      [t("academyShare", { percent: 100 - share }), parts.academy],
    );
  } else rows.push([t("teacherAndAcademy"), parts.rest]);

  return (
    <dl className="bg-surface-secondary flex flex-col gap-2 rounded-xl p-4">
      {rows.map(([label, cents]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd className="text-end font-medium">
            <bdi dir="ltr">{money(cents)}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}
