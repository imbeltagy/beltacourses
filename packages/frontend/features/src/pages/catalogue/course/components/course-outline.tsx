"use client";

import { useTranslations } from "next-intl";
import { Accordion } from "@repo/frontend/ui";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import { LectureRow } from "./lecture-row";

export function CourseOutline({
  modules,
}: {
  modules: CatalogueCourseDetails["modules"];
}) {
  const t = useTranslations("catalogue");
  const lectureCount = modules.reduce(
    (sum, { lectures }) => sum + lectures.length,
    0,
  );

  return (
    <section>
      <h2 className="text-xl font-semibold">{t("content")}</h2>
      <p className="text-muted mb-3 text-sm">
        {t("outlineCounts", {
          modules: modules.length,
          lectures: lectureCount,
        })}
      </p>
      <Accordion
        allowsMultipleExpanded
        defaultExpandedKeys={modules.slice(0, 1).map(({ id }) => id)}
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
                  {t("lectures", { count: module.lectures.length })}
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
                    <LectureRow key={lecture.id} lecture={lecture} />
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
