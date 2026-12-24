"use client";

import { useTranslations } from "next-intl";
import { cn } from "@repo/frontend/utils";
import { Link, usePathname } from "@repo/frontend/i18n/navigation";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { canWriteCourses } from "../../../utils/can-write-courses";

export function TeachingLink() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { data: user } = useGetCurrentUser();

  if (!user || !canWriteCourses(user)) return null;

  const isActive = pathname.startsWith("/teaching");

  return (
    <nav aria-label={t("main")}>
      <Link
        href="/teaching"
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "text-sm font-medium",
          isActive ? "text-accent font-semibold" : "hover:text-accent",
        )}
      >
        {t("teaching")}
      </Link>
    </nav>
  );
}
