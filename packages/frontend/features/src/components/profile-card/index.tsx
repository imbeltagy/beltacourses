"use client";

import { useTranslations } from "next-intl";
import { Avatar } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { initials } from "../../utils/initials";

export const PROFILE_GRID = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

/** A teacher or an academy in a list. */
export function ProfileCard({
  href,
  name,
  imageUrl,
  coursesCount,
}: {
  href: string;
  name: string;
  imageUrl: string | undefined;
  coursesCount?: number;
}) {
  const t = useTranslations("catalogue");

  return (
    <Link
      href={href}
      className="hover:bg-default flex items-center gap-3 rounded-2xl border p-4"
    >
      <Avatar className="size-10 shrink-0">
        {imageUrl && <Avatar.Image src={imageUrl} alt="" />}
        <Avatar.Fallback className="text-xs">{initials(name)}</Avatar.Fallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block text-sm font-semibold wrap-anywhere">
          {name}
        </span>
        {coursesCount !== undefined && (
          <span className="text-muted block text-xs">
            {t("coursesCount", { count: coursesCount })}
          </span>
        )}
      </span>
    </Link>
  );
}
