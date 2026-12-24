"use client";

import { useTranslations } from "next-intl";
import type { InvitationLookup } from "../../types/api/academies";
import { IdentityItem } from "../identity-item";

/** The academy an invitation is for, and the role it offers. */
export function InvitedAcademy({
  invitation: { academy, role },
}: {
  invitation: InvitationLookup;
}) {
  const t = useTranslations("invitation");
  const tRoles = useTranslations("academies.roles");

  return (
    <IdentityItem
      name={academy.name}
      imageUrl={academy.logo?.url}
      detail={t("invitedAs", { role: tRoles(role) })}
    />
  );
}
