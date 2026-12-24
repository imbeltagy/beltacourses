"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useLocale, useTranslations } from "next-intl";
import * as yup from "yup";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateUser } from "../../api/hooks/users/create-user-hook";
import { useUpdateUser } from "../../api/hooks/users/update-user-hook";
import { NAME_LENGTH } from "../../configs/name";
import {
  ASSIGNABLE_ROLES,
  GENDERS,
  type Gender,
  type User,
} from "../../types/api/users";
import { localizeError } from "../../utils/localize-error";

const BIO = { max: 1000 };

/** Radix reserves `""` for "no selection", so an unset gender needs a value. */
export const NO_GENDER = "none";

type T = ReturnType<typeof useTranslations<"validation">>;

const buildSchema = (t: T, isEdit: boolean) =>
  yup.object().shape({
    name: yup
      .string()
      .min(NAME_LENGTH.min, t("nameMin", NAME_LENGTH))
      .max(NAME_LENGTH.max, t("nameMax", NAME_LENGTH))
      .required(t("nameRequired")),
    // Email and role cannot be edited, so
    // the edit form does not collect them.
    email: isEdit
      ? yup.string().default("")
      : yup.string().email(t("invalidEmail")).required(t("emailRequired")),
    role: yup.string().required(t("roleRequired")),
    bio: yup.string().max(BIO.max, t("bioMax", BIO)).default(""),
    gender: yup.string().default(NO_GENDER),
    date_of_birth: yup.string().default(""),
    avatar: yup.mixed<File>().optional(),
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
  const tGender = useTranslations("genders");

  const form = useForm<UserFormInputs>({
    resolver: yupResolver(buildSchema(tValidation, isEdit)),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      role: user?.role ?? "student",
      bio: user?.bio ?? "",
      gender: user?.gender ?? NO_GENDER,
      // The API sends an ISO timestamp; the date picker wants `YYYY-MM-DD`.
      date_of_birth: user?.date_of_birth?.slice(0, 10) ?? "",
      avatar: undefined,
    },
  });

  const submit: SubmitHandler<UserFormInputs> = async (data) => {
    const gender =
      data.gender === NO_GENDER ? undefined : (data.gender as Gender);

    if (user) {
      const result = await updateUser({
        id: user.id,
        input: {
          name: data.name,
          // `null` clears the field; an empty value must not be sent as "".
          bio: data.bio || null,
          gender: gender ?? null,
          date_of_birth: data.date_of_birth || null,
          avatar: data.avatar,
        },
      });

      if (!result.success) {
        toast.danger(localizeError(tErrors, result.error, "updateUser"));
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
        gender,
        date_of_birth: data.date_of_birth || undefined,
        avatar: data.avatar,
      },
      locale,
    });

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "createUser"));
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
    genderOptions: [
      { value: NO_GENDER, label: tGender("none") },
      ...GENDERS.map((value) => ({ value, label: tGender(value) })),
    ],
  };
}
