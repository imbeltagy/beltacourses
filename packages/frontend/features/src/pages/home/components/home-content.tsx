"use client";

import { useTranslations } from "next-intl";
import { buttonVariants, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListCatalogueCourses } from "../../../api/hooks/catalogue/list-catalogue-courses-hook";
import { CourseCard, WIDE_COURSE_GRID } from "../../../components/course-card";
import { TableEmpty } from "../../../components/table-empty";
import { NARROW_PAGE_WIDTH } from "../../../configs/page-width";
import { NEWEST_COUNT } from "../../../configs/search";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { searchPath } from "../../../utils/search-query";

export function HomeContent() {
  const t = useTranslations("home");
  const tErrors = useTranslations("errors");
  const { data, error } = useListCatalogueCourses({ limit: NEWEST_COUNT });
  const code = errorCode(error);
  const browse = searchPath({ types: ["courses"] });

  return (
    <main className={`mx-auto w-full px-4 py-10 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      <h1 className="text-3xl font-bold md:text-4xl">{t("title")}</h1>
      <p className="text-muted mt-3">{t("intro")}</p>
      <Link href={browse} className={buttonVariants({ className: "mt-4" })}>
        {t("browse")}
      </Link>

      <h2 className="mt-10 mb-4 text-xl font-semibold">{t("newest")}</h2>
      {code ? (
        <ErrorAlert message={localizeError(tErrors, code, "search")} />
      ) : !data ? (
        <Skeleton className="h-64 w-full" />
      ) : data.data.length === 0 ? (
        <TableEmpty message={t("empty")} />
      ) : (
        <>
          <ul className={WIDE_COURSE_GRID}>
            {data.data.map((course) => (
              <li key={course.id}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
          <div className="flex justify-center pt-6">
            <Link
              href={browse}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("seeMore")}
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
