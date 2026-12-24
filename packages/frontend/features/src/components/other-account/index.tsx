"use client";

import { useTranslations } from "next-intl";
import { Button, Card } from "@repo/frontend/ui";
import { useLogout } from "../../api/hooks/auth/logout-hook";
import { AuthCard } from "../auth-card";
import { GoHomeLink } from "../go-home-link";

/** Shown when an emailed link belongs to an account other than the signed-in one. */
export function OtherAccount({
  subtitle,
  children,
}: {
  subtitle: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("auth.otherAccount");
  // Logout reloads the page, so the same link opens again, signed out.
  const { mutate: signOut, isPending } = useLogout();

  return (
    <AuthCard title={t("title")} subtitle={subtitle}>
      {children}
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
        <GoHomeLink variant="outline" />
      </Card.Footer>
    </AuthCard>
  );
}
