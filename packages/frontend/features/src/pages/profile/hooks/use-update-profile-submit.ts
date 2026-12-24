"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdateCurrentUser } from "../../../api/hooks/users/update-current-user-hook";
import type { User } from "../../../types/api/users";
import { localizeError } from "../../../utils/localize-error";
import { toProfileUpdate } from "../../../utils/profile-form";
import type { ProfileFormInputs } from "./profile-schema";
import { useProfileForm } from "./use-profile-form";

export function useUpdateProfileSubmit({
  user,
  onSaved,
}: {
  user: User;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateCurrentUser } = useUpdateCurrentUser();
  const form = useProfileForm(user);

  const submit: SubmitHandler<ProfileFormInputs> = async (data) => {
    const result = await updateCurrentUser(toProfileUpdate(data));

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateCurrentUser"),
      });
      return;
    }

    toast.success(tActions("profileUpdated"));
    onSaved();
  };

  return { form, onSubmit: form.handleSubmit(submit) };
}
