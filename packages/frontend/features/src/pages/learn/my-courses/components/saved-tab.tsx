"use client";

import { useTranslations } from "next-intl";
import { Button, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import type { useListSavedCourses } from "../../../../api/hooks/learning/list-saved-courses-hook";
import {
  CourseCard,
  WIDE_COURSE_GRID,
} from "../../../../components/course-card";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { EmptyCourses } from "./empty-courses";

export function SavedTab({
  list: { data, error, refetch },
}: {
  list: ReturnType<typeof useListSavedCourses>;
}) {
  const t = useTranslations("myCourses");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const code = errorCode(error);

  if (!data && code) {
    return (
      <div className="flex flex-col items-center gap-3">
        <ErrorAlert
          message={localizeError(tErrors, code, "listSavedCourses")}
        />
        <Button variant="outline" onPress={() => void refetch()}>
          {tCommon("tryAgain")}
        </Button>
      </div>
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;
  if (data.length === 0) {
    return <EmptyCourses title={t("noSavedTitle")} body={t("noSavedBody")} />;
  }

  return (
    <ul className={WIDE_COURSE_GRID}>
      {data.map((course) => (
        <li key={course.id}>
          <CourseCard course={course} />
        </li>
      ))}
    </ul>
  );
}
