"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import {
  buildChangePasswordSchema,
  type ChangePasswordInputs,
} from "./password-schemas";

export function useChangePasswordForm() {
  const t = useTranslations("validation");

  return useForm<ChangePasswordInputs>({
    resolver: yupResolver(buildChangePasswordSchema(t)),
    defaultValues: {
      old_password: "",
      new_password: "",
      confirm_password: "",
      logout_other_sessions: true,
    },
  });
}
