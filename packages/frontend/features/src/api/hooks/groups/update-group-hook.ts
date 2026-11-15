"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateGroupInput } from "../../../types/api/groups";
import { updateGroupAction } from "../../actions/groups/update-group-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateGroupInput }) =>
      updateGroupAction(id, input),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      }
    },
  });
}
