"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateUser } from "../../../../api/hooks/users/create-user-hook";
import type { Gender } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";
import { NO_GENDER } from "../../../../utils/profile-form";
import type { CreateUserInputs } from "./create-user-schema";
import { useCreateUserForm } from "./use-create-user-form";

export function useCreateUserSubmit() {
  const router = useRouter();
  const locale = useLocale();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: createUser } = useCreateUser();
  const form = useCreateUserForm();
  const { isSubmitting } = useFormState({ control: form.control });

  const submit: SubmitHandler<CreateUserInputs> = async (data) => {
    const result = await createUser({
      input: {
        email: data.email,
        name: data.name,
        role: data.role,
        bio: data.bio || undefined,
        gender: data.gender === NO_GENDER ? undefined : (data.gender as Gender),
        date_of_birth: data.date_of_birth || undefined,
        avatar: data.avatar,
      },
      locale,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "createUser"),
      });
      return;
    }

    toast.success(tActions("userCreated"));
    router.replace(`/users/${result.data.id}`);
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
  };
}
