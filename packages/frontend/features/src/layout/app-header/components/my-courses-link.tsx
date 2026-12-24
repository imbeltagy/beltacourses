"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { HeaderNavLink } from "./header-nav-link";

export function MyCoursesLink() {
  const t = useTranslations("nav");
  const isActive = usePathname().startsWith("/my-courses");

  return (
    <HeaderNavLink href="/my-courses" isActive={isActive}>
      {t("myCourses")}
    </HeaderNavLink>
  );
}
