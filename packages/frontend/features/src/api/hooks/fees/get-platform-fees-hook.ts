"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getPlatformFeesAction } from "../../actions/fees/get-platform-fees-action";
import { queryKeys } from "../../query-keys";

export function useGetPlatformFees() {
  return useQuery({
    queryKey: queryKeys.platformFees,
    queryFn: () => unwrap(getPlatformFeesAction()),
  });
}
