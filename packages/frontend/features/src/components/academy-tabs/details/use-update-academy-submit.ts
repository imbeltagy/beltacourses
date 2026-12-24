"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdateAcademy } from "../../../api/hooks/academies/update-academy-hook";
import type { Academy } from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";
import type { AcademyFormInputs } from "../../academy-form/academy-form-schema";
import { useAcademyForm } from "../../academy-form/use-academy-form";

export function useUpdateAcademySubmit(academy: Academy) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateAcademy } = useUpdateAcademy(academy.id);
  const form = useAcademyForm(academy);
  const { isSubmitting, isDirty } = useFormState({ control: form.control });

  const submit: SubmitHandler<AcademyFormInputs> = async (data) => {
    const result = await updateAcademy({
      ...data,
      description: data.description || null,
    });

    if (result.success) {
      toast.success(tActions("academyUpdated"));
    } else {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateAcademy"),
      });
    }
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
    isUnchanged: !isDirty,
  };
}
