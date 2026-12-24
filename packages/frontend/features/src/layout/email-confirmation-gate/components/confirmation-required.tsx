"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Button, buttonVariants, Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useLogout } from "../../../api/hooks/auth/logout-hook";
import { AuthCard } from "../../../components/auth-card";
import { AuthPanel } from "../../../components/auth-panel";
import { IconBox } from "../../../components/icon-box";
import { useSendConfirmationEmail } from "../../../hooks/use-send-confirmation-email";
import type { User } from "../../../types/api/users";

export function ConfirmationRequired({ user }: { user: User }) {
  const t = useTranslations("emailConfirmation");
  const tNav = useTranslations("nav");
  const { sendConfirmationEmail, isPending, isSent } =
    useSendConfirmationEmail();
  const { mutate: signOut, isPending: isSigningOut } = useLogout();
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
              <Link
                href="/reset-password"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  fullWidth: true,
                })}
              >
                {tNav("changePassword")}
              </Link>
              <Button
                className="w-full cursor-pointer"
                isPending={isSigningOut}
                onPress={() => signOut()}
                size="lg"
                variant="ghost"
              >
                {tNav("logOut")}
              </Button>
            </Card.Footer>
          </AuthCard>
        </div>
      </AuthPanel>
    </div>
  );
}
