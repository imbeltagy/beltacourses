"use client";

import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Link } from "@repo/frontend/i18n/navigation";
import { searchPath } from "../../../../utils/search-query";

export function CourseCrumbs({ title }: { title: string }) {
  const t = useTranslations("catalogue");
  const crumbs = [
    { href: "/", label: t("home") },
    { href: searchPath({ types: ["courses"] }), label: t("courses") },
  ];

  return (
    <nav aria-label={t("breadcrumb")}>
      <ol className="text-muted flex flex-wrap items-center gap-2 text-sm">
        {crumbs.map(({ href, label }) => (
          <li key={href} className="flex items-center gap-2">
            <Link href={href} className="hover:text-foreground">
              {label}
            </Link>
            <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          </li>
        ))}
        <li aria-current="page" className="text-foreground wrap-anywhere">
          {title}
        </li>
      </ol>
    </nav>
  );
}
