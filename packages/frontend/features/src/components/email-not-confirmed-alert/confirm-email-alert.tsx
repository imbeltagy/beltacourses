"use client";

import { useTranslations } from "next-intl";
import { Mail, TriangleAlert } from "lucide-react";
import { Alert, Button, CloseButton } from "@repo/frontend/ui";
import { NARROW_PAGE_WIDTH } from "../../configs/page-width";
import { useSendConfirmationEmail } from "../../hooks/use-send-confirmation-email";
import type { User } from "../../types/api/users";
import { useAlertDismissal } from "./use-alert-dismissal";

/** Reads `sessionStorage` on its first render, so render it in the browser only. */
export function ConfirmEmailAlert({ user }: { user: User }) {
  const t = useTranslations("emailConfirmation");
  const tCommon = useTranslations("common");
  const { isDismissed, dismiss } = useAlertDismissal(user.id);
  const { sendConfirmationEmail, isPending, status } =
    useSendConfirmationEmail();
  const { email } = user;
  const isSent = status === "sent";

  if (isDismissed) return null;

  return (
    <div className={`mx-auto w-full px-4 pt-6 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      <Alert
        role="status"
        status={isSent ? "success" : "warning"}
        className="flex-wrap items-center gap-3 rounded-xl sm:flex-nowrap"
      >
        <Alert.Indicator className="p-0">
          {isSent ? (
            <Mail className="size-5" aria-hidden="true" />
          ) : (
            <TriangleAlert className="size-5" aria-hidden="true" />
          )}
        </Alert.Indicator>
        <Alert.Content className="min-w-0 flex-1 gap-0.5">
          <Alert.Title className="text-foreground leading-5">
            {status === "notSent" ? t("alert.title") : t(`${status}.title`)}
          </Alert.Title>
          <Alert.Description className="wrap-anywhere">
            {status === "notSent"
              ? t("alert.description", { email })
              : t(`${status}.description`, { email })}
          </Alert.Description>
        </Alert.Content>
        {status !== "alreadySent" && (
          <Button
            className="cursor-pointer max-sm:order-last max-sm:w-full"
            isPending={isPending}
            onPress={sendConfirmationEmail}
            size="sm"
            variant={isSent ? "outline" : "primary"}
          >
            {isSent ? t("sent.sendAgain") : t("submit")}
          </Button>
        )}
        <CloseButton aria-label={tCommon("close")} onPress={dismiss} />
      </Alert>
    </div>
  );
}
