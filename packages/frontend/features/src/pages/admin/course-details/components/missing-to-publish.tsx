"use client";

import { useTranslations } from "next-intl";
import { Alert } from "@repo/frontend/ui";
import type { CourseDetails } from "../../../../types/api/courses";

/** What a draft still needs. Its writer or academy adds it. */
export function MissingToPublish({ course }: { course: CourseDetails }) {
  const t = useTranslations("admin.courses");
  const tChecklist = useTranslations("courses.checklist");
  const { missing_to_publish: missing, empty_lecture_ids } = course;
  const emptyLectures = course.modules
    .flatMap(({ lectures }) => lectures)
    .filter(({ id }) => empty_lecture_ids.includes(id));

  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{t("notReady")}</Alert.Title>
        <ul className="text-muted list-disc ps-4 text-sm wrap-anywhere">
          {missing.includes("price") && <li>{tChecklist("noPrice")}</li>}
          {missing.includes("lectures") && <li>{tChecklist("noLectures")}</li>}
          {missing.includes("profit_share") && <li>{tChecklist("noShare")}</li>}
          {emptyLectures.map(({ id, title }) => (
            <li key={id}>{tChecklist("emptyLecture", { title })}</li>
          ))}
        </ul>
      </Alert.Content>
    </Alert>
  );
}
