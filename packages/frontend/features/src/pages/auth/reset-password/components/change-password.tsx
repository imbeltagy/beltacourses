"use client";

import { useTranslations } from "next-intl";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { AuthCard } from "../../../../components/auth-card";
import { CheckingSession } from "../../../../components/checking-session";
import { SessionCheckError } from "../../../../components/session-check-error";
import { errorCode } from "../../../../utils/action-error";
import { ChangePasswordForm } from "./change-password-form";

export function ChangePassword() {
  const t = useTranslations("auth.changePassword");
  // A dead session needs no handling here: ApiClient clears the cookies and
  // reloads, and the server then redirects to /login.
  const { error: userError, isPending } = useGetCurrentUser();
  const error = errorCode(userError);

  if (isPending) return <CheckingSession />;

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      {error ? <SessionCheckError error={error} /> : <ChangePasswordForm />}
    </AuthCard>
  );
}
