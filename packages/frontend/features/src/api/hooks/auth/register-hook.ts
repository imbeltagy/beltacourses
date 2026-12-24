"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { RegisterRequest } from "../../../types/api/auth";
import { registerAction } from "../../actions/auth/register-action";
import { startSession } from "./start-session";

/** Resolves to the action's result; a failed register is `success: false`, not a throw. */
export function useRegister() {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (data: RegisterRequest) => registerAction(data, locale),
    onSuccess: (result) => {
      if (result.success) startSession(queryClient);
    },
  });
}
