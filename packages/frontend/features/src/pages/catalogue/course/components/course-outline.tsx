"use client";

import { useTranslations } from "next-intl";
import { Accordion } from "@repo/frontend/ui";
import type { LearnCourse } from "../../../../types/api/learn-course";
import type { CourseProgress } from "../../../../types/api/learning";
import { lectureState } from "../../../../utils/course-lectures";
import { LectureRow } from "./lecture-row";

export function CourseOutline({
  courseId,
  modules,
  progress,
}: {
  courseId: string;
  modules: LearnCourse["modules"];
  /** Given to the owner: what is done, what is next and what is still locked. */
  progress?: CourseProgress;
}) {
  const t = useTranslations("catalogue");
  const lectures = modules.flatMap((module) => module.lectures);
  const done = (of: LearnCourse["modules"][number]["lectures"]) =>
    of.filter(({ id }) => progress?.completed_lecture_ids.includes(id)).length;
  const openModule =
    modules.find((module) =>
      module.lectures.some(({ id }) => id === progress?.next_lecture?.id),
    ) ?? modules[0];

  return (
    <section>
      <h2 className="text-xl font-semibold">{t("content")}</h2>
      <p className="text-muted mb-3 text-sm">
        {progress
          ? t("completedCounts", {
              done: done(lectures),
              total: lectures.length,
            })
          : t("outlineCounts", {
              modules: modules.length,
              lectures: lectures.length,
            })}
      </p>
      <Accordion
        allowsMultipleExpanded
        defaultExpandedKeys={openModule ? [openModule.id] : []}
        variant="surface"
        className="border"
      >
        {modules.map((module, index) => (
          <Accordion.Item key={module.id} id={module.id}>
            <Accordion.Heading>
              <Accordion.Trigger className="gap-3 text-start">
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {t("moduleTitle", {
                    number: index + 1,
                    title: module.title,
                  })}
                </span>
                <span className="text-muted text-xs whitespace-nowrap">
                  {progress
                    ? t("completedOf", {
                        done: done(module.lectures),
                        total: module.lectures.length,
                      })
                    : t("lectures", { count: module.lectures.length })}
                </span>
                <Accordion.Indicator />
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body>
                {module.description && (
                  <p className="text-muted mb-2 text-sm wrap-anywhere">
                    {module.description}
                  </p>
                )}
                <ul className="divide-separator divide-y">
                  {module.lectures.map((lecture) => (
                    <LectureRow
                      key={lecture.id}
                      courseId={courseId}
                      lecture={lecture}
                      state={progress && lectureState(lecture, progress)}
                    />
                  ))}
                </ul>
              </Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    </section>
  );
}
