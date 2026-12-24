"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import {
  buildResetPasswordSchema,
  type ResetPasswordInputs,
} from "./password-schemas";

export function useResetPasswordForm() {
  const t = useTranslations("validation");

  return useForm<ResetPasswordInputs>({
    resolver: yupResolver(buildResetPasswordSchema(t)),
    defaultValues: {
      new_password: "",
      confirm_password: "",
      logout_other_sessions: true,
    },
  });
}
