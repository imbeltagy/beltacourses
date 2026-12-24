"use client";

import type { UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFFileInput } from "@repo/frontend/components/form/rhf-file-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import type { AcademyFormInputs } from "./academy-form-schema";

export function AcademyForm({
  form,
  onSubmit,
  submitLabel,
  logoHint,
  isPending,
  isUnchanged = false,
}: {
  form: UseFormReturn<AcademyFormInputs>;
  onSubmit: React.ComponentProps<"form">["onSubmit"];
  submitLabel: string;
  logoHint?: string;
  isPending: boolean;
  /** There is nothing to save yet. */
  isUnchanged?: boolean;
}) {
  const t = useTranslations("academies.form");

  return (
    <Form
      onSubmit={onSubmit}
      methods={form}
      className="flex max-w-2xl flex-col gap-4"
    >
      <RHFInput name="name" label={t("name")} type="text" />
      <RHFInput
        name="description"
        label={t("description")}
        multiline
        rows={4}
      />
      <RHFFileInput
        name="logo"
        label={t("logo")}
        accept="image/*"
        helperText={logoHint}
      />
      <div>
        <Button type="submit" isPending={isPending} isDisabled={isUnchanged}>
          {submitLabel}
        </Button>
      </div>
    </Form>
  );
}
