"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { InvitationLookup } from "../../types/api/academies";
import { withQuery } from "../../utils/with-query";
import { AuthCard } from "../auth-card";
import { InvitedAcademy } from "../invited-academy";

/** For an invited email that has an account, while nobody is signed in. */
export function LogInToInvitation({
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
      subtitle={t("logIn.subtitle", { email: invitation.email })}
    >
      <InvitedAcademy invitation={invitation} />
      <Link
        href={withQuery("/login", {
          redirect_to: withQuery("/invitation", { token }),
        })}
        className={buttonVariants({
          variant: "primary",
          size: "lg",
          fullWidth: true,
        })}
      >
        {t("logIn.submit")}
      </Link>
    </AuthCard>
  );
}
