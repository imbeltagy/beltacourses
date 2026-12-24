"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useLocale, useTranslations } from "next-intl";
import * as yup from "yup";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateUser } from "../../api/hooks/users/create-user-hook";
import { useUpdateUser } from "../../api/hooks/users/update-user-hook";
import { useGenderOptions } from "../../hooks/use-gender-options";
import {
  ASSIGNABLE_ROLES,
  type Gender,
  type User,
} from "../../types/api/users";
import { localizeError } from "../../utils/localize-error";
import {
  buildProfileFields,
  NO_GENDER,
  toProfileInputs,
  toProfileUpdate,
} from "../../utils/profile-form";

type T = ReturnType<typeof useTranslations<"validation">>;

const buildSchema = (t: T, isEdit: boolean) =>
  yup.object().shape({
    ...buildProfileFields(t),
    // Email and role cannot be edited, so
    // the edit form does not collect them.
    email: isEdit
      ? yup.string().default("")
      : yup.string().email(t("invalidEmail")).required(t("emailRequired")),
    role: yup.string().required(t("roleRequired")),
  });

export type UserFormInputs = yup.InferType<ReturnType<typeof buildSchema>>;

export function useUserForm(user?: User) {
  const isEdit = !!user;
  const router = useRouter();
  const { mutateAsync: createUser } = useCreateUser();
  const { mutateAsync: updateUser } = useUpdateUser();
  const locale = useLocale();
  const tValidation = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const tRoles = useTranslations("roles");
  const genderOptions = useGenderOptions();

  const form = useForm<UserFormInputs>({
    resolver: yupResolver(buildSchema(tValidation, isEdit)),
    defaultValues: {
      ...toProfileInputs(user),
      email: user?.email ?? "",
      role: user?.role ?? "student",
    },
  });

  const submit: SubmitHandler<UserFormInputs> = async (data) => {
    if (user) {
      const result = await updateUser({
        id: user.id,
        input: toProfileUpdate(data),
      });

      if (!result.success) {
        form.setError("root", {
          message: localizeError(tErrors, result.error, "updateUser"),
        });
        return;
      }

      toast.success(tActions("userUpdated"));
      // The mutation invalidated the user queries, so the header and avatar refetch.
      return;
    }

    const result = await createUser({
      input: {
        email: data.email,
        name: data.name,
        role: data.role as (typeof ASSIGNABLE_ROLES)[number],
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
    isEdit,
    onSubmit: form.handleSubmit(submit),
    roleOptions: ASSIGNABLE_ROLES.map((value) => ({
      value,
      label: tRoles(value),
    })),
    genderOptions,
  };
}
