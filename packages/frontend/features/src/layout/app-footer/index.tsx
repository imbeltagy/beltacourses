"use client";

import { useTranslations } from "next-intl";
import { Logo } from "@repo/frontend/components/logo";
import { Link } from "@repo/frontend/i18n/navigation";
import { useIsSignedIn } from "../../components/session";
import { useGuestPaths } from "../../hooks/use-guest-paths";
import { SEARCH_TYPES, searchPath } from "../../utils/search-query";

export function AppFooter() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tSearch = useTranslations("search");
  const isSignedIn = useIsSignedIn();
  const { login, register } = useGuestPaths();
  const links = [
    ...SEARCH_TYPES.map((type) => ({
      href: searchPath({ types: [type] }),
      label: tSearch(type),
    })),
    ...(isSignedIn
      ? []
      : [
          { href: login, label: tNav("logIn") },
          { href: register, label: tNav("signUp") },
        ]),
  ];

  return (
    <footer className="bg-brand text-brand-foreground mt-auto px-4 py-12 [--focus:var(--highlight)]">
      <div className="flex flex-col items-center gap-5 text-center text-sm">
        <Logo tone="brand" />
        <p className="text-brand-muted">{t("tagline")}</p>
        <nav aria-label={t("navigation")}>
          <ul className="flex flex-wrap justify-center gap-x-7 gap-y-3">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="outline-focus rounded-sm font-medium outline-offset-4 hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
