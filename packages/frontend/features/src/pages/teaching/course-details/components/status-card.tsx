"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { CloseCourseDialog } from "../../../../components/close-course-dialog";
import { DetailsCard } from "../../../../components/details-card";
import type { CourseDetails } from "../../../../types/api/courses";
import { useStatusActions } from "../../../../hooks/use-status-actions";
import { PublishChecklist } from "./publish-checklist";

export function StatusCard({
  course,
  hasUnsavedPrice,
}: {
  course: CourseDetails;
  /** Publishing would use the saved price, not the typed one. */
  hasUnsavedPrice: boolean;
}) {
  if (course.status === "draft") {
    return <DraftCard course={course} hasUnsavedPrice={hasUnsavedPrice} />;
  }
  if (course.status === "published") return <PublishedCard course={course} />;

  return <ClosedCard />;
}

function DraftCard({
  course,
  hasUnsavedPrice,
}: {
  course: CourseDetails;
  hasUnsavedPrice: boolean;
}) {
  const t = useTranslations("courses.publish");
  const { publish, isPublishing } = useStatusActions(course.id);
  const canPublish = course.permissions.includes("courses:publish");

  return (
    <DetailsCard title={t("checklistTitle")}>
      <PublishChecklist course={course} />
      <p className="text-muted border-separator mt-4 border-t pt-4">
        {canPublish ? t("instant") : t("academyPublishes")}
      </p>
      {canPublish && (
        <Button
          className="mt-4 w-full"
          isPending={isPublishing}
          isDisabled={course.missing_to_publish.length > 0 || hasUnsavedPrice}
          onPress={() => void publish()}
        >
          {t("action")}
        </Button>
      )}
      {canPublish && hasUnsavedPrice && (
        <p className="text-muted mt-2 text-center text-xs" role="status">
          {t("savePriceFirst")}
        </p>
      )}
    </DetailsCard>
  );
}

function PublishedCard({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses.publish");
  const { unpublish, isUnpublishing } = useStatusActions(course.id);
  const [isClosing, setIsClosing] = useState(false);
  const canPublish = course.permissions.includes("courses:publish");
  const canClose = course.permissions.includes("courses:close");

  return (
    <DetailsCard title={t("statusTitle")}>
      <p>{t("publishedBody")}</p>
      {(canPublish || canClose) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {canPublish && (
            <Button
              variant="outline"
              isPending={isUnpublishing}
              onPress={() => void unpublish()}
            >
              {t("unpublish")}
            </Button>
          )}
          {canClose && (
            <Button variant="danger-soft" onPress={() => setIsClosing(true)}>
              {t("close")}
            </Button>
          )}
        </div>
      )}
      <CloseCourseDialog
        course={course}
        isOpen={isClosing}
        onClose={() => setIsClosing(false)}
      />
    </DetailsCard>
  );
}

function ClosedCard() {
  const t = useTranslations("courses.publish");

  return (
    <DetailsCard title={t("statusTitle")}>
      <p>{t("closedBody")}</p>
    </DetailsCard>
  );
}
