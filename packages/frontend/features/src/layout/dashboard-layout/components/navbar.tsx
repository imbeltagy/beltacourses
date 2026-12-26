"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Logo, LogoMark } from "@repo/frontend/components/logo";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { cn } from "@repo/frontend/utils";
import { useCan } from "../../../hooks/use-can";
import { isActive } from "../is-active";
import { navigation, type NavItem } from "../nav-config";
import type { NavbarType } from "../constants";
import { FullNavItem, MiniNavItem } from "./nav-item";

/**
 * The rail. `grid-rows-[auto_1fr]` pins the logo and lets only the list
 * scroll — the one structural requirement carried over from the original's
 * hand-rolled scroll pane, which is otherwise not worth reproducing.
 */
export function Navbar({
  variant,
  className,
  onNavigate,
}: {
  variant: NavbarType;
  className?: string;
  /** Used by the mobile drawer to close itself on navigation. */
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const mini = variant === "mini";
  const can = useCan();

  const isShown = ({ permission }: NavItem) => !permission || can(permission);

  return (
    <nav
      aria-label={t("main")}
      className={cn(
        "bg-brand text-brand-foreground grid h-full grid-rows-[auto_1fr] overflow-hidden [--focus:var(--highlight)]",
        className,
      )}
    >
      <div className={cn("shrink-0", mini ? "px-2 py-5" : "px-6 py-5")}>
        {mini ? (
          <LogoMark tone="brand" className="flex justify-center" />
        ) : (
          <Logo tone="brand" />
        )}
      </div>

      <div className="overflow-y-auto pb-4 [scrollbar-color:var(--brand-muted)_transparent] [scrollbar-width:thin]">
        {navigation
          // A heading without an item would be left over.
          .filter((section) => section.items.some(isShown))
          .map((section, index) => (
            <div key={section.heading ?? `section-${index}`}>
              {section.heading &&
                (mini ? (
                  <div
                    className="text-brand-muted py-2 text-center text-xs"
                    aria-hidden="true"
                  >
                    •
                  </div>
                ) : (
                  <div className="text-brand-muted px-6 pt-5 pb-2 text-xs font-medium">
                    {t(`headings.${section.heading}`)}
                  </div>
                ))}

              <ul className="flex flex-col gap-1">
                {section.items.filter(isShown).map((item) => {
                  const active = isActive(
                    item.path,
                    pathname,
                    search ? `?${search}` : "",
                    item.matchNested,
                  );

                  return mini ? (
                    <MiniNavItem key={item.path} item={item} active={active} />
                  ) : (
                    <FullNavItem
                      key={item.path}
                      item={item}
                      active={active}
                      onNavigate={onNavigate}
                    />
                  );
                })}
              </ul>
            </div>
          ))}
      </div>
    </nav>
  );
}
