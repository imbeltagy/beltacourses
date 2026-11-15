"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteGroupAction } from "../../actions/groups/delete-group-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeleteGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteGroupAction(id),
    // Lists only: see `useDeleteUser`. Users carry their group, so refresh those too.
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.groups.lists(),
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      }
    },
  });
}
