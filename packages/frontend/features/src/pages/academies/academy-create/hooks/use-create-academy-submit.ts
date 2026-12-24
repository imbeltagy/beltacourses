"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateAcademy } from "../../../../api/hooks/academies/create-academy-hook";
import type { AcademyFormInputs } from "../../../../components/academy-form/academy-form-schema";
import { useAcademyForm } from "../../../../components/academy-form/use-academy-form";
import { localizeError } from "../../../../utils/localize-error";

export function useCreateAcademySubmit() {
  const router = useRouter();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: createAcademy, data: lastResult } = useCreateAcademy();
  const form = useAcademyForm();
  const { isSubmitting } = useFormState({ control: form.control });

  const submit: SubmitHandler<AcademyFormInputs> = async (data) => {
    const result = await createAcademy({
      ...data,
      description: data.description || undefined,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "createAcademy"),
      });
      return;
    }

    toast.success(tActions("academyCreated"));
    router.replace(`/academies/${result.data.id}`);
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    // Stays pending after success, until the next page loads.
    isPending: isSubmitting || lastResult?.success === true,
  };
}
