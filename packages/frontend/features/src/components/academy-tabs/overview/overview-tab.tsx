"use client";

import { useFormatter, useTranslations } from "next-intl";
import { DATE_FORMAT } from "../../../configs/formats";
import type { Academy } from "../../../types/api/academies";
import { DetailsCard } from "../../details-card";

export function OverviewTab({ academy }: { academy: Academy }) {
  const t = useTranslations("academies.overview");
  const format = useFormatter();

  return (
    <DetailsCard title={t("about")}>
      {academy.description && (
        <p className="mb-3 wrap-anywhere whitespace-pre-line">
          {academy.description}
        </p>
      )}
      <p className="text-muted text-xs">
        {t("created", {
          created: format.dateTime(new Date(academy.created_at), DATE_FORMAT),
        })}
      </p>
    </DetailsCard>
  );
}
