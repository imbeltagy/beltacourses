"use client";

import { useTranslations } from "next-intl";
import { buttonVariants, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListCatalogueCourses } from "../../../api/hooks/catalogue/list-catalogue-courses-hook";
import { CourseCard } from "../../../components/course-card";
import { TableEmpty } from "../../../components/table-empty";
import { NARROW_PAGE_WIDTH } from "../../../configs/page-width";
import { NEWEST_COUNT } from "../../../configs/search";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { searchPath } from "../../../utils/search-query";
import { CARD_GRID } from "../../../configs/card-grid";

export function NewestCourses() {
  const t = useTranslations("home");
  const tErrors = useTranslations("errors");
  const { data, error } = useListCatalogueCourses({ limit: NEWEST_COUNT });
  const code = errorCode(error);

  return (
    <section
      className={`mx-auto w-full px-4 py-14 sm:px-6 md:py-20 ${NARROW_PAGE_WIDTH}`}
    >
      <h2 className="mb-8 text-center text-2xl font-semibold">{t("newest")}</h2>
      {code ? (
        <ErrorAlert message={localizeError(tErrors, code, "search")} />
      ) : !data ? (
        <Skeleton className="h-64 w-full" />
      ) : data.data.length === 0 ? (
        <TableEmpty message={t("empty")} />
      ) : (
        <>
          <ul className={CARD_GRID}>
            {data.data.map((course) => (
              <li key={course.id}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
          <div className="flex justify-center pt-8">
            <Link
              href={searchPath({ types: ["courses"] })}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("seeMore")}
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
