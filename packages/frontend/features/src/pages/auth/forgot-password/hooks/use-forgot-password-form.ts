"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import {
  buildForgotPasswordSchema,
  type ForgotPasswordInputs,
} from "./forgot-password-schema";

export function useForgotPasswordForm() {
  const t = useTranslations("validation");

  return useForm<ForgotPasswordInputs>({
    resolver: yupResolver(buildForgotPasswordSchema(t)),
    defaultValues: { email: "" },
  });
}
