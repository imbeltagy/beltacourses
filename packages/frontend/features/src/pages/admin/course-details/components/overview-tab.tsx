"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Alert } from "@repo/frontend/ui";
import { CourseIntroduction } from "../../../../components/course-introduction";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { useAuthorLabel } from "../../../../hooks/use-author-label";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CourseDetails } from "../../../../types/api/courses";
import { MissingToPublish } from "./missing-to-publish";

export function OverviewTab({ course }: { course: CourseDetails }) {
  const t = useTranslations("admin.courses");
  const tTable = useTranslations("courses.table");
  const { date } = useDateLabel();
  const authorLabel = useAuthorLabel();
  const priceLabel = usePriceLabel();
  const { academy, modules } = course;

  return (
    <div className="flex flex-col gap-4">
      {course.status === "closed" && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t("closedTitle")}</Alert.Title>
            <Alert.Description>{t("closedBody")}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {course.missing_to_publish.length > 0 && (
        <MissingToPublish course={course} />
      )}
      <DetailsCard title={t("details")}>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Image
            unoptimized
            width={192}
            height={108}
            src={course.thumbnail.url}
            alt=""
            className="aspect-video w-48 shrink-0 self-start rounded-xl object-cover"
          />
          <p className="min-w-0 wrap-anywhere whitespace-pre-line">
            <bdi>{course.description}</bdi>
          </p>
        </div>
        <dl className="border-separator mt-4 flex flex-wrap gap-x-12 gap-y-4 border-t pt-4">
          <DetailField label={tTable("teacher")} value={authorLabel(course)} />
          <DetailField
            label={t("academy")}
            value={academy && (academy.name ?? tTable("deletedAcademy"))}
          />
          <DetailField
            label={tTable("price")}
            value={priceLabel(course.price_cents)}
          />
          {course.published_at ? (
            <DetailField
              label={t("published")}
              value={date(course.published_at)}
            />
          ) : (
            <DetailField label={t("created")} value={date(course.created_at)} />
          )}
          {course.closed_at && (
            <DetailField label={t("closed")} value={date(course.closed_at)} />
          )}
          <DetailField
            label={t("contentLabel")}
            value={t("contentCount", {
              modules: modules.length,
              lectures: modules.flatMap(({ lectures }) => lectures).length,
            })}
          />
        </dl>
      </DetailsCard>
      <CourseIntroduction course={course} />
    </div>
  );
}
