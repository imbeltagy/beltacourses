"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { useSendConfirmationEmail } from "../../hooks/use-send-confirmation-email";
import { AuthCard } from "../auth-card";
import { IconBox } from "../icon-box";

export function ConfirmEmailFirst({ email }: { email: string }) {
  const t = useTranslations("emailConfirmation");
  const { sendConfirmationEmail, isPending, isSent } =
    useSendConfirmationEmail();

  return (
    <div className="flex justify-center py-6" aria-live="polite">
      <AuthCard
        icon={
          <IconBox>
            <Mail className="text-primary size-6" />
          </IconBox>
        }
        title={isSent ? t("sent.title") : t("academies.title")}
        subtitle={
          isSent
            ? t("sent.description", { email })
            : t("academies.description", { email })
        }
      >
        <Button
          className="w-full cursor-pointer"
          isPending={isPending}
          onPress={sendConfirmationEmail}
          size="lg"
          variant="primary"
        >
          {isSent ? t("sent.sendAgain") : t("submit")}
        </Button>
      </AuthCard>
    </div>
  );
}
