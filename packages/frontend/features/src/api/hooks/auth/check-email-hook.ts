"use client";

import { useMutation } from "@tanstack/react-query";
import type { CheckEmailRequest } from "../../../types/api/auth";
import { checkEmailAction } from "../../actions/auth/check-email-action";

/** Resolves to the action's result; a used email is `success: false`, not a throw. */
export function useCheckEmail() {
  return useMutation({
    mutationFn: (data: CheckEmailRequest) => checkEmailAction(data),
  });
}
