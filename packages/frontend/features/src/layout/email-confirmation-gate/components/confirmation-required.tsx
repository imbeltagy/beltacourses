"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Button, Card } from "@repo/frontend/ui";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { AuthCard } from "../../../components/auth-card";
import { IconBox } from "../../../components/icon-box";
import { useSendConfirmationEmail } from "../../../hooks/use-send-confirmation-email";
import type { User } from "../../../types/api/users";
import { AuthLayout } from "../../auth-layout";

export function ConfirmationRequired({ user }: { user: User }) {
  const t = useTranslations("emailConfirmation");
  const tCommon = useTranslations("common");
  const { sendConfirmationEmail, isPending, status } =
    useSendConfirmationEmail();
  const isHome = usePathname() === "/";
  const { email } = user;

  return (
    <AuthLayout>
      <div className="max-w-full" aria-live="polite">
        <AuthCard
          icon={
            <IconBox>
              <Mail className="text-primary size-6" />
            </IconBox>
          }
          title={status === "notSent" ? t("page.title") : t(`${status}.title`)}
          subtitle={
            status === "notSent"
              ? t("page.subtitle", { email })
              : t(`${status}.description`, { email })
          }
        >
          <Card.Footer className="flex-col gap-3 p-0">
            <Button
              className="w-full cursor-pointer"
              isPending={isPending}
              onPress={sendConfirmationEmail}
              size="lg"
              variant="primary"
            >
              {status === "notSent" ? t("submit") : t("sent.sendAgain")}
            </Button>
            {/* A full load, so the session and the confirmation are checked again. */}
            {!isHome && (
              <Button
                className="w-full cursor-pointer"
                onPress={() => window.location.assign("/")}
                size="lg"
                variant="outline"
              >
                {tCommon("goHome")}
              </Button>
            )}
          </Card.Footer>
        </AuthCard>
      </div>
    </AuthLayout>
  );
}
