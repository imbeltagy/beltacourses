"use client";

import { useId } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { Button, Card } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";

export function PasswordForm<TFieldValues extends FieldValues>({
  form,
  onSubmit,
  isPending,
  submitLabel,
  children,
}: {
  form: UseFormReturn<TFieldValues>;
  onSubmit: React.ComponentProps<"form">["onSubmit"];
  isPending: boolean;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const formId = useId();

  return (
    <>
      <Card.Content className="p-0">
        <Form
          onSubmit={onSubmit}
          methods={form}
          id={formId}
          className="flex flex-col gap-6"
        >
          {children}
        </Form>
      </Card.Content>

      <Card.Footer className="p-0">
        <Button
          type="submit"
          className="w-full cursor-pointer"
          form={formId}
          isPending={isPending}
          size="lg"
          variant="primary"
        >
          {submitLabel}
        </Button>
      </Card.Footer>
    </>
  );
}
