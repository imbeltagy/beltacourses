"use client";

import { useTranslations } from "next-intl";
import { PageWrapper } from "../../../../components/page-wrapper";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";

export function WelcomeWrapper({
  description,
  children,
}: {
  description: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("admin.home");
  const { data: user } = useGetCurrentUser();

  return (
    <PageWrapper
      title={
        user
          ? t("welcomeNamed", { name: user.name.split(" ")[0] ?? user.name })
          : t("welcome")
      }
      description={description}
    >
      {children}
    </PageWrapper>
  );
}
