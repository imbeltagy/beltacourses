"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCurrentUserAction } from "../../actions/users/get-current-user-action";
import { queryKeys } from "../../query-keys";

export function useGetCurrentUser() {
  return useQuery({
    queryKey: queryKeys.users.current(),
    queryFn: () => unwrap(getCurrentUserAction()),
  });
}
