"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { useListMyCourses } from "../../../api/hooks/courses/list-my-courses-hook";
import { CourseStatusBadge } from "../../../components/course-status";
import { NewCourseLink } from "../../../components/new-course-link";
import { PROFILE_ROW_LIMIT } from "../../../configs/profile";
import { useOwnerLabel } from "../../../hooks/use-owner-label";
import { CourseCardFrame } from "../../../components/course-card/course-card-frame";
import { CourseRow } from "./course-row";

/** The courses that the person writes, drafts too. */
export function TeachingRow() {
  const t = useTranslations("profile.courses");
  const ownerLabel = useOwnerLabel();
  const list = useListMyCourses({ limit: PROFILE_ROW_LIMIT });

  return (
    <CourseRow
      title={t("mine")}
      href="/teaching"
      list={list}
      renderCard={(course) => (
        <CourseCardFrame
          course={course}
          href={`/teaching/${course.id}`}
          subtitle={ownerLabel(course)}
        >
          <div className="mt-auto pt-2 text-sm">
            <CourseStatusBadge status={course.status} />
          </div>
        </CourseCardFrame>
      )}
      empty={{
        icon: BookOpen,
        title: t("mineEmptyTitle"),
        body: t("mineEmptyBody"),
        action: <NewCourseLink />,
      }}
    />
  );
}
