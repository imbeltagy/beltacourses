"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getUserAction } from "../../actions/users/get-user-action";
import { queryKeys } from "../../query-keys";

export function useGetUser(id: string) {
  return useQuery({
    queryKey: queryKeys.users.detail(id),
    queryFn: () => unwrap(getUserAction(id)),
  });
}
