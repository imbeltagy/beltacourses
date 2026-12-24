"use client";

import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { Link } from "@repo/frontend/i18n/navigation";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import { searchPath } from "../../../../utils/search-query";
import { CourseSummary } from "./course-summary";
import { CourseOutline } from "./course-outline";
import { CourseOwner } from "./course-owner";

export function CoursePage({ course }: { course: CatalogueCourseDetails }) {
  const t = useTranslations("catalogue");
  const crumbs = [
    { href: "/", label: t("home") },
    { href: searchPath({ types: ["courses"] }), label: t("courses") },
  ];

  return (
    <>
      <nav aria-label={t("breadcrumb")}>
        <ol className="text-muted flex flex-wrap items-center gap-2 text-sm">
          {crumbs.map(({ href, label }) => (
            <li key={href} className="flex items-center gap-2">
              <Link href={href} className="hover:text-foreground">
                {label}
              </Link>
              <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
            </li>
          ))}
          <li aria-current="page" className="text-foreground wrap-anywhere">
            {course.title}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div>
            <h1 className="text-3xl font-bold wrap-anywhere">{course.title}</h1>
            <p className="text-muted mt-2 wrap-anywhere">
              {course.description}
            </p>
          </div>
          <CourseOwner course={course} />
          {course.introduction && (
            <section>
              <h2 className="mb-3 text-xl font-semibold">{t("about")}</h2>
              <MarkdownView>{course.introduction}</MarkdownView>
            </section>
          )}
          <CourseOutline modules={course.modules} />
        </div>
        <CourseSummary course={course} />
      </div>
    </>
  );
}
