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
      <h2 className="text-2xl font-semibold">{t("content")}</h2>
      <p className="text-muted mt-1 mb-4 text-sm">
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
        className="bg-card overflow-hidden rounded-2xl border"
      >
        {modules.map((module, index) => (
          <Accordion.Item key={module.id} id={module.id}>
            <Accordion.Heading>
              <Accordion.Trigger className="aria-expanded:bg-secondary gap-3 px-5 text-start">
                <Accordion.Indicator className="ms-0 -rotate-90 data-[expanded=true]:rotate-0! rtl:rotate-90" />
                <span className="font-heading min-w-0 flex-1 text-base font-semibold wrap-anywhere">
                  {t("moduleTitle", {
                    number: index + 1,
                    title: module.title,
                  })}
                </span>
                <span className="text-muted text-sm font-normal whitespace-nowrap">
                  {progress
                    ? t("completedOf", {
                        done: done(module.lectures),
                        total: module.lectures.length,
                      })
                    : t("lectures", { count: module.lectures.length })}
                </span>
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body className="p-0">
                {module.description && (
                  <p className="text-muted border-t px-5 py-3 text-sm wrap-anywhere">
                    <bdi>{module.description}</bdi>
                  </p>
                )}
                <ul className="divide-y border-t">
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
