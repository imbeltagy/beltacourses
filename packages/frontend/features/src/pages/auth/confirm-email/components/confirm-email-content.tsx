"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { Spinner } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { IconBox } from "../../../../components/icon-box";
import { useConfirmEmailLink } from "../hooks/use-confirm-email-link";
import { ConfirmEmailFailed } from "./confirm-email-failed";
import { GoHomeLink } from "./go-home-link";

export function ConfirmEmailContent({
  token,
  hasSession,
}: {
  token: string;
  hasSession: boolean;
}) {
  const { state, retry } = useConfirmEmailLink({ token, hasSession });

  return (
    <div className="max-w-full" aria-live="polite">
      <ConfirmEmailCard state={state} retry={retry} />
    </div>
  );
}

function ConfirmEmailCard({
  state,
  retry,
}: ReturnType<typeof useConfirmEmailLink>) {
  const t = useTranslations("emailConfirmation");

  switch (state.status) {
    case "confirming":
      return (
        <AuthCard
          icon={<Spinner aria-hidden="true" />}
          title={t("confirming.title")}
          subtitle={t("confirming.subtitle")}
        />
      );
    case "confirmed":
      return (
        <AuthCard
          icon={
            <IconBox>
              <CircleCheck className="text-success size-6" />
            </IconBox>
          }
          title={t("confirmed.title")}
          subtitle={t("confirmed.subtitle")}
        >
          <GoHomeLink />
        </AuthCard>
      );
    case "invalid":
      return (
        <AuthCard
          icon={
            <IconBox>
              <TriangleAlert className="text-warning size-6" />
            </IconBox>
          }
          title={t("invalidLink.title")}
          subtitle={t("invalidLink.subtitle")}
        >
          <GoHomeLink />
        </AuthCard>
      );
    case "failed":
      return <ConfirmEmailFailed error={state.error} retry={retry} />;
  }
}
