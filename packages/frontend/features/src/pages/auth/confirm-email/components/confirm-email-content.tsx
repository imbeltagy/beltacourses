"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { Spinner } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { GoHomeLink } from "../../../../components/go-home-link";
import { IconBox } from "../../../../components/icon-box";
import { RequestFailed } from "../../../../components/request-failed";
import { localizeError } from "../../../../utils/localize-error";
import { useConfirmEmailLink } from "../hooks/use-confirm-email-link";

export function ConfirmEmailContent({ token }: { token: string }) {
  const { state, retry } = useConfirmEmailLink(token);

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
  const tErrors = useTranslations("errors");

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
      return (
        <RequestFailed
          title={t("failed.title")}
          subtitle={t("failed.subtitle")}
          message={localizeError(tErrors, state.error, "confirmEmail")}
          retry={retry}
        >
          <GoHomeLink variant="outline" />
        </RequestFailed>
      );
  }
}
