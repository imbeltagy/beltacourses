"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleSlash, Pencil, Send, Trash2 } from "lucide-react";
import { Dropdown, Label } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import type { ManagedCourse } from "../../types/api/courses";
import { withQuery } from "../../utils/with-query";
import { CloseCourseDialog } from "../close-course-dialog";
import { DeleteCourseDialog } from "../delete-course-dialog";
import { MoreMenu } from "../more-menu";

export function CourseRowMenu({ course }: { course: ManagedCourse }) {
  const t = useTranslations("courses");
  const router = useRouter();
  const [dialog, setDialog] = useState<"close" | "delete">();
  const can = (permission: ManagedCourse["permissions"][number]) =>
    course.permissions.includes(permission);
  const page = `/teaching/${course.id}`;
  const canEdit = can("courses:update");
  const canPublish = course.status === "draft" && can("courses:publish");
  const canClose = course.status === "published" && can("courses:close");
  const canDelete = can("courses:delete");

  if (!canEdit && !canPublish && !canClose && !canDelete) return null;

  return (
    <>
      <MoreMenu
        label={t("table.moreNamed", { title: course.title })}
        onAction={(key) => {
          if (key === "edit") router.push(page);
          if (key === "publish") {
            router.push(withQuery(page, { tab: "publish" }));
          }
          if (key === "close" || key === "delete") setDialog(key);
        }}
      >
        {canEdit && (
          <Dropdown.Item id="edit" textValue={t("table.edit")}>
            <Pencil aria-hidden className="size-4" />
            <Label>{t("table.edit")}</Label>
          </Dropdown.Item>
        )}
        {canPublish && (
          <Dropdown.Item id="publish" textValue={t("publish.action")}>
            <Send aria-hidden className="size-4 rtl:-scale-x-100" />
            <Label>{t("publish.action")}</Label>
          </Dropdown.Item>
        )}
        {canClose && (
          <Dropdown.Item id="close" textValue={t("publish.close")}>
            <CircleSlash aria-hidden className="size-4" />
            <Label>{t("publish.close")}</Label>
          </Dropdown.Item>
        )}
        {canDelete && (
          <Dropdown.Item
            id="delete"
            variant="danger"
            textValue={t("delete.action")}
          >
            <Trash2 aria-hidden className="text-danger size-4" />
            <Label>{t("delete.action")}</Label>
          </Dropdown.Item>
        )}
      </MoreMenu>

      <CloseCourseDialog
        course={course}
        isOpen={dialog === "close"}
        onClose={() => setDialog(undefined)}
      />
      {dialog === "delete" && (
        <DeleteCourseDialog
          course={course}
          onClose={() => setDialog(undefined)}
        />
      )}
    </>
  );
}
