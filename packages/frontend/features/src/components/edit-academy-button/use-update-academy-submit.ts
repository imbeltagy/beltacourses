"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdateAcademy } from "../../api/hooks/academies/update-academy-hook";
import type { Academy } from "../../types/api/academies";
import { localizeError } from "../../utils/localize-error";
import type { AcademyFormInputs } from "../academy-form/academy-form-schema";
import { useAcademyForm } from "../academy-form/use-academy-form";

export function useUpdateAcademySubmit({
  academy,
  onSaved,
}: {
  academy: Academy;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateAcademy } = useUpdateAcademy(academy.id);
  const form = useAcademyForm(academy);

  const submit: SubmitHandler<AcademyFormInputs> = async (data) => {
    const result = await updateAcademy({
      ...data,
      description: data.description || null,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateAcademy"),
      });
      return;
    }

    toast.success(tActions("academyUpdated"));
    onSaved();
  };

  return { form, onSubmit: form.handleSubmit(submit) };
}
