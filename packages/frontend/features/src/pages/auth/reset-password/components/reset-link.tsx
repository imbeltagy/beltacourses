"use client";

import { useTranslations } from "next-intl";
import { AuthCard } from "../../../../components/auth-card";
import { CheckingSession } from "../../../../components/checking-session";
import { OtherAccount } from "../../../../components/other-account";
import { SessionCheckError } from "../../../../components/session-check-error";
import { useResetLink } from "../hooks/use-reset-link";
import { InvalidLink } from "./invalid-link";
import { LogoutOtherSessionsField } from "./logout-other-sessions-field";
import { ResetPasswordForm } from "./reset-password-form";

export function ResetLink({
  token,
  hasSession,
  isFirstPassword,
}: {
  token: string;
  hasSession: boolean;
  isFirstPassword: boolean;
}) {
  const t = useTranslations(
    isFirstPassword ? "auth.setPassword" : "auth.resetPassword",
  );
  const tOtherAccount = useTranslations("auth.otherAccount");
  const { state, onRejected } = useResetLink({ token, hasSession });

  switch (state.status) {
    case "invalid":
      return <InvalidLink email={state.email} />;
    case "checking":
      return <CheckingSession />;
    case "otherAccount":
      return (
        <OtherAccount
          subtitle={tOtherAccount("subtitle", {
            currentEmail: state.currentEmail,
            linkEmail: state.linkEmail,
          })}
        />
      );
    case "sessionCheckFailed":
      return (
        <AuthCard title={t("title")} subtitle={t("subtitle")}>
          <SessionCheckError error={state.error} />
        </AuthCard>
      );
    case "ready":
      return (
        <AuthCard title={t("title")} subtitle={t("subtitle")}>
          <ResetPasswordForm
            token={token}
            submitLabel={t("submit")}
            onRejected={onRejected}
          >
            {!isFirstPassword && <LogoutOtherSessionsField />}
          </ResetPasswordForm>
        </AuthCard>
      );
  }
}
