"use client";

import { useTranslations } from "next-intl";
import type { InvitationLookup } from "../../types/api/academies";
import { IdentityItem } from "../identity-item";

/** The academy an invitation is for, and the role it offers. */
export function InvitedAcademy({
  invitation: { academy, role, profit_share },
}: {
  invitation: InvitationLookup;
}) {
  const t = useTranslations("invitation");
  const tRoles = useTranslations("academies.roles");

  return (
    <div className="flex flex-col gap-2">
      <IdentityItem
        name={academy.name}
        imageUrl={academy.logo?.url}
        detail={t("invitedAs", { role: tRoles(role) })}
      />
      {profit_share !== null && (
        <p className="text-muted text-sm">
          {t("proposedShare", { percent: profit_share })}
        </p>
      )}
    </div>
  );
}
