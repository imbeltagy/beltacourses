"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { ResetLinkSent } from "../../../../components/reset-link-sent";
import { useRequestNewLink } from "../hooks/use-request-new-link";

export function InvalidLink({ email }: { email: string | undefined }) {
  const t = useTranslations("auth.invalidLink");
  const [sent, setSent] = useState(false);
  const { requestNewLink, isPending } = useRequestNewLink({
    email,
    onSent: () => setSent(true),
  });

  if (sent) return <ResetLinkSent />;

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Card.Footer className="p-0">
        <Button
          className="w-full cursor-pointer"
          isPending={isPending}
          onPress={requestNewLink}
          size="lg"
          variant="primary"
        >
          {t("submit")}
        </Button>
      </Card.Footer>
    </AuthCard>
  );
}
