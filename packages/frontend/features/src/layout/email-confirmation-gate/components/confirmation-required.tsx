"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Button, Card } from "@repo/frontend/ui";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { AuthCard } from "../../../components/auth-card";
import { AuthPanel } from "../../../components/auth-panel";
import { IconBox } from "../../../components/icon-box";
import { useSendConfirmationEmail } from "../../../hooks/use-send-confirmation-email";
import type { User } from "../../../types/api/users";

export function ConfirmationRequired({ user }: { user: User }) {
  const t = useTranslations("emailConfirmation");
  const tCommon = useTranslations("common");
  const { sendConfirmationEmail, isPending, isSent } =
    useSendConfirmationEmail();
  const isHome = usePathname() === "/";
  const { email } = user;

  return (
    <div className="flex min-h-[100svh] w-full">
      <AuthPanel>
        <div className="max-w-full" aria-live="polite">
          <AuthCard
            icon={
              <IconBox>
                <Mail className="text-primary size-6" />
              </IconBox>
            }
            title={isSent ? t("sent.title") : t("page.title")}
            subtitle={
              isSent
                ? t("sent.description", { email })
                : t("page.subtitle", { email })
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
                {isSent ? t("sent.sendAgain") : t("submit")}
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
      </AuthPanel>
    </div>
  );
}
