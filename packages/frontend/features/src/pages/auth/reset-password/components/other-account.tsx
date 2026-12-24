"use client";

import { useTranslations } from "next-intl";
import { Button, buttonVariants, Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useLogout } from "../../../../api/hooks/auth/logout-hook";
import { AuthCard } from "../../../../components/auth-card";

export function OtherAccount({
  currentEmail,
  linkEmail,
}: {
  currentEmail: string;
  linkEmail: string;
}) {
  const t = useTranslations("auth.otherAccount");
  const tCommon = useTranslations("common");
  // Logout reloads the page, so the same link opens again, signed out.
  const { mutate: signOut, isPending } = useLogout();

  return (
    <AuthCard
      title={t("title")}
      subtitle={t("subtitle", { currentEmail, linkEmail })}
    >
      <Card.Footer className="flex-col gap-3 p-0">
        <Button
          className="w-full cursor-pointer"
          isPending={isPending}
          onPress={() => signOut()}
          size="lg"
          variant="primary"
        >
          {t("logOut")}
        </Button>
        <Link
          href="/"
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            fullWidth: true,
          })}
        >
          {tCommon("goHome")}
        </Link>
      </Card.Footer>
    </AuthCard>
  );
}
