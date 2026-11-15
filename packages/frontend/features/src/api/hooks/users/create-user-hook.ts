"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateUserInput } from "../../../types/api/users";
import { createUserAction } from "../../actions/users/create-user-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      input,
      locale,
    }: {
      input: CreateUserInput;
      locale?: string;
    }) => createUserAction(input, locale),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.lists(),
        });
      }
    },
  });
}
