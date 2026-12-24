"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleSlash, Ellipsis, Pencil, Send, Trash2 } from "lucide-react";
import { Dropdown, Label, toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useDeleteCourse } from "../../api/hooks/courses/delete-course-hook";
import type { ManagedCourse } from "../../types/api/courses";
import { localizeError } from "../../utils/localize-error";
import { withQuery } from "../../utils/with-query";
import { CloseCourseDialog } from "../close-course-dialog";
import { ConfirmDialog } from "../confirm-dialog";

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
      <Dropdown>
        <Dropdown.Trigger
          aria-label={t("table.moreNamed", { title: course.title })}
          className="hover:bg-default focus-visible:ring-focus/50 inline-flex size-8 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
        >
          <Ellipsis aria-hidden className="size-4" />
        </Dropdown.Trigger>
        <Dropdown.Popover placement="bottom end">
          <Dropdown.Menu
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
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>

      <CloseCourseDialog
        course={course}
        isOpen={dialog === "close"}
        onClose={() => setDialog(undefined)}
      />
      {dialog === "delete" && (
        <DeleteDialog course={course} onClose={() => setDialog(undefined)} />
      )}
    </>
  );
}

function DeleteDialog({
  course,
  onClose,
}: {
  course: ManagedCourse;
  onClose: () => void;
}) {
  const t = useTranslations("courses.delete");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: deleteCourse, isPending } = useDeleteCourse(course.id);

  async function remove() {
    const result = await deleteCourse();

    if (result.success) toast.success(tActions("courseDeleted"));
    else toast.danger(localizeError(tErrors, result.error, "deleteCourse"));
    onClose();
  }

  return (
    <ConfirmDialog
      title={t("title", { title: course.title })}
      description={t("body")}
      confirmLabel={tCommon("confirmDelete")}
      isOpen
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => void remove()}
    />
  );
}
