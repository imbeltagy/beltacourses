"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";

/** The teacher and the academy, each with a link to its public page. */
export function CourseOwner({
  course: { author, academy },
}: {
  course: CatalogueCourseDetails;
}) {
  const t = useTranslations("catalogue");

  return (
    <ul className="flex flex-col gap-2">
      {author?.name && (
        <OwnerRow
          role={t("teacher")}
          name={author.name}
          href={`/teachers/${author.id}`}
        />
      )}
      {academy?.name && (
        <OwnerRow
          role={t("academy")}
          name={academy.name}
          href={`/academies/${academy.id}/public`}
        />
      )}
    </ul>
  );
}

function OwnerRow({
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
    <li className="flex items-center justify-between gap-3 rounded-2xl border p-4">
      <div className="min-w-0">
        <p className="text-muted text-xs">{role}</p>
        <p className="font-medium wrap-anywhere">{name}</p>
      </div>
      <Link
        href={href}
        aria-label={t("viewProfileNamed", { name })}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "shrink-0",
        })}
      >
        {t("viewProfile")}
      </Link>
    </li>
  );
}
