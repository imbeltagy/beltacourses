"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateGroup } from "../../../../api/hooks/groups/create-group-hook";
import type { GroupFormInputs } from "../../../../components/group-form/group-form-schema";
import { useGroupForm } from "../../../../components/group-form/use-group-form";
import { localizeError } from "../../../../utils/localize-error";

export function useCreateGroupSubmit() {
  const router = useRouter();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: createGroup } = useCreateGroup();
  const form = useGroupForm();
  const { isSubmitting } = useFormState({ control: form.control });

  const submit: SubmitHandler<GroupFormInputs> = async (data) => {
    const result = await createGroup({
      ...data,
      description: data.description || null,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "createGroup"),
      });
      return;
    }

    toast.success(tActions("groupCreated"));
    router.replace(`/groups/${result.data.id}`);
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
  };
}
