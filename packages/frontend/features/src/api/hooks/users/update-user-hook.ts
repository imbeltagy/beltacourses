"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateUserInput } from "../../../types/api/users";
import { updateUserAction } from "../../actions/users/update-user-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserInput }) =>
      updateUserAction(id, input),
    onSuccess: (result) => {
      // Lists, the detail and the signed-in profile all show the user.
      if (result.success) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      }
    },
  });
}
