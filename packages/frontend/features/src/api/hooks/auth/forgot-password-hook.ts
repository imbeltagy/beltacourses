"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { ForgotPasswordRequest } from "../../../types/api/auth";
import { forgotPasswordAction } from "../../actions/auth/forgot-password-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useForgotPassword() {
  const locale = useLocale();

  return useMutation({
    mutationFn: (data: ForgotPasswordRequest) =>
      forgotPasswordAction(data, locale),
  });
}
