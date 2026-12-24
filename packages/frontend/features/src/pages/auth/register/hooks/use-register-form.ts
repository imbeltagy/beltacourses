"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import * as yup from "yup";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { PASSWORD_LENGTH } from "../../../../configs/password";
import { localizeError } from "../../../../utils/localize-error";
import { useRegister } from "../../../../api/hooks/auth/register-hook";
import type { RegisterableRole } from "../../../../types/api/auth";

const NAME = { min: 2, max: 100 };

type T = ReturnType<typeof useTranslations<"validation">>;

const buildSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .min(NAME.min, t("nameMin", NAME))
      .max(NAME.max, t("nameMax", NAME))
      .required(t("nameRequired")),
    email: yup.string().email(t("invalidEmail")).required(t("emailRequired")),
    password: yup
      .string()
      .min(PASSWORD_LENGTH.min, t("passwordMin", PASSWORD_LENGTH))
      .max(PASSWORD_LENGTH.max, t("passwordMax", PASSWORD_LENGTH))
      .required(t("passwordRequired")),
    role: yup.string<RegisterableRole>().required(t("roleRequired")),
    bio: yup.string().default(""),
  });

export type RegisterFormInputs = yup.InferType<ReturnType<typeof buildSchema>>;

const REGISTERABLE_ROLES = [
  "student",
  "teacher",
] as const satisfies readonly RegisterableRole[];

export function useRegisterForm() {
  const router = useRouter();
  const { mutateAsync: register } = useRegister();
  const tValidation = useTranslations("validation");
  const tRoles = useTranslations("roles");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const form = useForm<RegisterFormInputs>({
    resolver: yupResolver(buildSchema(tValidation)),
    defaultValues: { role: "student" },
  });

  // `bio` is collected but not sent: POST /auth/register has no field for it
  // yet. It stays in the form so the teacher flow is already shaped for it.
  const submit: SubmitHandler<RegisterFormInputs> = async (data) => {
    const result = await register({
      email: data.email,
      password: data.password,
      name: data.name,
      role: data.role,
    });

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "register"));
      return;
    }

    toast.success(tActions("accountReady"));

    router.replace("/");
    router.refresh();
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isTeacher: form.watch("role") === "teacher",
    roleOptions: REGISTERABLE_ROLES.map((value) => ({
      value,
      label: tRoles(value),
    })),
  };
}
