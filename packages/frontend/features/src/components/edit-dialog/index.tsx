"use client";

import { useId } from "react";
import {
  useFormState,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { Dialog } from "../dialog";

/** A dialog around an edit form. Its children are the fields. */
export function EditDialog<TFieldValues extends FieldValues>({
  title,
  size = "lg",
  form,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  size?: "lg" | "xl";
  form: UseFormReturn<TFieldValues>;
  onSubmit: React.ComponentProps<"form">["onSubmit"];
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const { isSubmitting, isDirty } = useFormState({ control: form.control });
  const formId = useId();

  return (
    <Dialog
      title={title}
      size={size}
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
          {children}
        </Form>
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        <Button variant="tertiary" isDisabled={isSubmitting} onPress={onClose}>
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          form={formId}
          isPending={isSubmitting}
          isDisabled={!isDirty}
        >
          {t("saveChanges")}
        </Button>
      </Modal.Footer>
    </Dialog>
  );
}
