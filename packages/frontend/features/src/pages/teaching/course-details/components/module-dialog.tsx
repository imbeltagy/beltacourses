"use client";

import { useId } from "react";
import { useFormState } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { Dialog } from "../../../../components/dialog";
import type { CourseModule } from "../../../../types/api/courses";
import { useModuleSubmit } from "../hooks/use-module-submit";

export function ModuleDialog({
  courseId,
  module,
  onClose,
}: {
  courseId: string;
  module?: CourseModule;
  onClose: () => void;
}) {
  const t = useTranslations("courses.curriculum");
  const tCommon = useTranslations("common");
  const { form, onSubmit } = useModuleSubmit({
    courseId,
    module,
    onSaved: onClose,
  });
  const { isSubmitting } = useFormState({ control: form.control });
  const formId = useId();

  return (
    <Dialog
      title={module ? t("editModuleTitle") : t("addModule")}
      size="lg"
      isOpen
      isPending={isSubmitting}
      onClose={onClose}
    >
      <Modal.Body className="text-foreground">
        <Form
          id={formId}
          methods={form}
          onSubmit={onSubmit}
          className="flex flex-col gap-4 pt-2"
        >
          <RHFInput name="title" label={t("moduleTitle")} />
          <RHFInput
            name="description"
            label={t("moduleDescription")}
            multiline
            rows={3}
          />
        </Form>
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        <Button variant="tertiary" isDisabled={isSubmitting} onPress={onClose}>
          {tCommon("cancel")}
        </Button>
        <Button type="submit" form={formId} isPending={isSubmitting}>
          {module ? tCommon("saveChanges") : t("addModule")}
        </Button>
      </Modal.Footer>
    </Dialog>
  );
}
