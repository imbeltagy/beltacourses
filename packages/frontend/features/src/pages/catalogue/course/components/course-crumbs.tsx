"use client";

import { useTranslations } from "next-intl";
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
      <ol className="text-brand-muted flex flex-wrap items-center gap-2 text-sm">
        {crumbs.map(({ href, label }) => (
          <li key={href} className="flex items-center gap-2">
            <Link
              href={href}
              className="outline-focus hover:text-brand-foreground rounded-sm outline-offset-2"
            >
              {label}
            </Link>
            <span aria-hidden>/</span>
          </li>
        ))}
        <li aria-current="page" className="wrap-anywhere">
          {title}
        </li>
      </ol>
    </nav>
  );
}
