"use client";

import { useTranslations } from "next-intl";
import { ChevronLeft, Eye } from "lucide-react";
import { Alert, buttonVariants, Skeleton, Tabs } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { useGetCourse } from "../../../../api/hooks/courses/get-course-hook";
import { CourseStatusBadge } from "../../../../components/course-status";
import { CenteredHeading } from "../../../../components/page-wrapper/page-heading";
import { RequestFailed } from "../../../../components/request-failed";
import { useQueryState } from "../../../../hooks/use-query-state";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { COURSE_TABS, type CourseQuery } from "../constants";
import { CourseUnavailable } from "./course-unavailable";
import { Curriculum } from "./curriculum";
import { DetailsTab } from "./details-tab";
import { PublishTab } from "./publish-tab";

export function CourseDetails({
  id,
  query,
}: {
  id: string;
  query: CourseQuery;
}) {
  const t = useTranslations("courses");
  const tErrors = useTranslations("errors");
  const { setQuery } = useQueryState();
  const {
    data: course,
    error,
    errorUpdateCount,
    isFetching,
    refetch,
  } = useGetCourse(id);
  const code = errorCode(error);

  if (code === "COURSE_NOT_FOUND") {
    return <CourseUnavailable reason="notFound" />;
  }
  if (code === "FORBIDDEN") return <CourseUnavailable reason="forbidden" />;
  if (!course) {
    // A retry clears the error, but not this count.
    return errorUpdateCount === 0 ? (
      <Skeleton className="h-64 w-full" />
    ) : (
      <div className="flex justify-center py-6">
        <RequestFailed
          title={t("failed.title")}
          subtitle={t("failed.subtitle")}
          message={code && localizeError(tErrors, code, "getCourse")}
          retry={() => void refetch()}
          isRetrying={isFetching}
        />
      </div>
    );
  }

  function selectTab(tab: React.Key) {
    if (tab === query.tab) return;

    guardLeave(() =>
      setQuery({
        tab: String(tab),
        lecture: undefined,
        module: undefined,
      }),
    );
  }

  return (
    <div>
      <Link
        href="/teaching"
        className="text-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t("teaching.title")}
      </Link>
      <main>
        <CenteredHeading
          title={course.title}
          badge={<CourseStatusBadge status={course.status} />}
          action={
            course.status === "published" && (
              <Link
                href={`/courses/${course.id}`}
                className={buttonVariants({ variant: "outline" })}
              >
                <Eye aria-hidden />
                {t("publish.view")}
              </Link>
            )
          }
        />
        <div className="mt-8">
          {course.status === "published" &&
            course.permissions.includes("courses:update") && (
              <Alert status="accent" className="mb-4">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Description>{t("publish.live")}</Alert.Description>
                </Alert.Content>
              </Alert>
            )}
          <Tabs
            variant="secondary"
            selectedKey={query.tab}
            onSelectionChange={selectTab}
          >
            <Tabs.ListContainer className="mx-auto w-fit max-w-full">
              <Tabs.List aria-label={t("details.sections")} className="w-fit">
                {COURSE_TABS.map((tab) => (
                  <Tabs.Tab key={tab} id={tab} className="whitespace-nowrap">
                    {t(`details.tabs.${tab}`)}
                    <Tabs.Indicator />
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.ListContainer>

            <Tabs.Panel id="details" className="px-0 pt-4">
              <DetailsTab course={course} />
            </Tabs.Panel>
            <Tabs.Panel id="curriculum" className="px-0 pt-4">
              <Curriculum course={course} query={query} />
            </Tabs.Panel>
            <Tabs.Panel id="publish" className="px-0 pt-4">
              <PublishTab course={course} />
            </Tabs.Panel>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
