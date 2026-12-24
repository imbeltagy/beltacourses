"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { AuthCard } from "../../../../components/auth-card";
import { InvitedAcademy } from "../../../../components/invited-academy";
import type { InvitationLookup } from "../../../../types/api/academies";
import { withQuery } from "../../../../utils/with-query";

export function RegisterToInvitation({
  token,
  invitation,
}: {
  token: string;
  invitation: InvitationLookup;
}) {
  const t = useTranslations("invitation");

  return (
    <AuthCard
      title={t("title", { academy: invitation.academy.name })}
      subtitle={t("register.subtitle", { email: invitation.email })}
    >
      <InvitedAcademy invitation={invitation} />
      <Link
        href={withQuery("/register", { invitation_token: token })}
        className={buttonVariants({
          variant: "primary",
          size: "lg",
          fullWidth: true,
        })}
      >
        {t("register.submit")}
      </Link>
    </AuthCard>
  );
}
