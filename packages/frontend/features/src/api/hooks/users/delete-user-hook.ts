"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteUserAction } from "../../actions/users/delete-user-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteUserAction(id),
    // Lists only: refetching the deleted user's detail would read as not found
    // while the page is still on screen.
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.lists(),
        });
      }
    },
  });
}
