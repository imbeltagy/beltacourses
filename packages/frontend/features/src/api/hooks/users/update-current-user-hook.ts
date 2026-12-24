"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateCurrentUserInput } from "../../../types/api/users";
import { updateCurrentUserAction } from "../../actions/users/update-current-user-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateCurrentUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateCurrentUserInput) =>
      updateCurrentUserAction(input),
    // A refused request can also mean that the profile is out of date.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.users.current(),
      });
    },
  });
}
