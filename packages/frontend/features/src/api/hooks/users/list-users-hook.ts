"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListUsersQuery } from "../../../types/api/users";
import { unwrap } from "../../../utils/action-error";
import { listUsersAction } from "../../actions/users/list-users-action";
import { queryKeys } from "../../query-keys";

/** The previous page stays on screen while the next one loads. */
export function useListUsers(query: ListUsersQuery = {}) {
  return useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: () => unwrap(listUsersAction(query)),
    placeholderData: keepPreviousData,
  });
}
