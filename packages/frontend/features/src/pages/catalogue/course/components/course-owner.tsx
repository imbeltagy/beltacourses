"use client";

import { useTranslations } from "next-intl";
import { Avatar } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { LearnCourse } from "../../../../types/api/learn-course";
import { initials } from "../../../../utils/initials";

/** The teacher and the academy, each with a link to its public page. */
export function CourseOwner({
  course: { author, academy },
}: {
  course: LearnCourse;
}) {
  const t = useTranslations("catalogue");

  return (
    <ul className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
      {author?.name && (
        <Owner
          role={t("teacher")}
          name={author.name}
          href={`/teachers/${author.id}`}
        />
      )}
      {academy?.name && (
        <Owner
          role={t("academy")}
          name={academy.name}
          href={`/academies/${academy.id}/public`}
        />
      )}
    </ul>
  );
}

function Owner({
  role,
  name,
  href,
}: {
  role: string;
  name: string;
  href: string;
}) {
  const t = useTranslations("catalogue");

  return (
    <li className="flex min-w-0 items-center gap-3">
      <Avatar className="size-11 shrink-0">
        <Avatar.Fallback className="bg-highlight text-highlight-foreground text-sm">
          {initials(name)}
        </Avatar.Fallback>
      </Avatar>
      <div className="min-w-0 text-sm">
        <Link
          href={href}
          aria-label={t("viewProfileNamed", { name })}
          className="outline-focus rounded-sm font-semibold wrap-anywhere outline-offset-2 hover:underline"
        >
          {name}
        </Link>
        <p className="text-brand-muted">{role}</p>
      </div>
    </li>
  );
}
