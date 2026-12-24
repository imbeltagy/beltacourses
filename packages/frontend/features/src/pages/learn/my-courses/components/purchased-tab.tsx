"use client";

import type { useListOwnedCourses } from "../../../../api/hooks/learning/list-owned-courses-hook";
import { useTranslations } from "next-intl";
import { InfiniteList } from "../../../../components/infinite-list";
import { WIDE_COURSE_GRID } from "../../../../components/course-card";
import { EmptyCourses } from "./empty-courses";
import { ContinueBanner } from "./continue-banner";
import { OwnedCard } from "./owned-card";

export function PurchasedTab({
  list,
}: {
  list: ReturnType<typeof useListOwnedCourses>;
}) {
  const t = useTranslations("myCourses");
  const courses = list.data?.courses;
  const latest = courses?.find(
    (course) => course.next_lecture && course.progress_percent > 0,
  );

  return (
    <>
      {latest && <ContinueBanner course={latest} />}
      <InfiniteList
        list={{ ...list, data: courses }}
        renderItem={(course) => <OwnedCard course={course} />}
        className={WIDE_COURSE_GRID}
        empty={
          <EmptyCourses
            title={t("noPurchasedTitle")}
            body={t("noPurchasedBody")}
          />
        }
      />
    </>
  );
}
