"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { searchPath } from "../../../utils/search-query";
import { HeaderNavLink } from "./header-nav-link";

export function CoursesLink() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const types = useSearchParams().get("types");
  const isActive =
    pathname.startsWith("/courses") ||
    (pathname === "/search" && types === "courses");

  return (
    <HeaderNavLink
      href={searchPath({ types: ["courses"] })}
      isActive={isActive}
    >
      {t("courses")}
    </HeaderNavLink>
  );
}
