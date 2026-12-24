"use client";

import { useTranslations } from "next-intl";
import { AuthCard } from "../../../../components/auth-card";
import { AuthForm } from "../../../../components/auth-form";
import { InvitedAcademy } from "../../../../components/invited-academy";
import type { InvitationLookup } from "../../../../types/api/academies";
import { useRegisterInvitationSubmit } from "../hooks/use-register-invitation-submit";
import { AccountFields } from "./account-fields";

export function InvitationRegisterForm({
  token,
  invitation,
}: {
  token: string;
  invitation: InvitationLookup;
}) {
  const t = useTranslations("auth.register.invitation");
  const submission = useRegisterInvitationSubmit({ token, invitation });

  return (
    <AuthCard
      title={t("title", { academy: invitation.academy.name })}
      subtitle={t("subtitle")}
    >
      <InvitedAcademy invitation={invitation} />
      <AuthForm {...submission} submitLabel={t("submit")}>
        <AccountFields lockedEmailHint={t("emailLocked")} />
      </AuthForm>
    </AuthCard>
  );
}
