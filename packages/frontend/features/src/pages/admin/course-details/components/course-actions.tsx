"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleSlash, Trash2, Undo2 } from "lucide-react";
import { Button, Dropdown, Label } from "@repo/frontend/ui";
import { CloseCourseDialog } from "../../../../components/close-course-dialog";
import { DeleteCourseDialog } from "../../../../components/delete-course-dialog";
import { EditButton } from "../../../../components/edit-button";
import { MoreMenu } from "../../../../components/more-menu";
import { useStatusActions } from "../../../../hooks/use-status-actions";
import type { CourseDetails } from "../../../../types/api/courses";
import { EditCourseDialog } from "./edit-course-dialog";

/** Editing and the next step of the course are buttons, the rest is in a menu. */
export function CourseActions({ course }: { course: CourseDetails }) {
  const t = useTranslations("admin.courses");
  const tCourses = useTranslations("courses");
  const [dialog, setDialog] = useState<"close" | "delete">();
  const { publish, unpublish, isPublishing, isUnpublishing } = useStatusActions(
    course.id,
  );
  const can = (permission: CourseDetails["permissions"][number]) =>
    course.permissions.includes(permission);
  const isPublished = course.status === "published";
  const canSetPrice = can("courses:set_price") && course.status !== "closed";
  const canUnpublish = isPublished && can("courses:publish");
  const canDelete = can("courses:delete");

  return (
    <div className="flex flex-wrap items-center gap-2">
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
      {isPublished && can("courses:close") && (
        <Button variant="danger" onPress={() => setDialog("close")}>
          <CircleSlash aria-hidden />
          {tCourses("publish.close")}
        </Button>
      )}
      {(canUnpublish || canDelete) && (
        <MoreMenu
          label={tCourses("table.moreNamed", { title: course.title })}
          onAction={(action) => {
            if (action === "unpublish") void unpublish();
            if (action === "delete") setDialog("delete");
          }}
        >
          {canUnpublish && (
            <Dropdown.Item
              id="unpublish"
              textValue={tCourses("publish.unpublish")}
              isDisabled={isUnpublishing}
            >
              <Undo2 aria-hidden className="size-4 rtl:-scale-x-100" />
              <Label>{tCourses("publish.unpublish")}</Label>
            </Dropdown.Item>
          )}
          {canDelete && (
            <Dropdown.Item
              id="delete"
              variant="danger"
              textValue={tCourses("delete.action")}
            >
              <Trash2 aria-hidden className="text-danger size-4" />
              <Label>{tCourses("delete.action")}</Label>
            </Dropdown.Item>
          )}
        </MoreMenu>
      )}
      <CloseCourseDialog
        course={course}
        isOpen={dialog === "close"}
        onClose={() => setDialog(undefined)}
      />
      {dialog === "delete" && (
        <DeleteCourseDialog
          course={course}
          returnTo="/courses"
          onClose={() => setDialog(undefined)}
        />
      )}
    </div>
  );
}
