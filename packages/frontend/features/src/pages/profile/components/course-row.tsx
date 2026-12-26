"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { buttonVariants, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import type { Paginated } from "../../../types/api/common";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";

/** The latest courses of one list, always in a single row, and a link to all of them. */
export function CourseRow<TCourse extends { id: string }>({
  title,
  href,
  list: { data, error },
  renderCard,
  empty,
}: {
  title: string;
  /** The page with the whole list. */
  href: string;
  list: { data: Paginated<TCourse> | undefined; error: Error | null };
  renderCard: (course: TCourse) => React.ReactNode;
  empty: {
    icon: LucideIcon;
    title: string;
    body: string;
    action?: React.ReactNode;
  };
}) {
  const t = useTranslations("profile.courses");
  const tErrors = useTranslations("errors");
  const format = useFormatter();
  const code = errorCode(error);
  const total = data?.meta.total ?? 0;

  return (
    <section className="mt-12">
      <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">
          {title}
          {total > 0 && (
            <span className="text-muted ms-2 text-sm font-normal">
              {format.number(total)}
            </span>
          )}
        </h2>
        {total > 0 && (
          <Link
            href={href}
            aria-label={t("seeMoreNamed", { list: title })}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            {t("seeMore")}
          </Link>
        )}
      </div>
      {!data ? (
        code ? (
          <ErrorAlert message={localizeError(tErrors, code, "listCourses")} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )
      ) : data.data.length > 0 ? (
        // Below `lg` the row scrolls sideways instead of wrapping.
        <ul className="flex gap-6 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {data.data.map((course) => (
            <li key={course.id} className="w-64 shrink-0 lg:w-auto">
              {renderCard(course)}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border px-4 py-10 text-center text-sm">
          <empty.icon aria-hidden className="text-muted size-6" />
          <h3 className="font-semibold">{empty.title}</h3>
          <p className="text-muted">{empty.body}</p>
          {empty.action}
        </div>
      )}
    </section>
  );
}
