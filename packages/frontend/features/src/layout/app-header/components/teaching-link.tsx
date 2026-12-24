"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { canWriteCourses } from "../../../utils/can-write-courses";
import { HeaderNavLink } from "./header-nav-link";

export function TeachingLink() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { data: user } = useGetCurrentUser();

  if (!user || !canWriteCourses(user)) return null;

  const isActive = pathname.startsWith("/teaching");

  return (
    <HeaderNavLink href="/teaching" isActive={isActive}>
      {t("teaching")}
    </HeaderNavLink>
  );
}
