"use client";

import { useFormatter, useTranslations } from "next-intl";
import { DATE_FORMAT } from "../../../configs/formats";
import { DetailsCard } from "../../details-card";

export function OverviewTab({
  description,
  createdAt,
}: {
  description: string | null;
  createdAt?: string;
}) {
  const t = useTranslations("academies.overview");
  const format = useFormatter();

  return (
    <DetailsCard title={t("about")}>
      <p className="wrap-anywhere whitespace-pre-line">
        <bdi>{description || "—"}</bdi>
      </p>
      {createdAt && (
        <p className="text-muted mt-3 text-xs">
          {t("created", {
            created: format.dateTime(new Date(createdAt), DATE_FORMAT),
          })}
        </p>
      )}
    </DetailsCard>
  );
}
