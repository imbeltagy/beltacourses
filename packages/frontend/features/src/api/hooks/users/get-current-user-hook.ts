"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCurrentUserAction } from "../../actions/users/get-current-user-action";
import { queryKeys } from "../../query-keys";

export function useGetCurrentUser({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.users.current(),
    queryFn: () => unwrap(getCurrentUserAction()),
    enabled,
    // The user may have confirmed in another tab or browser.
    refetchOnWindowFocus: (query) => query.state.data?.confirmed === false,
  });
}
