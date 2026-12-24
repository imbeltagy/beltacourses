"use client";

import { useTranslations } from "next-intl";

/** How what is left of a sale is divided. The platform fee is taken before that. */
export function ShareSplit({ share }: { share: number }) {
  const t = useTranslations("academies.members");

  return (
    <div className="bg-surface-secondary flex flex-col gap-2 rounded-xl p-4 text-sm">
      <p className="text-muted">{t("splitExample")}</p>
      <div
        aria-hidden
        className="bg-accent/30 h-2 overflow-hidden rounded-full"
      >
        <div className="bg-accent h-full" style={{ width: `${share}%` }} />
      </div>
      <p className="font-medium">
        {t("splitParts", { teacher: share, academy: 100 - share })}
      </p>
    </div>
  );
}
