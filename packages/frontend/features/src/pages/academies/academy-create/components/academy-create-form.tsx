"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { AcademyFields } from "../../../../components/academy-form/academy-fields";
import { FORM_CARD } from "../../../../configs/page-width";
import { useCreateAcademySubmit } from "../hooks/use-create-academy-submit";

export function AcademyCreateForm() {
  const t = useTranslations("academies.form");
  const { form, onSubmit, isPending } = useCreateAcademySubmit();

  return (
    <Form
      onSubmit={onSubmit}
      methods={form}
      className={`flex flex-col gap-6 ${FORM_CARD}`}
    >
      <AcademyFields />
      <Button type="submit" className="self-end" isPending={isPending}>
        {t("create")}
      </Button>
    </Form>
  );
}
