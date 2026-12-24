"use client";

import { useTranslations } from "next-intl";
import { AuthForm } from "../../../../components/auth-form";
import type { RegisterableRole } from "../../../../types/api/auth";
import { useBackToRoleChoice } from "../hooks/use-back-to-role-choice";
import { useRegisterSubmit } from "../hooks/use-register-submit";
import { AccountFields } from "./account-fields";
import { RegisterCard } from "./register-card";

export function RegisterForm({
  role,
  redirectTo,
}: {
  role: RegisterableRole;
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.register");
  const submission = useRegisterSubmit({ role, redirectTo });
  const backToRoleChoice = useBackToRoleChoice(redirectTo);

  return (
    <RegisterCard
      title={t("title")}
      subtitle={t("subtitle")}
      redirectTo={redirectTo}
      onBack={backToRoleChoice}
    >
      <AuthForm {...submission} submitLabel={t("submit")}>
        <AccountFields />
      </AuthForm>
    </RegisterCard>
  );
}
