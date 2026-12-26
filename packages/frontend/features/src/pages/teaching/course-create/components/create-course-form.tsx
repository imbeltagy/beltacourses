"use client";

import { useId } from "react";
import { useFormState } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFSelect } from "@repo/frontend/components/form/rhf-select";
import { Link } from "@repo/frontend/i18n/navigation";
import { CourseFields } from "../../../../components/course-form/course-fields";
import { FORM_CARD } from "../../../../configs/page-width";
import { UnsavedChanges } from "../../../../components/unsaved-changes";
import { useBusyUploads } from "../../../../hooks/use-busy-uploads";
import type { UserDetails } from "../../../../types/api/users";
import { OWN_COURSE } from "../hooks/create-course-schema";
import { useCreateCourseSubmit } from "../hooks/use-create-course-submit";

export function CreateCourseForm({
  user,
  academyId,
}: {
  user: UserDetails;
  /** Preselected owner. */
  academyId?: string;
}) {
  const t = useTranslations("courses.form");
  const tCommon = useTranslations("common");
  const owners = [
    ...(user.role === "teacher"
      ? [{ value: OWN_COURSE, label: t("ownCourse") }]
      : []),
    ...(user.academies ?? []).map(({ id, name }) => ({
      value: id,
      label: name,
    })),
  ];
  const preselected =
    owners.find(({ value }) => value === academyId) ?? owners[0];
  const { form, onSubmit } = useCreateCourseSubmit(preselected?.value ?? "");
  const { isSubmitting, isDirty } = useFormState({ control: form.control });
  const uploads = useBusyUploads();
  const hintId = useId();

  return (
    <Form
      methods={form}
      onSubmit={onSubmit}
      className={`flex flex-col gap-6 ${FORM_CARD}`}
    >
      <UnsavedChanges
        isDirty={isDirty || uploads.isUploading}
        description={t("leaveBody")}
      />
      <RHFSelect
        name="owner"
        label={t("owner")}
        options={owners}
        helperText={t("ownerHint")}
      />
      <CourseFields videoForm="new-course" uploads={uploads} />
      {uploads.isUploading && (
        <p id={hintId} className="text-muted text-sm" role="status">
          {uploads.isVideoUploading ? t("waitForVideo") : t("waitForUploads")}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Link href="/teaching" className={buttonVariants({ variant: "ghost" })}>
          {tCommon("cancel")}
        </Link>
        <Button
          type="submit"
          isPending={isSubmitting}
          isDisabled={uploads.isUploading}
          aria-describedby={uploads.isUploading ? hintId : undefined}
        >
          {t("createAndAddLectures")}
        </Button>
      </div>
    </Form>
  );
}
