"use client";

import { useTranslations } from "next-intl";
import { cn } from "@repo/frontend/utils";
import { Link } from "@repo/frontend/i18n/navigation";
import { Tooltip } from "@repo/frontend/ui";
import type { NavItem as NavItemType } from "../nav-config";

const linkClassName = (active: boolean) =>
  cn(
    "rounded-control focus-visible:ring-focus ring-offset-brand transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    active
      ? "bg-highlight text-highlight-foreground"
      : "hover:bg-brand-foreground/10",
  );

/**
 * A real `<Link>`, unlike the original's `role="button"` div driven by
 * `router.push` — that lost prefetch, middle-click, open-in-new-tab and the
 * correct screen-reader role.
 */
export function FullNavItem({
  item,
  active,
  onNavigate,
}: {
  item: NavItemType;
  active: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav.items");
  const Icon = item.icon;

  return (
    <li className="px-3">
      <Link
        href={item.path}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 text-sm font-medium",
          linkClassName(active),
        )}
      >
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span className="truncate">{t(item.id)}</span>
      </Link>
    </li>
  );
}

/**
 * Icon-only. The tooltip is not the accessible name — `aria-label` is, because
 * a tooltip does not name its trigger for assistive tech.
 */
export function MiniNavItem({
  item,
  active,
}: {
  item: NavItemType;
  active: boolean;
}) {
  const t = useTranslations("nav.items");
  const Icon = item.icon;

  return (
    <li className="px-2">
      <Tooltip delay={200}>
        <Tooltip.Trigger
          className="block"
          render={(props) => (
            <Link
              {...(props as object)}
              href={item.path}
              aria-label={t(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center justify-center",
                linkClassName(active),
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        />
        {/* Logical placement: the rail's outer edge flips with the page. */}
        <Tooltip.Content placement="end">{t(item.id)}</Tooltip.Content>
      </Tooltip>
    </li>
  );
}
