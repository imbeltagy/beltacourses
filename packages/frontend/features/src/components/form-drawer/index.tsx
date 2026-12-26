"use client";

import { useId } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { Form } from "@repo/frontend/components/form/form-provider";
import { DetailsDrawer } from "../details-drawer";
import { FormActions } from "../form-actions";

/** A side panel around a form. Its children are the fields. Mount it only while it is open. */
export function FormDrawer<TFieldValues extends FieldValues>({
  title,
  description,
  submitLabel,
  isPending,
  isSubmitDisabled,
  form,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  isPending: boolean;
  isSubmitDisabled?: boolean;
  form: UseFormReturn<TFieldValues>;
  onSubmit: React.ComponentProps<"form">["onSubmit"];
  onClose: () => void;
  children: React.ReactNode;
}) {
  const formId = useId();

  return (
    <DetailsDrawer
      title={title}
      description={description}
      onClose={() => {
        if (!isPending) onClose();
      }}
      footer={
        <FormActions
          formId={formId}
          submitLabel={submitLabel}
          isPending={isPending}
          isDisabled={isSubmitDisabled}
          onCancel={onClose}
        />
      }
    >
      <Form
        id={formId}
        methods={form}
        onSubmit={onSubmit}
        className="flex flex-col gap-4"
      >
        {children}
      </Form>
    </DetailsDrawer>
  );
}
