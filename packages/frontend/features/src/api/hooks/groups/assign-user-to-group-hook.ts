"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignUserToGroupAction } from "../../actions/groups/assign-user-to-group-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useAssignUserToGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      assignUserToGroupAction(groupId, userId),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
        // Member counts changed.
        void queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      }
    },
  });
}
