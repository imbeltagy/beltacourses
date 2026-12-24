"use client";

import { useFormatter, useTranslations } from "next-intl";
import { DATE_FORMAT } from "../../../configs/formats";
import type { Academy } from "../../../types/api/academies";

export function AcademyDetailsCard({ academy }: { academy: Academy }) {
  const t = useTranslations("academies.details");
  const format = useFormatter();

  const details = [
    { label: t("name"), value: academy.name },
    { label: t("description"), value: academy.description ?? "—" },
    {
      label: t("created"),
      value: format.dateTime(new Date(academy.created_at), DATE_FORMAT),
    },
  ];

  return (
    <dl className="flex max-w-2xl flex-col gap-4 rounded-xl border p-6 text-sm">
      {details.map(({ label, value }) => (
        <div key={label} className="flex flex-col gap-1">
          <dt className="text-muted">{label}</dt>
          <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
