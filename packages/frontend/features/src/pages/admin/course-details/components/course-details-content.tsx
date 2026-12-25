"use client";

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { Skeleton, Tabs } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useGetCourse } from "../../../../api/hooks/courses/get-course-hook";
import { CourseStatusBadge } from "../../../../components/course-status";
import { PageWrapper } from "../../../../components/page-wrapper";
import { useQueryState } from "../../../../hooks/use-query-state";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { COURSE_TABS, type CourseTab } from "../constants";
import { ContentTab } from "./content-tab";
import { CourseActions } from "./course-actions";
import { OverviewTab } from "./overview-tab";

export function CourseDetailsContent({
  id,
  tab,
}: {
  id: string;
  tab: CourseTab;
}) {
  const t = useTranslations("admin.courses");
  const tErrors = useTranslations("errors");
  const { setQuery } = useQueryState();
  const { data: course, error } = useGetCourse(id);
  const code = errorCode(error);

  if (code === "COURSE_NOT_FOUND") notFound();

  if (!course) {
    return (
      <PageWrapper title={t("title")}>
        {code ? (
          <ErrorAlert message={localizeError(tErrors, code, "getCourse")} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </PageWrapper>
    );
  }

  return (
    <div className="pt-4">
      <Link
        href="/courses"
        className="text-muted hover:text-foreground ms-4 inline-flex items-center gap-1 text-sm sm:ms-6"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t("title")}
      </Link>
      <PageWrapper
        className="pt-2 sm:pt-2"
        title={course.title}
        badge={<CourseStatusBadge status={course.status} />}
        action={<CourseActions course={course} />}
      >
        <Tabs
          variant="secondary"
          selectedKey={tab}
          onSelectionChange={(key) =>
            setQuery({ tab: key === "overview" ? undefined : String(key) })
          }
        >
          <Tabs.ListContainer className="w-fit max-w-full">
            <Tabs.List aria-label={t("tabsLabel")} className="w-fit">
              {COURSE_TABS.map((key) => (
                <Tabs.Tab key={key} id={key} className="whitespace-nowrap">
                  {t(`tabs.${key}`)}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
          <Tabs.Panel id="overview" className="px-0 pt-4">
            <OverviewTab course={course} />
          </Tabs.Panel>
          <Tabs.Panel id="content" className="px-0 pt-4">
            <ContentTab course={course} />
          </Tabs.Panel>
        </Tabs>
      </PageWrapper>
    </div>
  );
}
