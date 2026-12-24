"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { AcademyFields } from "../../../../components/academy-form/academy-fields";
import { useCreateAcademySubmit } from "../hooks/use-create-academy-submit";

export function AcademyCreateForm() {
  const t = useTranslations("academies.form");
  const { form, onSubmit, isPending } = useCreateAcademySubmit();

  return (
    <Form
      onSubmit={onSubmit}
      methods={form}
      className="flex max-w-2xl flex-col gap-4"
    >
      <AcademyFields />
      <div>
        <Button type="submit" isPending={isPending}>
          {t("create")}
        </Button>
      </div>
    </Form>
  );
}
