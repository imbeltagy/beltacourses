"use client";

import { useTranslations } from "next-intl";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { NewCourseLink } from "../../../components/new-course-link";
import { NARROW_PAGE_WIDTH } from "../../../configs/page-width";
import { PageWrapper } from "../../../components/page-wrapper";
import { TeachingAccess } from "../../../components/teaching-access";
import type { ListCoursesQuery } from "../../../types/api/courses";
import { canWriteCourses } from "../../../utils/can-write-courses";
import { TeachingList } from "./teaching-list";

export function TeachingContent({ query }: { query: ListCoursesQuery }) {
  const t = useTranslations("courses.teaching");
  const { data: user } = useGetCurrentUser();

  return (
    <PageWrapper
      className={NARROW_PAGE_WIDTH}
      title={t("title")}
      description={t("description")}
      action={
        user?.confirmed && canWriteCourses(user) ? <NewCourseLink /> : null
      }
    >
      <TeachingAccess>
        <TeachingList query={query} />
      </TeachingAccess>
    </PageWrapper>
  );
}
