"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleSlash } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { CloseCourseDialog } from "../../../../components/close-course-dialog";
import { DeleteCourseButton } from "../../../../components/delete-course-button";
import { EditButton } from "../../../../components/edit-button";
import { useStatusActions } from "../../../../hooks/use-status-actions";
import type { CourseDetails } from "../../../../types/api/courses";
import { EditCourseDialog } from "./edit-course-dialog";

export function CourseActions({ course }: { course: CourseDetails }) {
  const t = useTranslations("admin.courses");
  const tPublish = useTranslations("courses.publish");
  const [isClosing, setIsClosing] = useState(false);
  const { publish, unpublish, isPublishing, isUnpublishing } = useStatusActions(
    course.id,
  );
  const can = (permission: CourseDetails["permissions"][number]) =>
    course.permissions.includes(permission);
  const isPublished = course.status === "published";
  const canSetPrice = can("courses:set_price") && course.status !== "closed";

  return (
    <div className="flex flex-wrap gap-2">
      {(can("courses:update") || canSetPrice) && (
        <EditButton
          label={t("edit")}
          renderDialog={(close) => (
            <EditCourseDialog
              course={course}
              canEditDetails={can("courses:update")}
              canSetPrice={canSetPrice}
              onClose={close}
            />
          )}
        />
      )}
      {course.status === "draft" && can("courses:publish") && (
        <Button
          isPending={isPublishing}
          isDisabled={course.missing_to_publish.length > 0}
          onPress={() => void publish()}
        >
          {t("publish")}
        </Button>
      )}
      {isPublished && can("courses:publish") && (
        <Button
          variant="outline"
          isPending={isUnpublishing}
          onPress={() => void unpublish()}
        >
          {tPublish("unpublish")}
        </Button>
      )}
      {isPublished && can("courses:close") && (
        <Button variant="danger" onPress={() => setIsClosing(true)}>
          <CircleSlash aria-hidden />
          {tPublish("close")}
        </Button>
      )}
      {can("courses:delete") && (
        <DeleteCourseButton course={course} returnTo="/courses" />
      )}
      <CloseCourseDialog
        course={course}
        isOpen={isClosing}
        onClose={() => setIsClosing(false)}
      />
    </div>
  );
}
