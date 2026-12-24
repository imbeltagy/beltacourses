"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { useSendConfirmationEmail } from "../../hooks/use-send-confirmation-email";
import { AuthCard } from "../auth-card";
import { IconBox } from "../icon-box";

export function ConfirmEmailFirst({
  email,
  area,
}: {
  email: string;
  area: "academies" | "teaching" | "learning";
}) {
  const t = useTranslations("emailConfirmation");
  const { sendConfirmationEmail, isPending, status } =
    useSendConfirmationEmail();

  return (
    <div className="flex justify-center py-6" aria-live="polite">
      <AuthCard
        icon={
          <IconBox>
            <Mail className="text-primary size-6" />
          </IconBox>
        }
        title={status === "notSent" ? t(`${area}.title`) : t(`${status}.title`)}
        subtitle={
          status === "notSent"
            ? t(`${area}.description`, { email })
            : t(`${status}.description`, { email })
        }
      >
        <Button
          className="w-full cursor-pointer"
          isPending={isPending}
          onPress={sendConfirmationEmail}
          size="lg"
          variant="primary"
        >
          {status === "notSent" ? t("submit") : t("sent.sendAgain")}
        </Button>
      </AuthCard>
    </div>
  );
}
