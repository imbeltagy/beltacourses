"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateGroupInput } from "../../../types/api/groups";
import { createGroupAction } from "../../actions/groups/create-group-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateGroupInput) => createGroupAction(input),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.groups.lists(),
        });
      }
    },
  });
}
