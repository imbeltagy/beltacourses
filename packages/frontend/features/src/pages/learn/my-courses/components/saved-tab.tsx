"use client";

import { useTranslations } from "next-intl";
import { useListSavedCourses } from "../../../../api/hooks/learning/list-saved-courses-hook";
import {
  CourseCard,
  WIDE_COURSE_GRID,
} from "../../../../components/course-card";
import { InfiniteList } from "../../../../components/infinite-list";
import { EmptyCourses } from "./empty-courses";

export function SavedTab({
  savedIds,
}: {
  /** A course whose heart was just pressed leaves the list at once. */
  savedIds: string[] | undefined;
}) {
  const t = useTranslations("myCourses");
  const list = useListSavedCourses();
  const courses = savedIds
    ? list.data?.filter(({ id }) => savedIds.includes(id))
    : list.data;

  return (
    <InfiniteList
      list={{ ...list, data: courses }}
      renderItem={(course) => <CourseCard course={course} />}
      className={WIDE_COURSE_GRID}
      empty={<EmptyCourses title={t("noSavedTitle")} body={t("noSavedBody")} />}
    />
  );
}
